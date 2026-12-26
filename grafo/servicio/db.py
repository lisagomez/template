"""db.py: el acceso a Postgres del grafo. Lazy por diseño: importar este módulo NO abre conexiones.

Es lo que Hermes aprendió en el PRP-002: el OpenAPI se genera sin base. Dos lados, con roles distintos:
- **el conocimiento**, como grafo_servicio: solo lectura. Lo cargado vuelve con la forma del contrato y en el orden
  del recorte (`orden`), y además con la `source_version` de cada regla, para calcular la identidad sobre lo que de
  verdad se cargó;
- **la bitácora**, con el rol de la vertical que pregunta (grafo_negocio o grafo_clientes). La base pone la
  vertical en cada fila y la RLS no deja ver la de la otra. Actualizar o borrar lo rechaza la base, no este código.

**Un pool de conexiones por DSN**, es decir, por rol (medido el 2026-12-17: abrir una conexión por consulta costaba
~11 de los ~14 ms de una evaluación, f16-rendimiento.log). La vertical la saca la base de `current_user`, así que
una conexión de un pool solo puede ser de su rol: reutilizarla no mezcla verticales. Se crea al primer uso; se
comprueba antes de prestarla (tras reiniciar Postgres, la muerta se descarta). Si el pool no la da en un segundo (está
lleno, o reconectando tras una caída de la base con su espera creciente), esa consulta abre una conexión directa como
antes: con la base caída el fallo sigue siendo rápido y tipado, sin veredicto, y al volver la base se recupera al
instante, sin esperar al pool. `GRAFO_PG_POOL` fija el tamaño (10 por defecto: 3 roles × 10 = 30, por debajo de las 100
conexiones de Postgres).
"""

from __future__ import annotations

import atexit
import os
import threading
from collections import defaultdict
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import date
from uuid import UUID

import psycopg
from psycopg.rows import DictRow, dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool, PoolTimeout

TIEMPO_DE_CONEXION_S = 5
ESPERA_DEL_POOL_S = 1.0
Fila = dict[str, object]
Conexion = psycopg.Connection[DictRow]
_TOPE_DE_SENTENCIA = f"-c statement_timeout={TIEMPO_DE_CONEXION_S * 1000}"
_OPCIONES: dict[str, object] = {
    "row_factory": dict_row,
    "connect_timeout": TIEMPO_DE_CONEXION_S,
    "options": _TOPE_DE_SENTENCIA,
}
_pools: dict[str, ConnectionPool[Conexion]] = {}
_cerrojo_pools = threading.Lock()


@dataclass(frozen=True)
class Cargado:
    """Lo que hay en la base: el conocimiento en la forma del contrato (sin validar) y la identidad de cada regla."""

    conocimiento: dict[str, object]
    source_versions: list[str]


def _pool(dsn: str) -> ConnectionPool[Conexion]:
    """Con DSN vacío libpq usaría PGHOST/PGUSER del entorno: eso no es una configuración, es un accidente."""
    if not dsn:
        raise RuntimeError("DSN vacío: falta configurar la conexión")
    with _cerrojo_pools:
        pool = _pools.get(dsn)
        if pool is None:
            pool = ConnectionPool(
                dsn,
                connection_class=Conexion,
                kwargs=_OPCIONES,
                min_size=1,
                max_size=int(os.environ.get("GRAFO_PG_POOL", "10")),
                timeout=TIEMPO_DE_CONEXION_S,
                check=ConnectionPool.check_connection,
                name=f"grafo-{len(_pools) + 1}",  # sin el DSN: el nombre sale en los logs
                open=True,
            )
            _pools[dsn] = pool
    return pool


@contextmanager
def _conecta(dsn: str) -> Iterator[Conexion]:
    """La conexión del pool de su rol, o una directa si el pool no la da a tiempo. Confirma al salir bien."""
    pool = _pool(dsn)
    try:
        con = pool.getconn(timeout=ESPERA_DEL_POOL_S)
    except PoolTimeout:
        directa = psycopg.connect(
            dsn, row_factory=dict_row, connect_timeout=TIEMPO_DE_CONEXION_S, options=_TOPE_DE_SENTENCIA
        )
        with directa:
            yield directa
        return
    try:
        yield con
        con.commit()
    except BaseException:
        if not con.closed:
            con.rollback()
        raise
    finally:
        pool.putconn(con)


def cierra_pools() -> None:
    with _cerrojo_pools:
        for pool in _pools.values():
            pool.close()
        _pools.clear()


atexit.register(cierra_pools)


_CONSULTAS = {
    "paquete": "select version, procedencia from conocimiento.paquete",
    "jurisdicciones": "select codigo, nombre from conocimiento.jurisdicciones order by orden, codigo",
    "dimensiones": "select codigo, nombre, vocabulario, frases from conocimiento.dimensiones order by orden, codigo",
    "dominios": (
        "select clave, nombre, jurisdiccion, dimension, cita, corte::text as corte, procedencia, categorias "
        "from conocimiento.dominios order by orden, clave"
    ),
    "categorias": (
        "select clave, nombre, descripcion, keywords, exclusiones from conocimiento.categorias order by orden, clave"
    ),
    "reglas": (
        "select clave, jurisdiccion, dimension, titulo, texto_resumen, fuente_cita, fuente_url, source_version, "
        "vigente_desde::text as vigente_desde, vigente_hasta::text as vigente_hasta, reemplaza "
        "from conocimiento.reglas order by orden, clave"
    ),
    "impactos": (
        "select regla, categoria, regimen, veredicto_base, tope_monto, tope_pct, requisitos, banderas, parametros "
        "from conocimiento.impactos order by regla, posicion"
    ),
}


def lee_conocimiento(dsn_servicio: str) -> Cargado:
    with _conecta(dsn_servicio) as con:
        filas = {nombre: con.execute(consulta).fetchall() for nombre, consulta in _CONSULTAS.items()}
    return ensambla(filas)


def _sin_nulos(fila: Fila, opcionales: tuple[str, ...]) -> Fila:
    """Los opcionales del contrato que en la base son NULL no van: así lo cargado es igual al recorte."""
    return {k: v for k, v in fila.items() if not (k in opcionales and v is None)}


def ensambla(filas: dict[str, list[Fila]]) -> Cargado:
    """De las filas de la base a la forma del contrato (pura, se prueba sin base)."""
    impactos: dict[str, list[Fila]] = defaultdict(list)
    for i in filas["impactos"]:
        impacto = {k: v for k, v in i.items() if k != "regla"}
        impactos[str(i["regla"])].append(_sin_nulos(impacto, ("tope_monto", "tope_pct")))
    reglas = [
        {
            **_sin_nulos({k: v for k, v in r.items() if k != "source_version"}, ("reemplaza",)),
            "impactos": impactos[str(r["clave"])],
        }
        for r in filas["reglas"]
    ]
    paquete = filas["paquete"][0] if filas["paquete"] else {"version": "0.0.0", "procedencia": ""}
    conocimiento = {
        "version": paquete["version"],
        "procedencia": paquete["procedencia"],
        "jurisdicciones": filas["jurisdicciones"],
        "dimensiones": [_sin_nulos(d, ("frases",)) for d in filas["dimensiones"]],
        "dominios": filas["dominios"],
        "categorias": [_sin_nulos(c, ("descripcion",)) for c in filas["categorias"]],
        "reglas": reglas,
    }
    return Cargado(conocimiento, [str(r["source_version"]) for r in filas["reglas"]])


def identidad(source_versions: list[str]) -> str | None:
    """La identidad de lo cargado: la `source_version` de todas las reglas si es una; «mixta» si son varias."""
    distintas = set(source_versions)
    if not distintas:
        return None
    return distintas.pop() if len(distintas) == 1 else "mixta"


def cuenta_reglas(dsn_servicio: str) -> int:
    with _conecta(dsn_servicio) as con:
        fila = con.execute("select count(*) as n from conocimiento.reglas").fetchone()
    n = fila["n"] if fila else None
    if not isinstance(n, int):
        raise RuntimeError("la cuenta de reglas no volvió como un entero")
    return n


# --- La bitácora ---------------------------------------------------------------------------------------------


def guarda_evaluacion(dsn_vertical: str, *, identidad: str, pregunta: Fila, hoy: date, respuesta: Fila) -> str:
    """Añade una evaluación. La vertical la pone la base (por el rol); este código no puede elegirla."""
    with _conecta(dsn_vertical) as con:
        fila = con.execute(
            "insert into bitacora.evaluaciones (identidad, pregunta, hoy, respuesta) values (%s, %s, %s, %s) "
            "returning id",
            (identidad, Jsonb(pregunta), hoy, Jsonb(respuesta)),
        ).fetchone()
    assert fila is not None
    return str(fila["id"])


_COLUMNAS = "id::text as id, creada, vertical, identidad, pregunta, hoy::text as hoy, respuesta"


def lista_evaluaciones(dsn_vertical: str, limite: int) -> list[Fila]:
    with _conecta(dsn_vertical) as con:
        consulta = f"select {_COLUMNAS} from bitacora.evaluaciones order by creada desc limit %s"  # noqa: S608
        return con.execute(consulta, (limite,)).fetchall()


def lee_evaluacion(dsn_vertical: str, ident: str) -> Fila | None:
    try:
        UUID(ident)
    except ValueError:
        return None
    with _conecta(dsn_vertical) as con:
        consulta = f"select {_COLUMNAS} from bitacora.evaluaciones where id = %s"  # noqa: S608 (columnas fijas)
        return con.execute(consulta, (ident,)).fetchone()
