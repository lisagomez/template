"""La llave maestra solo en la instalación, y ninguna clave en claro (decisión del laboratorio del 2026-12-17).

El job de rutina (`grafo-migra`) llevaba la clave del superusuario, el único rol que puede quitar el candado de la
bitácora. Ahora la instalación (`instala`) se corre una vez a mano, y la siembra de cada despliegue (`siembra`) entra
solo como `grafo_migrador`. Al crear los roles se manda el verificador SCRAM, no la clave.
"""

import re
from pathlib import Path

import psycopg
import pytest
from psycopg.conninfo import make_conninfo

import db
import migra

COMPOSE = (Path(__file__).resolve().parents[3] / "docker-compose.yml").read_text(encoding="utf-8")
CLAVE = "clave-de-prueba-que-no-debe-viajar-0123456789"


def _bloque(servicio: str) -> str:
    """El bloque de un servicio del compose, hasta el siguiente servicio."""
    m = re.search(rf"(?ms)^  {re.escape(servicio)}:\n(.*?)(?=^  [a-z0-9-]+:\n|^[a-z])", COMPOSE)
    assert m, f"no está el servicio {servicio}"
    return m.group(1)


def test_el_despliegue_de_rutina_no_lleva_la_llave_maestra():
    rutina, instalacion = _bloque("grafo-migra"), _bloque("grafo-instala")
    assert "GRAFO_PG_ADMIN" not in rutina and "GRAFO_PG_CLAVE_SERVICIO" not in rutina
    assert '"siembra"' in rutina and "GRAFO_PG_MIGRADOR:" in rutina
    assert "GRAFO_PG_ADMIN:" in instalacion and '"instala"' in instalacion
    assert 'profiles: ["grafo-instala"]' in instalacion and 'restart: "no"' in instalacion


def test_el_verificador_no_lleva_la_clave():
    v = migra.verificador_scram(CLAVE)
    assert v.startswith("SCRAM-SHA-256$4096:") and CLAVE not in v
    assert migra.verificador_scram(CLAVE) != v  # sal nueva cada vez


en_postgres = pytest.mark.pg


@en_postgres
def test_la_sentencia_que_crea_un_rol_no_lleva_la_clave(pg):
    with psycopg.connect(pg.admin) as con:
        texto = migra.sentencia_rol("grafo_servicio", True, CLAVE).as_string(con)
    assert CLAVE not in texto and "SCRAM-SHA-256$4096:" in texto


@en_postgres
def test_con_el_verificador_se_entra_con_la_clave_y_no_con_otra(pg):
    rol = "grafo_prueba_scram"
    with psycopg.connect(pg.admin, autocommit=True) as con:
        con.execute(f"drop role if exists {rol}")
        con.execute(migra.sentencia_rol(rol, False, CLAVE))
    try:
        with psycopg.connect(make_conninfo(pg.admin, user=rol, password=CLAVE)) as con:
            assert con.execute("select current_user").fetchone() == (rol,)
        with pytest.raises(psycopg.OperationalError):
            psycopg.connect(make_conninfo(pg.admin, user=rol, password=CLAVE + "x"))
    finally:
        with psycopg.connect(pg.admin, autocommit=True) as con:
            con.execute(f"drop role if exists {rol}")


@en_postgres
def test_la_siembra_de_rutina_entra_solo_como_el_migrador(pg, monkeypatch):
    for variable in ("GRAFO_PG_ADMIN", "GRAFO_PG_CLAVE_MIGRADOR", "GRAFO_PG_CLAVE_SERVICIO"):
        monkeypatch.delenv(variable, raising=False)
    monkeypatch.setenv("GRAFO_PG_MIGRADOR", pg.dsn("grafo_migrador"))
    antes = len(db.lista_evaluaciones(pg.dsn("grafo_negocio"), 100))
    assert migra.main(["migra.py", "siembra"]) == 0
    assert len(db.lista_evaluaciones(pg.dsn("grafo_negocio"), 100)) == antes


@en_postgres
def test_la_siembra_sin_instalacion_dice_que_falta_sin_imprimir_la_clave(pg, monkeypatch):
    monkeypatch.setenv("GRAFO_PG_MIGRADOR", make_conninfo(pg.admin, user="grafo_no_instalado", password=CLAVE))
    with pytest.raises(SystemExit, match="falta la instalación") as salida:
        migra.main(["migra.py", "siembra"])
    assert CLAVE not in str(salida.value)


@en_postgres
def test_el_migrador_no_puede_ponerse_el_rol_de_la_bitacora(pg):
    with psycopg.connect(pg.dsn("grafo_migrador")) as con, pytest.raises(psycopg.errors.InsufficientPrivilege):
        con.execute("set role grafo_bitacora")
