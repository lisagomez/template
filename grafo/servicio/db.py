"""db.py: el acceso a Postgres del grafo. Lazy por diseño: importar este módulo NO abre conexiones.

Es lo que Hermes aprendió en el PRP-002: el OpenAPI se genera sin base. Dos lados, con roles distintos:
- **el conocimiento**, como grafo_servicio: solo lectura. Lo cargado vuelve con la forma del contrato y en el orden
  del recorte (`orden`), y además con la `source_version` de cada regla, para calcular la identidad sobre lo que de
  verdad se cargó;
- **la bitácora**, con el rol de la vertical que pregunta (grafo_negocio o grafo_clientes). La base pone la
  vertical en cada fila y la RLS no deja ver la de la otra. Actualizar o borrar lo rechaza la base, no este código.
"""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from datetime import date
from uuid import UUID

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

TIEMPO_DE_CONEXION_S = 5
Fila = dict[str, object]


@dataclass(frozen=True)
class Cargado:
    """Lo que hay en la base: el conocimiento en la forma del contrato (sin validar) y la identidad de cada regla."""

    conocimiento: dict[str, object]
    source_versions: list[str]


def _conecta(dsn: str) -> psycopg.Connection[Fila]:
    """Con DSN vacío libpq usaría PGHOST/PGUSER del entorno: eso no es una configuración, es un accidente."""
    if not dsn:
        raise RuntimeError("DSN vacío: falta configurar la conexión")
    opciones = f"-c statement_timeout={TIEMPO_DE_CONEXION_S * 1000}"
    return psycopg.connect(dsn, row_factory=dict_row, connect_timeout=TIEMPO_DE_CONEXION_S, options=opciones)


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
