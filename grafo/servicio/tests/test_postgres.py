"""El Postgres propio, de verdad: lo cargado es el recorte, y la base impone el solo añadir y la frontera por vertical.

Cada guarda con su contraprueba. Lo que se fija aquí no depende del código del servicio, sino de la base:
- ningún rol del grafo es superusuario, tiene BYPASSRLS ni es dueño de una tabla que no le toca (C7);
- negocio no ve lo de clientes ni al revés, y ninguno puede firmar con la vertical de otro;
- actualizar, borrar o vaciar la bitácora se rechaza, también para el dueño;
- resembrar no borra la bitácora, y una regla de otro pin vuelve «mixta» la identidad.
"""

import json
from datetime import date
from pathlib import Path

import psycopg
import pytest

import db
import migra
from contrato import Conocimiento

pytestmark = pytest.mark.pg

RECORTE = json.loads(
    (Path(__file__).resolve().parent.parent / "seed" / "paquete" / "recorte.json").read_text(encoding="utf-8")
)
PIN = json.loads((Path(__file__).resolve().parent.parent / "seed" / "paquete" / "PIN.json").read_text(encoding="utf-8"))
IDENTIDAD = f"{PIN['nombre']}@{PIN['version']} {PIN['sha256_recorte']}"


def _guarda(pg, rol, texto="prueba sintética"):
    return db.guarda_evaluacion(
        pg.dsn(rol),
        identidad=IDENTIDAD,
        pregunta={"conceptos": [{"descripcion": texto}]},
        hoy=date(2026, 12, 16),
        respuesta={"sintetica": True},
    )


# --- lo cargado ----------------------------------------------------------------------------------------------


def test_lo_cargado_de_postgres_es_el_recorte(pg):
    cargado = db.lee_conocimiento(pg.dsn("grafo_servicio"))
    assert Conocimiento.model_validate(cargado.conocimiento) == Conocimiento.model_validate(RECORTE)
    assert db.identidad(cargado.source_versions) == IDENTIDAD
    assert len(cargado.source_versions) == 104


def test_la_identidad_de_un_seed_mezclado_es_mixta(pg):
    with psycopg.connect(pg.dsn("grafo_migrador"), autocommit=True) as con:
        con.execute(
            "insert into conocimiento.reglas (clave, jurisdiccion, dimension, titulo, texto_resumen, fuente_cita, "
            "fuente_url, source_version, vigente_desde, orden) values ('X-VIEJA', 'MX', 'fiscal', 't', 'x', 'c', "
            "'https://e.org', '@tu-scope/conocimiento@0.2.0 sha256:73023d…', '2020-01-01', 999)"
        )
        try:
            assert db.identidad(db.lee_conocimiento(pg.dsn("grafo_servicio")).source_versions) == "mixta"
        finally:
            con.execute("delete from conocimiento.reglas where clave = 'X-VIEJA'")
    assert db.identidad(db.lee_conocimiento(pg.dsn("grafo_servicio")).source_versions) == IDENTIDAD


# --- los roles (C7) ------------------------------------------------------------------------------------------


def test_ningun_rol_del_grafo_es_superusuario_ni_salta_la_rls(pg):
    with psycopg.connect(pg.admin) as con:
        filas = con.execute(
            "select rolname, rolsuper, rolbypassrls, rolcreaterole, rolcreatedb from pg_roles "
            "where rolname like 'grafo\\_%' order by rolname"
        ).fetchall()
    assert [f[0] for f in filas] == sorted([*migra.ROLES, "grafo_bitacora"])
    assert all(f[1:] == (False, False, False, False) for f in filas), filas


def test_el_servicio_y_las_verticales_no_son_duenos_de_nada(pg):
    with psycopg.connect(pg.admin) as con:
        duenos = con.execute(
            "select schemaname, tableowner from pg_tables where schemaname in ('conocimiento', 'bitacora')"
        ).fetchall()
        login = con.execute("select rolcanlogin from pg_roles where rolname = 'grafo_bitacora'").fetchone()
    assert {d[1] for d in duenos if d[0] == "conocimiento"} == {"grafo_migrador"}
    assert {d[1] for d in duenos if d[0] == "bitacora"} == {"grafo_bitacora"}
    assert login == (False,)


@pytest.mark.parametrize(
    "orden",
    [
        "alter table bitacora.evaluaciones disable trigger solo_anadir",
        "alter table bitacora.evaluaciones no force row level security",
        "drop table bitacora.evaluaciones",
    ],
)
def test_ni_el_migrador_puede_desarmar_la_bitacora(pg, orden):
    """Hallazgo del revisor: cuando el migrador era el dueño, podía desactivar el disparador o borrar la tabla."""
    with psycopg.connect(pg.dsn("grafo_migrador")) as con, pytest.raises(psycopg.errors.InsufficientPrivilege):
        con.execute(orden)


def test_el_servicio_no_ve_la_bitacora_y_las_verticales_no_tocan_el_conocimiento(pg):
    with psycopg.connect(pg.dsn("grafo_servicio")) as con, pytest.raises(psycopg.errors.InsufficientPrivilege):
        con.execute("select * from bitacora.evaluaciones")
    with psycopg.connect(pg.dsn("grafo_negocio")) as con, pytest.raises(psycopg.errors.InsufficientPrivilege):
        con.execute("delete from conocimiento.reglas")


# --- la bitácora ---------------------------------------------------------------------------------------------


def test_cada_vertical_ve_solo_lo_suyo(pg):
    de_negocio = _guarda(pg, "grafo_negocio")
    de_clientes = _guarda(pg, "grafo_clientes")
    assert db.lee_evaluacion(pg.dsn("grafo_negocio"), de_negocio)["vertical"] == "negocio"
    assert db.lee_evaluacion(pg.dsn("grafo_clientes"), de_negocio) is None
    assert db.lee_evaluacion(pg.dsn("grafo_negocio"), de_clientes) is None
    assert {f["vertical"] for f in db.lista_evaluaciones(pg.dsn("grafo_clientes"), 100)} == {"clientes"}


def test_una_vertical_no_puede_firmar_con_la_vertical_de_otra(pg):
    """Contraprueba: aunque el código lo intente, la base no deja a negocio escribir como clientes."""
    with psycopg.connect(pg.dsn("grafo_negocio")) as con, pytest.raises(psycopg.errors.InsufficientPrivilege):
        con.execute(
            "insert into bitacora.evaluaciones (vertical, identidad, pregunta, hoy, respuesta) "
            "values ('clientes', 'x', '{}', '2026-12-16', '{}')"
        )


@pytest.mark.parametrize(
    "orden", ["update bitacora.evaluaciones set identidad = 'otra'", "delete from bitacora.evaluaciones"]
)
def test_la_bitacora_es_de_solo_anadir_para_la_vertical(pg, orden):
    _guarda(pg, "grafo_negocio")
    with psycopg.connect(pg.dsn("grafo_negocio")) as con, pytest.raises(psycopg.errors.InsufficientPrivilege):
        con.execute(orden)


@pytest.mark.parametrize(
    "orden",
    [
        "update bitacora.evaluaciones set identidad = 'otra'",
        "delete from bitacora.evaluaciones",
        "truncate bitacora.evaluaciones",
    ],
)
def test_la_bitacora_es_de_solo_anadir_incluso_para_el_superusuario(pg, orden):
    """El disparador no depende de permisos: lo choca hasta el superusuario, que salta la RLS."""
    _guarda(pg, "grafo_negocio")
    with psycopg.connect(pg.admin) as con, pytest.raises(psycopg.errors.InsufficientPrivilege, match="solo añadir"):
        con.execute(orden)


def test_el_migrador_no_toca_ninguna_fila_de_la_bitacora(pg):
    _guarda(pg, "grafo_negocio")
    with psycopg.connect(pg.admin) as con:
        antes = con.execute(
            "select count(*), count(*) filter (where identidad = 'otra') from bitacora.evaluaciones"
        ).fetchone()
    with psycopg.connect(pg.dsn("grafo_migrador"), autocommit=True) as con:
        for orden in ("update bitacora.evaluaciones set identidad = 'otra'", "delete from bitacora.evaluaciones"):
            with pytest.raises(psycopg.errors.InsufficientPrivilege):
                con.execute(orden)
    with psycopg.connect(pg.admin) as con:
        despues = con.execute(
            "select count(*), count(*) filter (where identidad = 'otra') from bitacora.evaluaciones"
        ).fetchone()
    assert despues == antes


def test_resembrar_no_borra_la_bitacora(pg):
    _guarda(pg, "grafo_negocio")
    _guarda(pg, "grafo_clientes")
    antes = (
        len(db.lista_evaluaciones(pg.dsn("grafo_negocio"), 100)),
        len(db.lista_evaluaciones(pg.dsn("grafo_clientes"), 100)),
    )
    migra.siembra(pg.dsn("grafo_migrador"))  # la siembra de rutina, solo como el migrador
    migra.instala(pg.credenciales)  # y reinstalar tampoco la toca
    despues = (
        len(db.lista_evaluaciones(pg.dsn("grafo_negocio"), 100)),
        len(db.lista_evaluaciones(pg.dsn("grafo_clientes"), 100)),
    )
    assert despues == antes and antes[0] > 0 and antes[1] > 0
    assert db.identidad(db.lee_conocimiento(pg.dsn("grafo_servicio")).source_versions) == IDENTIDAD
