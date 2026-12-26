"""Los hallazgos del revisor fresco (fase 9 del goal), cada uno con la prueba que lo cierra.

Los números son los de su informe (docs/goals/grafo-servicio-reporte.md, «Revisor fresco»).
"""

import json
from pathlib import Path

import pytest
from servicio_de_prueba import TOKENS, ajustes, cabecera, carga_del_seed, cliente

import db
import evaluador
from ajustes import Ajustes
from app import crea_app
from contrato import Conocimiento, Pregunta
from nucleo import ESPERA_TRAS_FALLO_S, Fallo, Nucleo
from publica import publica_resultado

CTX = {"jurisdiccion": "MX", "dimension": "fiscal", "regimen": "PM_TITULO_II", "fecha": "2026-06-15"}
SINTETICO = json.loads((Path(__file__).resolve().parents[2] / "paridad" / "sintetico.json").read_text(encoding="utf-8"))


def _post(c, cuerpo, vertical="negocio"):
    return c.post("/evaluaciones", json=cuerpo, headers=cabecera(vertical))


# 3. Una regla general de un ámbito que mezcla dominios públicos e internos no expone su fuente en un concepto público.
def test_3_una_fuente_interna_no_sale_en_un_concepto_publico():
    c = Conocimiento.model_validate({k: v for k, v in SINTETICO.items() if k != "_meta"})
    pregunta = Pregunta.model_validate(
        {
            "contexto": {"jurisdiccion": "MX", "dimension": "prueba", "regimen": "R1", "fecha": "2026-06-01"},
            "conceptos": [{"descripcion": "gasto de viaje"}],
        }
    )
    resultado = evaluador.evaluar(c, pregunta)
    assert "GENERAL-1" in {f.clave for f in resultado.conceptos[0].fuentes}  # el motor la trae, como el motor TS
    publicado = publica_resultado(resultado, c).model_dump_json()
    concepto = json.loads(publicado)["conceptos"][0]
    assert concepto["cita"] == "publica" and concepto["fuente"]["clave"] == "R_A_B"
    assert "GENERAL-1" not in publicado and "Norma general art. 1" not in publicado


# 4. Un token con un carácter no ASCII es un 401, no un 500.
def test_4_un_token_no_ascii_es_401():
    c, _ = cliente()
    cuerpo = {"contexto": CTX, "conceptos": [{"descripcion": "Honorarios"}]}
    r = c.post("/evaluaciones", json=cuerpo, headers={"Authorization": ("Bearer é" + "x" * 40).encode()})
    assert r.status_code == 401


# 5. Ni infinitos ni importes enormes rompen el motor: el uno no entra, el otro se formatea como en Node.
def test_5_importe_infinito_es_pregunta_invalida():
    c, _ = cliente()
    crudo = json.dumps({"contexto": CTX, "conceptos": [{"descripcion": "Honorarios", "importe": 1}]}).replace(
        ": 1}", ": Infinity}"
    )
    cabeceras = {**cabecera("negocio"), "content-type": "application/json"}
    r = c.post("/evaluaciones", content=crudo, headers=cabeceras)  # el json de Python acepta Infinity; Zod, no
    assert r.status_code == 422 and r.json()["tipo"] == "pregunta_invalida"


def test_5_importe_enorme_se_formatea_como_node():
    assert evaluador._importe(1e27) == "1,000,000,000,000,000,000,000,000,000.00"


# 6. `null` explícito en un opcional se rechaza, como en Zod: ausente no es lo mismo que null.
@pytest.mark.parametrize(
    "cuerpo",
    [
        {"contexto": {**CTX, "fecha": None}, "conceptos": [{"descripcion": "Honorarios"}]},
        {"contexto": CTX, "conceptos": [{"descripcion": "Honorarios", "importe": None}]},
        {"contexto": CTX, "conceptos": [{"descripcion": "Honorarios", "categoria": None}]},
    ],
)
def test_6_null_explicito_es_pregunta_invalida(cuerpo):
    c, _ = cliente()
    r = _post(c, cuerpo)
    assert r.status_code == 422 and "null" in r.json()["detalle"]


# 7 y 8. La carga caduca y se rehace (la identidad nueva llega sin reiniciar); un fallo se recuerda unos segundos.
def test_7_8_el_conocimiento_caduca_y_un_fallo_se_recuerda(monkeypatch):
    monkeypatch.setenv("GRAFO_RECARGA_S", "60")
    reloj, cargas = [0.0], []

    def carga():
        cargas.append(reloj[0])
        if len(cargas) == 2:
            raise ConnectionError("caída a propósito")
        return carga_del_seed()

    n = Nucleo(carga=carga, bitacora=None, sonda=lambda: 0, reloj=lambda: reloj[0])  # type: ignore[arg-type]
    n.servido()
    n.servido()
    assert len(cargas) == 1  # dentro del plazo, no recarga
    reloj[0] = 61.0
    with pytest.raises(Fallo):
        n.servido()  # caducó: recarga, y la base no responde
    reloj[0] = 61.0 + ESPERA_TRAS_FALLO_S / 2
    with pytest.raises(Fallo):
        n.servido()
    assert len(cargas) == 2  # el fallo se recuerda: no se paga otra conexión
    reloj[0] = 61.0 + ESPERA_TRAS_FALLO_S + 1
    assert n.servido().identidad.startswith("@tu-scope/conocimiento@0.4.0")
    assert len(cargas) == 3


# 9. Tokens iguales o cortos no dejan arrancar: se mezclarían las bitácoras sin que nadie lo note.
@pytest.mark.parametrize(
    "tokens",
    [
        {"negocio": "x" * 40, "clientes": "x" * 40},
        {"negocio": "corto", "clientes": "y" * 40},
    ],
)
def test_9_tokens_iguales_o_cortos_no_arrancan(tokens):
    with pytest.raises(RuntimeError, match="no arranca"):
        crea_app(ajustes=lambda: Ajustes("", {"negocio": "", "clientes": ""}, tokens))


def test_9_tokens_validos_arrancan():
    assert crea_app(ajustes=lambda: ajustes()) is not None and len(set(TOKENS.values())) == 2


# 10. Topes por pregunta: la bitácora es de solo añadir y nada la vacía.
def test_10_demasiados_conceptos_o_una_descripcion_enorme_es_pregunta_invalida():
    c, memoria = cliente()
    muchos = {"contexto": CTX, "conceptos": [{"descripcion": "Honorarios"}] * 101}
    largo = {"contexto": CTX, "conceptos": [{"descripcion": "x" * 2001}]}
    assert _post(c, muchos).status_code == 422 and _post(c, largo).status_code == 422
    assert memoria.filas == []


# 18. Un DSN vacío no se convierte en «los valores por defecto de libpq».
def test_18_un_dsn_vacio_se_rechaza():
    with pytest.raises(RuntimeError, match="DSN vacío"):
        db.lee_conocimiento("")
