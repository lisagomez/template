"""El servicio entero contra el Postgres real: carga, identidad, evaluación registrada, reproducción y caída.

El último caso apaga el contenedor a propósito y lo vuelve a encender: con Postgres caído no sale nada con forma de
veredicto, ni con el conocimiento ya en memoria (no hay bitácora) ni sin él.
"""

import pytest
from fastapi.testclient import TestClient
from servicio_de_prueba import IDENTIDAD, ajustes, cabecera

from app import crea_app, nucleo_por_defecto

pytestmark = pytest.mark.pg

CTX = {"jurisdiccion": "MX", "dimension": "fiscal", "regimen": "PM_TITULO_II", "fecha": "2026-06-15"}
SAP = {"jurisdiccion": "MX", "dimension": "soporte_sap", "regimen": "S4HANA", "fecha": "2026-12-01"}


def _cliente(pg):
    a = ajustes(pg.dsn("grafo_servicio"), {"negocio": pg.dsn("grafo_negocio"), "clientes": pg.dsn("grafo_clientes")})
    return TestClient(crea_app(nucleo_por_defecto(lambda: a), ajustes=lambda: a))


def _post(c, contexto, texto, vertical="negocio"):
    return c.post(
        "/evaluaciones", json={"contexto": contexto, "conceptos": [{"descripcion": texto}]}, headers=cabecera(vertical)
    )


def test_la_identidad_sale_de_lo_cargado_en_postgres(pg):
    c = _cliente(pg)
    assert c.get("/health").json() == {"status": "ok", "db": "ok", "reglas": 104, "identidad": IDENTIDAD}
    r = _post(c, CTX, "Honorarios de consultoria fiscal")
    assert r.status_code == 200 and r.json()["identidad"] == IDENTIDAD
    assert r.json()["conceptos"][0]["veredicto"] == "deducible"


def test_lo_registrado_se_reproduce_igual(pg):
    c = _cliente(pg)
    for contexto, texto in ((CTX, "Honorarios de consultoria fiscal"), (SAP, "dump MESSAGE_TYPE_UNKNOWN")):
        ident = _post(c, contexto, texto).json()["id"]
        fila = c.get(f"/evaluaciones/{ident}", headers=cabecera("negocio")).json()
        assert fila["vertical"] == "negocio" and fila["identidad"] == IDENTIDAD
        r = c.post(f"/evaluaciones/{ident}/reproduccion", headers=cabecera("negocio")).json()
        assert r == {"id": ident, "identidad": IDENTIDAD, "reproducida": True}


def test_una_pregunta_sin_fecha_se_reproduce_con_su_fecha_de_consulta(pg):
    c = _cliente(pg)
    sin_fecha = {k: v for k, v in CTX.items() if k != "fecha"}
    body = _post(c, sin_fecha, "Honorarios de consultoria fiscal").json()
    assert body["contexto"]["fecha_supuesta"] is True
    assert c.post(f"/evaluaciones/{body['id']}/reproduccion", headers=cabecera("negocio")).json()["reproducida"] is True


def test_la_frontera_por_vertical_vale_por_la_api(pg):
    c = _cliente(pg)
    de_clientes = _post(c, CTX, "Honorarios", vertical="clientes").json()["id"]
    assert c.get(f"/evaluaciones/{de_clientes}", headers=cabecera("negocio")).status_code == 404
    assert {f["vertical"] for f in c.get("/evaluaciones?limit=100", headers=cabecera("negocio")).json()} == {"negocio"}


def test_lo_que_guarda_la_bitacora_de_un_dominio_interno_no_lleva_su_fuente(pg):
    c = _cliente(pg)
    ident = _post(c, SAP, "dump MESSAGE_TYPE_UNKNOWN").json()["id"]
    fila = c.get(f"/evaluaciones/{ident}", headers=cabecera("negocio")).json()
    concepto = fila["respuesta"]["conceptos"][0]
    assert (concepto["cita"], concepto["fuente"], concepto["fuentes"]) == ("interna", None, [])
    assert "Experiencia documentada" not in str(fila)


def test_con_postgres_caido_nada_tiene_forma_de_veredicto(pg):
    caliente = _cliente(pg)
    assert _post(caliente, CTX, "Honorarios").status_code == 200  # conocimiento ya en memoria
    pg.detiene()
    try:
        r = _post(caliente, CTX, "Honorarios de consultoria fiscal")
        assert r.status_code == 503 and r.json()["tipo"] == "bitacora_no_disponible"
        assert "veredicto" not in r.text and "deducible" not in r.text
        frio = _cliente(pg)
        r = _post(frio, CTX, "Honorarios de consultoria fiscal")
        assert r.status_code == 503 and r.json()["tipo"] == "conocimiento_no_disponible"
        salud = frio.get("/health").json()
        assert salud["status"] == "ok" and salud["db"].startswith("no disponible") and salud["identidad"] is None
    finally:
        pg.arranca()
    assert _post(_cliente(pg), CTX, "Honorarios").status_code == 200
