"""La API: contrato, validación, fallo tipado, cita interna y OpenAPI sin base.

Llevadas al contrato al importar: el `estado` de Hermes pasa a `veredicto` y `motivo`, la evaluación pide el token de
una vertical y no hay contexto por defecto (el régimen es obligatorio). Cambios declarados en schemas.py y nucleo.py.
"""

import json

import pytest
from apoyo import SEED
from servicio_de_prueba import IDENTIDAD, BitacoraEnMemoria, cabecera, cae, carga_del_seed, cliente

import app as modulo_app
import db
import publica

CTX = {"jurisdiccion": "MX", "dimension": "fiscal", "regimen": "PM_TITULO_II", "fecha": "2026-06-15"}
INTERNAS = [r for r in SEED["reglas"] if r["dimension"] in ("soporte_sap", "estilo-guion")]
SECRETOS = sorted({x for r in INTERNAS for x in (r["fuente_cita"], r["fuente_url"])})


def _post(c, conceptos, vertical="negocio", **ctx):
    return c.post(
        "/evaluaciones", json={"contexto": {**CTX, **ctx}, "conceptos": conceptos}, headers=cabecera(vertical)
    )


def test_openapi_sin_db():
    """Gotcha PRP-002: el contrato se genera sin postgres (para imprimir el CLI)."""
    spec = modulo_app.app.openapi()
    for ruta in ("/evaluaciones", "/evaluaciones/{ident}/reproduccion", "/health", "/reglas", "/dominios"):
        assert ruta in spec["paths"], ruta
    c, _ = cliente()
    assert c.get("/openapi.json").status_code == 200


def test_evaluacion_con_veredicto_identidad_y_registro():
    c, memoria = cliente()
    r = _post(
        c,
        [
            {"descripcion": "Honorarios de consultoria fiscal", "importe": 12000},
            {"descripcion": "Carga de gasolina magna", "importe": 800},
        ],
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["identidad"] == IDENTIDAD and body["id"] == memoria.filas[0]["id"]
    honorarios, gasolina = body["conceptos"]
    assert (honorarios["motivo"], honorarios["veredicto"], honorarios["cita"]) == ("regla", "deducible", "publica")
    assert honorarios["fuente"]["clave"] == "MX-LISR-27-V"
    assert (gasolina["motivo"], gasolina["veredicto"]) == ("regla", "dudoso")
    assert body["veredicto_global"] is None and body["disclaimer"]
    assert memoria.filas[0]["respuesta"] == {k: v for k, v in body.items() if k not in ("id", "identidad")}


def test_no_clasificable_no_da_veredicto():
    c, _ = cliente()
    concepto = _post(c, [{"descripcion": "Ajuste contable interno XYZ"}]).json()["conceptos"][0]
    assert (concepto["motivo"], concepto["veredicto"], concepto["fuente"]) == ("sin_regla", None, None)


@pytest.mark.parametrize("cabeceras", [{}, {"Authorization": "Bearer corto"}, {"Authorization": "Basic xyz"}])
def test_sin_el_token_de_una_vertical_no_se_evalua(cabeceras):
    c, memoria = cliente()
    r = c.post("/evaluaciones", json={"contexto": CTX, "conceptos": [{"descripcion": "Honorarios"}]}, headers=cabeceras)
    assert r.status_code == 401 and r.json()["tipo"] == "no_autorizado"
    assert memoria.filas == []


@pytest.mark.parametrize(
    "cuerpo",
    [
        {"contexto": CTX, "conceptos": []},
        {"contexto": CTX, "conceptos": [{"descripcion": "   "}]},
        {"contexto": CTX, "conceptos": [{"descripcion": "Honorarios", "importe": -5}]},
        {"contexto": {k: v for k, v in CTX.items() if k != "regimen"}, "conceptos": [{"descripcion": "Honorarios"}]},
        {"contexto": {**CTX, "fecha": "2026-02-30"}, "conceptos": [{"descripcion": "Honorarios"}]},
    ],
)
def test_una_pregunta_invalida_es_un_fallo_tipado(cuerpo):
    c, _ = cliente()
    r = c.post("/evaluaciones", json=cuerpo, headers=cabecera("negocio"))
    assert r.status_code == 422
    assert set(r.json()) == {"tipo", "detalle"} and r.json()["tipo"] == "pregunta_invalida"


# --- las 7 dimensiones y la cita interna ---------------------------------------------------------------------

PREGUNTAS = {
    "fiscal": ("MX", "PM_TITULO_II", "2026-06-15", "Honorarios de consultoria fiscal"),
    "contable": ("MX", "GENERAL", "2026-06-15", "laptop para el contador"),
    "contractual": ("MX", "GENERAL", "2026-06-15", "clausula de confidencialidad"),
    "datos-personales": ("MX", "GENERAL", "2026-06-15", "correo personal de titular"),
    "regulatorio": ("MX", "GENERAL", "2026-06-15", "Uso de drones para delivery en Mexico"),
    "soporte_sap": ("MX", "S4HANA", "2026-12-01", "dump MESSAGE_TYPE_UNKNOWN"),
    "estilo-guion": ("MX", "GENERAL", "2026-12-01", "el mejor del mundo"),
}


@pytest.mark.parametrize("dimension", sorted(PREGUNTAS))
def test_cada_dimension_da_veredicto_de_su_vocabulario(dimension):
    jur, regimen, fecha, texto = PREGUNTAS[dimension]
    c, _ = cliente()
    concepto = _post(
        c, [{"descripcion": texto}], jurisdiccion=jur, dimension=dimension, regimen=regimen, fecha=fecha
    ).json()["conceptos"][0]
    vocabulario = next(d["vocabulario"] for d in SEED["dimensiones"] if d["codigo"] == dimension)
    assert concepto["motivo"] == "regla" and concepto["veredicto"] in vocabulario, concepto
    interna = dimension in ("soporte_sap", "estilo-guion")
    assert concepto["cita"] == ("interna" if interna else "publica")
    assert (concepto["fuente"] is None) is interna


def _todas_las_rutas(c):
    """Lo que sale por cada ruta del servicio, junto: evaluar, bitácora, reglas, salud y dominios."""
    salidas = []
    for dimension in ("soporte_sap", "estilo-guion"):
        jur, regimen, fecha, texto = PREGUNTAS[dimension]
        salidas.append(
            _post(
                c,
                [{"descripcion": texto}, {"descripcion": "nada que ver"}],
                jurisdiccion=jur,
                dimension=dimension,
                regimen=regimen,
                fecha=fecha,
            ).json()
        )
    salidas.append(c.get("/evaluaciones", headers=cabecera("negocio")).json())
    for ruta in ("/reglas", "/salud-conocimiento", "/dominios", "/categorias", "/dimensiones"):
        salidas.append(c.get(ruta).json())
    return json.dumps(salidas, ensure_ascii=False)


def test_ninguna_ruta_expone_la_fuente_de_un_dominio_interno():
    c, _ = cliente()
    todo = _todas_las_rutas(c)
    assert SECRETOS and not [s for s in SECRETOS if s in todo]


def test_contraprueba_sin_la_politica_de_cita_la_fuente_interna_se_filtra(monkeypatch):
    monkeypatch.setattr(publica, "_cita_del_concepto", lambda c, ambito, conocimiento: "publica")
    monkeypatch.setattr(publica, "cita_de_regla", lambda c, r: "publica")
    c, _ = cliente()
    assert [s for s in SECRETOS if s in _todas_las_rutas(c)]


# --- sin veredicto no hay respuesta --------------------------------------------------------------------------


def test_conocimiento_caido_es_un_fallo_sin_forma_de_veredicto():
    c, memoria = cliente(carga=cae)
    r = _post(c, [{"descripcion": "Honorarios de consultoria fiscal"}])
    assert r.status_code == 503 and r.json()["tipo"] == "conocimiento_no_disponible"
    assert set(r.json()) == {"tipo", "detalle"} and memoria.filas == []


def test_conocimiento_invalido_no_se_usa():
    roto = carga_del_seed()
    roto.conocimiento["reglas"][0]["impactos"][0]["veredicto_base"] = "inventado"
    c, _ = cliente(carga=lambda: roto)
    r = _post(c, [{"descripcion": "Honorarios de consultoria fiscal"}])
    assert r.status_code == 503 and "veredicto_fuera_de_vocabulario" in r.json()["detalle"]


def test_bitacora_caida_no_entrega_el_veredicto():
    memoria = BitacoraEnMemoria()
    memoria.caida = True
    c, _ = cliente(bitacora=memoria)
    r = _post(c, [{"descripcion": "Honorarios de consultoria fiscal"}])
    assert r.status_code == 503 and r.json() == {"tipo": "bitacora_no_disponible", "detalle": r.json()["detalle"]}
    assert "veredicto" not in r.text and "deducible" not in r.text


def test_health_sin_db_no_se_cae():
    c, _ = cliente(carga=cae, sonda=cae)
    body = c.get("/health").json()
    assert body["status"] == "ok" and body["reglas"] is None and body["identidad"] is None
    assert body["db"].startswith("no disponible")


def test_health_con_conocimiento_dice_su_identidad():
    c, _ = cliente()
    assert c.get("/health").json() == {"status": "ok", "db": "ok", "reglas": 104, "identidad": IDENTIDAD}


# --- la bitácora por la API ----------------------------------------------------------------------------------


def test_cada_vertical_lista_solo_lo_suyo():
    c, _ = cliente()
    _post(c, [{"descripcion": "Honorarios"}], vertical="negocio")
    _post(c, [{"descripcion": "Honorarios"}], vertical="clientes")
    assert {f["vertical"] for f in c.get("/evaluaciones", headers=cabecera("clientes")).json()} == {"clientes"}


def test_listado_limit_invalido_es_422():
    c, _ = cliente()
    assert c.get("/evaluaciones?limit=0", headers=cabecera("negocio")).status_code == 422


def test_reproducir_da_lo_mismo_y_una_respuesta_alterada_no():
    c, memoria = cliente()
    ident = _post(c, [{"descripcion": "Honorarios de consultoria fiscal"}]).json()["id"]
    assert c.post(f"/evaluaciones/{ident}/reproduccion", headers=cabecera("negocio")).json()["reproducida"] is True
    memoria.filas[0]["respuesta"]["veredicto_global"] = "no_deducible"
    assert c.post(f"/evaluaciones/{ident}/reproduccion", headers=cabecera("negocio")).json()["reproducida"] is False


def test_reproducir_con_otro_conocimiento_se_dice_y_no_se_calcula():
    c, memoria = cliente()
    ident = _post(c, [{"descripcion": "Honorarios"}]).json()["id"]
    memoria.filas[0]["identidad"] = "@tu-scope/conocimiento@0.2.0 sha256:73023d…"
    r = c.post(f"/evaluaciones/{ident}/reproduccion", headers=cabecera("negocio"))
    assert r.status_code == 409 and r.json()["tipo"] == "otro_conocimiento"


def test_la_otra_vertical_no_reproduce_lo_ajeno():
    c, _ = cliente()
    ident = _post(c, [{"descripcion": "Honorarios"}], vertical="negocio").json()["id"]
    assert c.post(f"/evaluaciones/{ident}/reproduccion", headers=cabecera("clientes")).status_code == 404


def test_importar_db_no_conecta(monkeypatch):
    """Gotcha PRP-002: importar db (vía app) jamás abre conexiones."""
    monkeypatch.setattr(db.psycopg, "connect", cae)
    assert modulo_app.app.openapi()["info"]["title"] == "grafo"
