"""executor.py: el puente A2A determinista al grafo. No es un modelo: valida, llama y entrega o falla.

Llama a `POST {GRAFO_URL}/evaluaciones` con el token de SU vertical (`GRAFO_TOKEN`) y entrega la evaluación ÍNTEGRA
como artifact: disclaimer, fuentes e identidad viajan intactos, y nada se resume. Una entrada inválida, el grafo
caído o un fallo tipado del grafo dejan la tarea en `failed` con su razón: nunca un veredicto inventado.

Opacidad: este módulo solo conoce `POST /evaluaciones`. Las demás rutas del grafo no se mencionan.

Elevado al contrato de la casa al importarlo, con cambios declarados:
- **el contexto es obligatorio.** El texto libre ya no recibe el MX/fiscal/PM_TITULO_II por defecto de Hermes: el
  régimen es obligatorio y un motor genérico no puede suponerlo. Va un DataPart con `contexto`, y el texto libre solo
  se acepta junto con él;
- **la regla de oro distingue la cita.** Un concepto con veredicto tiene fuente, salvo que su dominio sea de cita
  `interna`: «sin fuente por política» se entrega, «sin fuente por error» no;
- **los fallos del grafo** (`{"tipo", "detalle"}`) se propagan como `failed`.
"""

from __future__ import annotations

import os

import httpx
from a2a.helpers import get_data_parts, get_text_parts, new_data_part, new_task, new_text_part
from a2a.server.agent_execution import AgentExecutor, RequestContext
from a2a.server.events import EventQueue
from a2a.server.tasks import TaskUpdater
from a2a.types import Message, TaskState

DEFAULT_GRAFO_URL = "http://grafo:3000"
TIMEOUT_S = 15.0
Solicitud = dict[str, object]


class EntradaInvalida(ValueError):
    """La entrada del mensaje A2A no forma una solicitud de evaluación."""


def solicitud_desde_mensaje(message: Message | None) -> Solicitud:
    """Parts del mensaje → la pregunta del contrato, sin interpretar con IA.

    - Un DataPart `{"contexto": {...}, "conceptos"?: [...]}`.
    - Si no trae `conceptos`, cada línea de los TextParts es un concepto.
    """
    if message is None:
        raise EntradaInvalida("mensaje vacío")
    datas = get_data_parts(message.parts)
    if len(datas) != 1 or not isinstance(datas[0], dict) or not isinstance(datas[0].get("contexto"), dict):
        raise EntradaInvalida(
            'envía UN DataPart con {"contexto": {"jurisdiccion", "dimension", "regimen", "fecha"?}, '
            '"conceptos": [{"descripcion": ...}]}: el contexto es obligatorio, no se supone'
        )
    solicitud: Solicitud = dict(datas[0])
    if solicitud.get("conceptos"):
        return solicitud
    lineas = [x.strip() for texto in get_text_parts(message.parts) for x in texto.splitlines() if x.strip()]
    if not lineas:
        raise EntradaInvalida("sin conceptos: van en el DataPart o como texto, uno por línea")
    return {**solicitud, "conceptos": [{"descripcion": x} for x in lineas]}


def sin_fuente_por_error(evaluacion: Solicitud) -> list[str]:
    """Los conceptos que no se entregan, por tener una forma incoherente (ver `_incoherente`)."""
    conceptos = evaluacion.get("conceptos")
    if not isinstance(conceptos, list):
        return ["(sin conceptos)"]
    return [str(c.get("descripcion")) if isinstance(c, dict) else "?" for c in conceptos if _incoherente(c)]


def _incoherente(c: object) -> bool:
    """Incoherente: veredicto sin fuente ni cita interna, fuente en un concepto interno, o veredicto sin regla."""
    if not isinstance(c, dict):
        return True
    sin_fuente = c.get("veredicto") is not None and c.get("fuente") is None and c.get("cita") != "interna"
    interna_con_fuente = c.get("cita") == "interna" and c.get("fuente") is not None
    veredicto_sin_regla = c.get("veredicto") is not None and c.get("motivo") != "regla"
    return bool(sin_fuente or interna_con_fuente or veredicto_sin_regla)


class GrafoExecutor(AgentExecutor):
    """Puente A2A → grafo. `http_client` inyectable para pruebas (MockTransport o ASGITransport)."""

    def __init__(
        self, grafo_url: str | None = None, http_client: httpx.AsyncClient | None = None, token: str | None = None
    ) -> None:
        self._grafo_url = (grafo_url or os.environ.get("GRAFO_URL", DEFAULT_GRAFO_URL)).rstrip("/")
        self._http = http_client
        self._token = token if token is not None else os.environ.get("GRAFO_TOKEN", "")

    async def execute(self, context: RequestContext, event_queue: EventQueue) -> None:
        tarea, conversacion = context.task_id or "", context.context_id or ""
        # El protocolo exige encolar el Task ANTES de cualquier status update (gotcha del SDK v1).
        if context.current_task is None:
            historia = [context.message] if context.message else None
            await event_queue.enqueue_event(
                new_task(tarea, conversacion, TaskState.TASK_STATE_SUBMITTED, history=historia)
            )
        updater = TaskUpdater(event_queue, tarea, conversacion)
        await updater.start_work()
        razon, evaluacion = await self._evalua(context.message)
        if evaluacion is None:
            await updater.failed(updater.new_agent_message(parts=[new_text_part(razon)]))
            return
        await updater.add_artifact([new_data_part(evaluacion)], name="evaluacion")
        await updater.complete()

    async def _evalua(self, message: Message | None) -> tuple[str, Solicitud | None]:
        """(razón, None) si no hay nada que entregar; ("", evaluación) si la hay."""
        try:
            solicitud = solicitud_desde_mensaje(message)
        except EntradaInvalida as exc:
            return f"entrada inválida: {exc}", None
        try:
            respuesta = await self._post(solicitud)
        except httpx.HTTPError as exc:
            return f"grafo no disponible: {type(exc).__name__}", None
        if respuesta.status_code != 200:
            return f"el grafo no dio veredicto ({respuesta.status_code}): {self._detalle_error(respuesta)}", None
        try:
            evaluacion = respuesta.json()
        except ValueError:
            return "respuesta del grafo ilegible (no es JSON): no se entrega", None
        if not isinstance(evaluacion, dict) or not evaluacion.get("disclaimer") or not evaluacion.get("identidad"):
            return "respuesta del grafo sin disclaimer o sin identidad: no se entrega", None
        if "fuentes" not in evaluacion:
            return "respuesta del grafo sin fuentes: no se entrega", None
        sin = sin_fuente_por_error(evaluacion)
        if sin:
            return (
                f"respuesta del grafo incoherente (veredicto sin fuente o fuente interna): no se entrega ({sin})",
                None,
            )
        return "", evaluacion

    async def cancel(self, context: RequestContext, event_queue: EventQueue) -> None:
        await TaskUpdater(event_queue, context.task_id or "", context.context_id or "").cancel()

    async def _post(self, solicitud: Solicitud) -> httpx.Response:
        url = f"{self._grafo_url}/evaluaciones"
        cabeceras = {"Authorization": f"Bearer {self._token}"} if self._token else {}
        if self._http is not None:
            return await self._http.post(url, json=solicitud, headers=cabeceras, timeout=TIMEOUT_S)
        async with httpx.AsyncClient() as client:
            return await client.post(url, json=solicitud, headers=cabeceras, timeout=TIMEOUT_S)

    @staticmethod
    def _detalle_error(respuesta: httpx.Response) -> str:
        try:
            cuerpo = respuesta.json()
        except ValueError:
            return respuesta.text[:300]
        if isinstance(cuerpo, dict) and "tipo" in cuerpo:
            return f"{cuerpo['tipo']}: {cuerpo.get('detalle', '')}"[:300]
        return str(cuerpo)[:300]
