"""Las rutas de lectura del conocimiento: /reglas, /jurisdicciones, /dimensiones, /categorias y /dominios.

Las mismas intenciones que en Hermes (OpenAPI sin base, filtros que normalizan, `vigente` a la fecha pedida, 503 y no
500 sin base), sobre el servicio del contrato: el seed de 19 dominios, la dimensión con su vocabulario y los dominios
con su cita.
"""

from apoyo import SEED
from servicio_de_prueba import cae, cliente

import app as modulo_app


def test_openapi_sin_db_incluye_lectura():
    rutas = modulo_app.app.openapi()["paths"]
    for ruta in ("/reglas", "/dimensiones", "/jurisdicciones", "/categorias", "/dominios", "/salud-conocimiento"):
        assert ruta in rutas, ruta


def test_reglas_completas_con_seed_real():
    c, _ = cliente()
    reglas = c.get("/reglas").json()
    assert len(reglas) == len(SEED["reglas"]) == 104
    assert {r["cita"] for r in reglas} == {"publica", "interna"}
    assert all(r["impactos"] and r["texto_resumen"] for r in reglas if r["cita"] == "publica")
    # De una regla interna solo consta que existe: su contenido sale evaluando, con token.
    internas = [r for r in reglas if r["cita"] == "interna"]
    assert len(internas) == 5 and all(not r["impactos"] and r["texto_resumen"] is None for r in internas)


def test_reglas_filtro_por_jurisdiccion_y_dimension():
    c, _ = cliente()
    reglas = c.get("/reglas?jurisdiccion=CO&dimension=fiscal").json()
    assert reglas and all((r["jurisdiccion"], r["dimension"]) == ("CO", "fiscal") for r in reglas)


def test_reglas_filtro_normaliza_mayusculas():
    c, _ = cliente()
    assert (
        c.get("/reglas?jurisdiccion=mx&dimension=FISCAL").json()
        == c.get("/reglas?jurisdiccion=MX&dimension=fiscal").json()
    )


def test_reglas_filtro_sin_resultados_es_lista_vacia():
    c, _ = cliente()
    assert c.get("/reglas?jurisdiccion=ZZ").json() == []


def test_reglas_vigente_evaluada_a_la_fecha_pedida():
    """`fecha` hace reproducible el `vigente`: la regla de 2010 está viva en 2024 y cerrada en 2026."""
    c, _ = cliente()
    antes = {r["clave"]: r["vigente"] for r in c.get("/reglas?fecha=2024-06-01").json()}
    despues = {r["clave"]: r["vigente"] for r in c.get("/reglas?fecha=2026-06-01").json()}
    assert antes["MX-LFPDPPP-21-CONFIDENCIALIDAD"] is True and despues["MX-LFPDPPP-21-CONFIDENCIALIDAD"] is False


def test_catalogos_y_dimensiones_con_su_vocabulario():
    c, _ = cliente()
    assert {j["codigo"] for j in c.get("/jurisdicciones").json()} == {j["codigo"] for j in SEED["jurisdicciones"]}
    dims = {d["codigo"]: d["vocabulario"] for d in c.get("/dimensiones").json()}
    assert len(dims) == 7
    assert dims["soporte_sap"] == ["solucion_conocida", "escalar_al_experto"] and dims["estilo-guion"] == ["bloquea"]


def test_categorias_y_dominios():
    c, _ = cliente()
    assert len(c.get("/categorias").json()) == len(SEED["categorias"])
    dominios = c.get("/dominios").json()
    assert len(dominios) == 19 and "procedencia" not in dominios[0]
    assert {d["clave"] for d in dominios if d["cita"] == "interna"} == {"sap-soporte", "mx-guion-documental"}


def test_lectura_sin_db_es_503_tipado():
    c, _ = cliente(carga=cae)
    for ruta in ("/reglas", "/dimensiones", "/jurisdicciones", "/categorias", "/dominios", "/salud-conocimiento"):
        r = c.get(ruta)
        assert r.status_code == 503 and r.json()["tipo"] == "conocimiento_no_disponible", ruta


def test_fecha_invalida_es_422():
    c, _ = cliente()
    assert c.get("/reglas?fecha=no-es-fecha").status_code == 422
