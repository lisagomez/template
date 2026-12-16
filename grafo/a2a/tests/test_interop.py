"""Interoperabilidad end-to-end (Fase 3 del PRP-005).

Un cliente A2A del SDK oficial — simulando el agente de un tercero — descubre
al grafo-a2a por su Agent Card y completa una evaluacion REAL: el executor
puentea a la app del grafo con sus reglas reales (seed/reglas.json, patron de
los tests del propio grafo). Todo in-process via ASGITransport: sin red, sin
LLM (no hay ninguno instalado; el flujo entero es determinista).
"""

from __future__ import annotations

import asyncio
import importlib.util
import json
import sys
from pathlib import Path

import httpx
import pytest
from a2a.client import A2ACardResolver, ClientConfig, ClientFactory
from a2a.helpers import get_data_parts, new_data_message, new_text_message
from a2a.types import SendMessageRequest, TaskState

from app import build_app
from executor import GrafoExecutor

GRAFO_DIR = Path(__file__).resolve().parent.parent.parent / "servicio"


TOKEN = "prueba-negocio-" + "n" * 32


class BitacoraEnMemoria:
    """Solo para cruzar el protocolo: lo que la bitácora garantiza se prueba contra Postgres en el servicio."""

    def __init__(self) -> None:
        self.filas: list[dict[str, object]] = []

    def guarda(self, vertical, *, identidad, pregunta, hoy, respuesta) -> str:
        self.filas.append({"vertical": vertical, "respuesta": respuesta})
        return f"00000000-0000-0000-0000-{len(self.filas):012d}"


@pytest.fixture(scope="module")
def grafo_real():
    """La app REAL del servicio con el seed real y sin postgres. Se carga como `grafo_app` porque el puente también
    tiene un `app.py`."""
    if str(GRAFO_DIR) not in sys.path:
        sys.path.insert(0, str(GRAFO_DIR))
    spec = importlib.util.spec_from_file_location("grafo_app", GRAFO_DIR / "app.py")
    mod = importlib.util.module_from_spec(spec)
    sys.modules["grafo_app"] = mod
    spec.loader.exec_module(mod)
    import ajustes
    import db
    import nucleo

    seed = json.loads((GRAFO_DIR / "seed" / "reglas.json").read_text(encoding="utf-8"))
    cargado = db.Cargado(
        {k: v for k, v in seed.items() if k != "_meta"}, [seed["_meta"]["source_version"]] * len(seed["reglas"])
    )
    n = nucleo.Nucleo(carga=lambda: cargado, bitacora=BitacoraEnMemoria(), sonda=lambda: 104, hoy=lambda: "2026-12-16")
    a = ajustes.Ajustes("", {"negocio": "", "clientes": ""}, {"negocio": TOKEN, "clientes": "otro-" + "c" * 40})
    return mod.crea_app(n, ajustes=lambda: a)


def evaluar_como_tercero(grafo_real, mensaje):
    """Flujo completo de un agente de un tercero: card -> cliente -> message/send."""

    async def flujo():
        # El executor del servicio habla con el grafo real (in-process).
        puente = httpx.AsyncClient(transport=httpx.ASGITransport(app=grafo_real))
        servicio = build_app(executor=GrafoExecutor(http_client=puente, token=TOKEN))

        # El tercero solo tiene la URL base: descubre TODO por la card.
        http = httpx.AsyncClient(transport=httpx.ASGITransport(app=servicio), base_url="http://grafo-a2a:4000")
        card = await A2ACardResolver(http, "http://grafo-a2a:4000").get_agent_card()
        cliente = ClientFactory(ClientConfig(httpx_client=http, streaming=False)).create(card)

        respuestas = []
        async for r in cliente.send_message(SendMessageRequest(message=mensaje)):
            respuestas.append(r)
        await http.aclose()
        await puente.aclose()
        return card, respuestas

    return asyncio.run(flujo())


def tarea_final(respuestas):
    tareas = [r.task for r in respuestas if r.HasField("task")]
    assert tareas, f"el cliente no recibio tarea: {respuestas}"
    return tareas[-1]


def test_tercero_descubre_por_card_y_evalua_con_fuente_real(grafo_real):
    solicitud = {
        "contexto": {"jurisdiccion": "MX", "dimension": "fiscal", "regimen": "PM_TITULO_II", "fecha": "2026-06-15"},
        "conceptos": [{"descripcion": "Honorarios de consultoria fiscal", "importe": 12000}],
    }
    card, respuestas = evaluar_como_tercero(grafo_real, new_data_message(solicitud))

    assert card.skills[0].id == "evaluar-impacto-regulatorio"
    tarea = tarea_final(respuestas)
    assert tarea.status.state == TaskState.TASK_STATE_COMPLETED

    [artifact] = tarea.artifacts
    [evaluacion] = get_data_parts(artifact.parts)
    # Evaluación REAL con regla real del seed: LISR 27-V, deducible, con la identidad del pin.
    concepto = evaluacion["conceptos"][0]
    assert (concepto["motivo"], concepto["veredicto"], concepto["cita"]) == ("regla", "deducible", "publica")
    assert concepto["fuente"]["clave"] == "MX-LISR-27-V"
    assert evaluacion["identidad"].startswith("@tu-scope/conocimiento@0.4.0 sha256:cfce5b5c")
    # Regla de oro a través del protocolo: disclaimer y fuentes íntegros.
    assert evaluacion["disclaimer"]
    assert all(f["cita"] and f["url"] for f in evaluacion["fuentes"])


def test_tarea_de_un_dominio_interno_llega_con_veredicto_y_sin_fuente(grafo_real):
    solicitud = {
        "contexto": {"jurisdiccion": "MX", "dimension": "soporte_sap", "regimen": "S4HANA", "fecha": "2026-12-01"},
        "conceptos": [{"descripcion": "dump MESSAGE_TYPE_UNKNOWN"}],
    }
    tarea = tarea_final(evaluar_como_tercero(grafo_real, new_data_message(solicitud))[1])
    assert tarea.status.state == TaskState.TASK_STATE_COMPLETED
    [evaluacion] = get_data_parts(tarea.artifacts[0].parts)
    concepto = evaluacion["conceptos"][0]
    assert (concepto["veredicto"], concepto["cita"], concepto["fuente"]) == ("escalar_al_experto", "interna", None)
    assert "Experiencia documentada" not in json.dumps(evaluacion, ensure_ascii=False)


def test_sin_regla_llega_sin_veredicto(grafo_real):
    solicitud = {
        "contexto": {"jurisdiccion": "MX", "dimension": "fiscal", "regimen": "PM_TITULO_II"},
        "conceptos": [{"descripcion": "Ajuste interno misterioso XYZ"}],
    }
    tarea = tarea_final(evaluar_como_tercero(grafo_real, new_data_message(solicitud))[1])
    assert tarea.status.state == TaskState.TASK_STATE_COMPLETED
    concepto = get_data_parts(tarea.artifacts[0].parts)[0]["conceptos"][0]
    assert (concepto["motivo"], concepto["veredicto"]) == ("sin_regla", None)


def test_texto_libre_sin_contexto_es_failed(grafo_real):
    """Cambio declarado: el puente ya no supone MX/fiscal/PM_TITULO_II."""
    tarea = tarea_final(evaluar_como_tercero(grafo_real, new_text_message("Ajuste interno misterioso XYZ"))[1])
    assert tarea.status.state == TaskState.TASK_STATE_FAILED


def test_con_el_servicio_caido_la_tarea_es_failed():
    async def flujo():
        caido = httpx.AsyncClient(
            transport=httpx.MockTransport(lambda r: (_ for _ in ()).throw(httpx.ConnectError("caído")))
        )
        servicio = build_app(executor=GrafoExecutor(http_client=caido, token=TOKEN))
        http = httpx.AsyncClient(transport=httpx.ASGITransport(app=servicio), base_url="http://grafo-a2a:4000")
        card = await A2ACardResolver(http, "http://grafo-a2a:4000").get_agent_card()
        cliente = ClientFactory(ClientConfig(httpx_client=http, streaming=False)).create(card)
        solicitud = {
            "contexto": {"jurisdiccion": "MX", "dimension": "fiscal", "regimen": "PM_TITULO_II"},
            "conceptos": [{"descripcion": "Honorarios"}],
        }
        r = [x async for x in cliente.send_message(SendMessageRequest(message=new_data_message(solicitud)))]
        await http.aclose()
        return r

    tarea = tarea_final(asyncio.run(flujo()))
    assert tarea.status.state == TaskState.TASK_STATE_FAILED and not tarea.artifacts
