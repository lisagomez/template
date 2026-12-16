"""Tests del executor puente (Fase 2 del PRP-005), con el grafo MOCKEADO.

Sin red ni LLM: httpx.MockTransport simula al grafo; una cola espia captura
los eventos A2A. Invariante de regla de oro: el artifact SIEMPRE lleva la
EvaluacionResponse integra (disclaimer + fuentes) o la tarea falla.
"""

from __future__ import annotations

import asyncio
import json

import httpx
import pytest
from a2a.helpers import get_data_parts, new_data_message, new_text_message
from a2a.server.agent_execution import RequestContext
from a2a.server.context import ServerCallContext
from a2a.types import SendMessageRequest, TaskArtifactUpdateEvent, TaskState, TaskStatusUpdateEvent

from executor import EntradaInvalida, GrafoExecutor, solicitud_desde_mensaje

FUENTE = {
    "clave": "MX-LISR-27-V",
    "cita": "LISR Art. 27, fraccion V",
    "url": "https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf",
    "vigencia": {"desde": "2025-01-01", "hasta": None},
}
CONCEPTO = {
    "descripcion": "Honorarios de consultoria fiscal",
    "categoria": "SERVICIOS_PROFESIONALES",
    "clasificacion": "keywords",
    "dominio": "mx-deducibilidad",
    "motivo": "regla",
    "veredicto": "deducible",
    "razon": "Honorarios (LISR Art. 27, fraccion V)",
    "fuente": FUENTE,
    "fuentes": [FUENTE],
    "banderas": [],
    "checklist": ["CFDI vigente"],
    "cita": "publica",
}
RESPUESTA_GRAFO = {
    "id": "11111111-1111-1111-1111-111111111111",
    "identidad": "@tu-scope/conocimiento@0.4.0 sha256:cfce5b5c…",
    "contexto": {
        "jurisdiccion": "MX",
        "dimension": "fiscal",
        "regimen": "PM_TITULO_II",
        "fecha": "2026-06-15",
        "fecha_supuesta": False,
    },
    "veredicto_global": "deducible",
    "conceptos": [CONCEPTO],
    "banderas_rojas": [],
    "checklist": ["CFDI vigente"],
    "fuentes": [FUENTE],
    "corte": "2026-09-06",
    "disclaimer": "Veredicto informativo y automatizado: señala riesgos, no es asesoría.",
}
CONTEXTO = {"jurisdiccion": "MX", "dimension": "fiscal", "regimen": "PM_TITULO_II"}
TOKEN = "prueba-negocio-" + "n" * 32


class ColaEspia:
    """EventQueue minima (el SDK la define como protocolo con enqueue_event)."""

    def __init__(self) -> None:
        self.eventos: list = []

    async def enqueue_event(self, evento) -> None:
        self.eventos.append(evento)


def contexto_con(mensaje) -> RequestContext:
    return RequestContext(
        ServerCallContext(),
        request=SendMessageRequest(message=mensaje),
        task_id="tarea-1",
        context_id="ctx-1",
    )


def grafo_mock(handler) -> httpx.AsyncClient:
    return httpx.AsyncClient(transport=httpx.MockTransport(handler))


def estados(cola: ColaEspia) -> list[int]:
    return [e.status.state for e in cola.eventos if isinstance(e, TaskStatusUpdateEvent)]


def artifacts(cola: ColaEspia) -> list:
    return [e.artifact for e in cola.eventos if isinstance(e, TaskArtifactUpdateEvent)]


def ejecutar(executor: GrafoExecutor, mensaje) -> ColaEspia:
    cola = ColaEspia()
    asyncio.run(executor.execute(contexto_con(mensaje), cola))
    return cola


def _responde(cuerpo, estado=200, capturadas=None):
    def grafo(request: httpx.Request) -> httpx.Response:
        if capturadas is not None:
            capturadas.append((dict(request.headers), json.loads(request.content)))
        return httpx.Response(estado, json=cuerpo)

    return GrafoExecutor(grafo_url="http://grafo:3000", http_client=grafo_mock(grafo), token=TOKEN)


def _razon(cola):
    return [e for e in cola.eventos if isinstance(e, TaskStatusUpdateEvent)][-1].status.message.parts[0].text


def test_datapart_estructurado_entrega_evaluacion_integra_con_el_token_de_la_vertical():
    capturadas = []
    solicitud = {
        "contexto": CONTEXTO,
        "conceptos": [{"descripcion": "Honorarios de consultoria fiscal", "importe": 12000}],
    }
    cola = ejecutar(_responde(RESPUESTA_GRAFO, capturadas=capturadas), new_data_message(solicitud))
    [(cabeceras, cuerpo)] = capturadas
    assert cuerpo == solicitud  # el puente NO altera la solicitud
    assert cabeceras["authorization"] == f"Bearer {TOKEN}"
    assert estados(cola)[-1] == TaskState.TASK_STATE_COMPLETED
    [artifact] = artifacts(cola)
    [entregada] = get_data_parts(artifact.parts)
    # Regla de oro: la respuesta viaja ÍNTEGRA — disclaimer, fuentes e identidad intactos.
    assert entregada == RESPUESTA_GRAFO


def test_texto_libre_con_su_contexto_un_concepto_por_linea():
    capturadas = []
    mensaje = new_data_message({"contexto": CONTEXTO})
    mensaje.parts.append(new_text_message("Honorarios de consultoria fiscal\n\nCarga de gasolina magna\n").parts[0])
    cola = ejecutar(_responde(RESPUESTA_GRAFO, capturadas=capturadas), mensaje)
    assert capturadas[0][1] == {
        "contexto": CONTEXTO,
        "conceptos": [{"descripcion": "Honorarios de consultoria fiscal"}, {"descripcion": "Carga de gasolina magna"}],
    }
    assert estados(cola)[-1] == TaskState.TASK_STATE_COMPLETED


@pytest.mark.parametrize(
    "mensaje",
    [
        new_text_message("Honorarios sin contexto"),  # cambio declarado: ya no se supone MX/fiscal/PM_TITULO_II
        new_data_message({"sin_conceptos": True}),
        new_data_message({"contexto": CONTEXTO}),
    ],
)
def test_mensaje_invalido_falla_sin_llamar_al_grafo(mensaje):
    capturadas = []
    cola = ejecutar(_responde(RESPUESTA_GRAFO, capturadas=capturadas), mensaje)
    assert capturadas == []
    assert estados(cola)[-1] == TaskState.TASK_STATE_FAILED and artifacts(cola) == []


def test_grafo_caido_falla_con_razon_clara():
    def grafo(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("connection refused")

    cola = ejecutar(
        GrafoExecutor(http_client=grafo_mock(grafo)),
        new_data_message({"contexto": CONTEXTO, "conceptos": [{"descripcion": "x"}]}),
    )
    assert estados(cola)[-1] == TaskState.TASK_STATE_FAILED and "grafo no disponible" in _razon(cola)


def test_un_fallo_tipado_del_grafo_se_propaga_y_no_se_entrega_nada():
    fallo = {"tipo": "bitacora_no_disponible", "detalle": "la evaluación no se pudo registrar"}
    cola = ejecutar(
        _responde(fallo, estado=503), new_data_message({"contexto": CONTEXTO, "conceptos": [{"descripcion": "x"}]})
    )
    assert estados(cola)[-1] == TaskState.TASK_STATE_FAILED and artifacts(cola) == []
    assert "503" in _razon(cola) and "bitacora_no_disponible" in _razon(cola)


@pytest.mark.parametrize("quita", ["disclaimer", "identidad", "fuentes"])
def test_regla_de_oro_sin_disclaimer_identidad_o_fuentes_no_se_entrega(quita):
    mutilada = {k: v for k, v in RESPUESTA_GRAFO.items() if k != quita}
    cola = ejecutar(_responde(mutilada), new_data_message({"contexto": CONTEXTO, "conceptos": [{"descripcion": "x"}]}))
    assert estados(cola)[-1] == TaskState.TASK_STATE_FAILED and artifacts(cola) == []


def test_veredicto_sin_fuente_y_sin_cita_interna_no_se_entrega():
    """Sin fuente por error: un veredicto de un dominio público tiene que traer su fuente."""
    roto = {**RESPUESTA_GRAFO, "conceptos": [{**CONCEPTO, "fuente": None, "fuentes": []}]}
    cola = ejecutar(_responde(roto), new_data_message({"contexto": CONTEXTO, "conceptos": [{"descripcion": "x"}]}))
    assert estados(cola)[-1] == TaskState.TASK_STATE_FAILED and "sin fuente" in _razon(cola)


def test_veredicto_de_cita_interna_sin_fuente_si_se_entrega():
    """Sin fuente por política: `cita: interna` no se confunde con un fallo."""
    interno = {
        **RESPUESTA_GRAFO,
        "fuentes": [],
        "conceptos": [
            {**CONCEPTO, "fuente": None, "fuentes": [], "cita": "interna", "veredicto": "escalar_al_experto"}
        ],
    }
    cola = ejecutar(_responde(interno), new_data_message({"contexto": CONTEXTO, "conceptos": [{"descripcion": "x"}]}))
    assert estados(cola)[-1] == TaskState.TASK_STATE_COMPLETED
    [entregada] = get_data_parts(artifacts(cola)[0].parts)
    assert entregada["conceptos"][0]["cita"] == "interna" and entregada["conceptos"][0]["fuente"] is None


def test_solicitud_desde_mensaje_rechaza_multiples_dataparts():
    m = new_data_message({"contexto": CONTEXTO, "conceptos": [{"descripcion": "a"}]})
    m.parts.append(new_data_message({"contexto": CONTEXTO, "conceptos": [{"descripcion": "b"}]}).parts[0])
    with pytest.raises(EntradaInvalida):
        solicitud_desde_mensaje(m)
