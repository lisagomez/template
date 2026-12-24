"""Puente MCP → A2A para las verticales de Hermes: el patrón del extractor (`puente-hermes`), para el grafo.

POR QUÉ EXISTE. Hermes no habla A2A: consume servidores MCP (`mcp_servers` en su `config.yaml`). Este proceso le
ofrece dos herramientas por MCP sobre HTTP y las traduce a JSON-RPC A2A contra el `grafo-a2a` de SU vertical. Hermes
ve `mcp__grafo__descubrir_grafo` y `mcp__grafo__evaluar`; nunca ve el grafo ni tiene llave alguna.

EL INCIDENTE DEL 2026-07-09. Un bot de Hermes dijo «el grafo no está disponible» y, en el mismo mensaje, dio un
«Veredicto: PERMITIDO» con checklist. Aquí, si la tarea A2A no termina bien, la herramienta devuelve `isError: true`
con el estado y la razón, y NADA con forma de veredicto: ni `veredicto`, ni `conceptos`, ni checklist. Lo que el
modelo de la vertical haga con eso ya no lo controla este código, y queda «no medido» sin una conversación real.

Protocolo: MCP por HTTP (JSON-RPC 2.0 en `POST /mcp`: `initialize`, `tools/list`, `tools/call`, `ping`). Sin
dependencias: la librería estándar.
"""

from __future__ import annotations

import http.client
import json
import os
import urllib.error
import urllib.request
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

A2A_URL = os.environ.get("A2A_URL", "http://grafo-a2a:4000").rstrip("/")
A2A_VERSION = "1.0"
CARD_PATH = "/.well-known/agent-card.json"
TIEMPO_S = 20.0
MAX_CUERPO = 64 * 1024  # una pregunta legítima no pesa más
ERRORES_DE_RED = (urllib.error.URLError, http.client.HTTPException, OSError, TimeoutError, ValueError)
Json = dict[str, object]

HERRAMIENTAS: list[Json] = [
    {
        "name": "descubrir_grafo",
        "description": "Lee la Agent Card del grafo regulatorio: qué evalúa, qué dimensiones y con qué límites.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "evaluar",
        "description": (
            "Evalúa conceptos contra reglas de fuente citada. Devuelve, por concepto, un veredicto del vocabulario de "
            "su dimensión con su motivo y su fuente, o el motivo de que NO haya veredicto (sin regla, conflicto, "
            "tope). Si la herramienta falla, NO hay veredicto: no lo inventes ni lo completes. Un concepto con "
            "`cita: interna` no trae fuente a propósito. El contexto es obligatorio."
        ),
        "inputSchema": {
            "type": "object",
            "required": ["contexto", "conceptos"],
            "additionalProperties": False,
            "properties": {
                "contexto": {
                    "type": "object",
                    "required": ["jurisdiccion", "dimension", "regimen"],
                    "properties": {
                        "jurisdiccion": {"type": "string", "description": "ISO-2: MX, CO"},
                        "dimension": {
                            "type": "string",
                            "description": "fiscal, contable, contractual, regulatorio, "
                            "datos-personales, soporte_sap o estilo-guion",
                        },
                        "regimen": {"type": "string", "description": "PM_TITULO_II, GENERAL, ECC, S4HANA…"},
                        "fecha": {"type": "string", "description": "Fecha del hecho, YYYY-MM-DD"},
                    },
                },
                "conceptos": {
                    "type": "array",
                    "minItems": 1,
                    "items": {
                        "type": "object",
                        "required": ["descripcion"],
                        "properties": {"descripcion": {"type": "string"}, "importe": {"type": "number", "minimum": 0}},
                    },
                },
            },
        },
    },
]


def _peticion(ruta: str, cuerpo: Json | None = None) -> Json:
    cabeceras = {"content-type": "application/json", "accept": "application/json", "A2A-Version": A2A_VERSION}
    datos = None if cuerpo is None else json.dumps(cuerpo).encode("utf-8")
    # A2A_URL es la del compose (http interno), no entrada de quien pregunta.
    metodo = "GET" if datos is None else "POST"
    req = urllib.request.Request(f"{A2A_URL}{ruta}", data=datos, headers=cabeceras, method=metodo)  # noqa: S310
    with urllib.request.urlopen(req, timeout=TIEMPO_S) as r:  # noqa: S310
        respuesta = json.loads(r.read().decode("utf-8"))
    if not isinstance(respuesta, dict):
        raise ValueError("la respuesta A2A no es un objeto JSON")
    return respuesta


def descubrir() -> Json:
    return _peticion(CARD_PATH)


def _tarea(resultado: object) -> Json:
    if not isinstance(resultado, dict):
        return {}
    tarea = resultado.get("task", resultado)
    return tarea if isinstance(tarea, dict) else {}


def _datos(tarea: Json) -> list[object]:
    artefactos = tarea.get("artifacts")
    partes = (
        [p for a in artefactos if isinstance(a, dict) for p in a.get("parts", [])]
        if isinstance(artefactos, list)
        else []
    )
    return [p["data"] for p in partes if isinstance(p, dict) and "data" in p]


def _razon(tarea: Json) -> str:
    estado = tarea.get("status")
    mensaje = estado.get("message") if isinstance(estado, dict) else None
    partes = mensaje.get("parts") if isinstance(mensaje, dict) else None
    textos = [p["text"] for p in partes if isinstance(p, dict) and "text" in p] if isinstance(partes, list) else []
    return " ".join(str(t) for t in textos) or "el grafo no dio veredicto"


def evaluar(argumentos: Json) -> tuple[Json, bool]:
    """(contenido, es_error). Solo una tarea COMPLETADA con UNA evaluación entrega algo con forma de veredicto."""
    mensaje = {"messageId": str(uuid.uuid4()), "role": "ROLE_USER", "parts": [{"data": argumentos}]}
    peticion: Json = {
        "jsonrpc": "2.0",
        "id": str(uuid.uuid4()),
        "method": "SendMessage",
        "params": {"message": mensaje},
    }
    try:
        cuerpo = _peticion("/", peticion)
    except ERRORES_DE_RED as error:
        return {"estado": "sin_respuesta", "razon": f"el grafo no está disponible ({type(error).__name__})"}, True
    if "error" in cuerpo:
        return {"estado": "error", "razon": f"A2A: {cuerpo['error']}"}, True
    tarea = _tarea(cuerpo.get("result"))
    estado = str(_estado(tarea))
    datos = _datos(tarea)
    if estado != "TASK_STATE_COMPLETED" or len(datos) != 1 or not isinstance(datos[0], dict):
        return {"estado": estado, "razon": _razon(tarea)}, True
    return {"estado": estado, "evaluacion": datos[0]}, False


def _estado(tarea: Json) -> object:
    estado = tarea.get("status")
    return estado.get("state", "desconocido") if isinstance(estado, dict) else "desconocido"


def atiende(peticion: Json) -> Json | None:
    ident, metodo, params = peticion.get("id"), peticion.get("method"), peticion.get("params")
    params = params if isinstance(params, dict) else {}
    if metodo == "initialize":
        info = {"name": "puente-grafo-a2a", "version": "1.0.0"}
        return _ok(
            ident,
            {
                "protocolVersion": params.get("protocolVersion", "2025-06-18"),
                "capabilities": {"tools": {}},
                "serverInfo": info,
            },
        )
    if metodo == "ping":
        return _ok(ident, {})
    if metodo == "tools/list":
        return _ok(ident, {"tools": HERRAMIENTAS})
    if metodo == "tools/call":
        return _ok(ident, _llama(params))
    if isinstance(metodo, str) and metodo.startswith("notifications/"):
        return None
    return {"jsonrpc": "2.0", "id": ident, "error": {"code": -32601, "message": f"método no soportado: {metodo}"}}


def _llama(params: Json) -> Json:
    nombre, argumentos = params.get("name"), params.get("arguments")
    try:
        if nombre == "descubrir_grafo":
            contenido, error = descubrir(), False
        elif nombre == "evaluar" and isinstance(argumentos, dict):
            contenido, error = evaluar(argumentos)
        else:
            contenido, error = {"razon": f"herramienta o argumentos desconocidos: {nombre}"}, True
    except ERRORES_DE_RED as e:
        contenido, error = (
            {"estado": "sin_respuesta", "razon": f"el grafo no está disponible ({type(e).__name__})"},
            True,
        )
    texto = json.dumps(contenido, ensure_ascii=False, indent=1)
    return {"content": [{"type": "text", "text": texto}], "isError": error}


def _ok(ident: object, resultado: Json) -> Json:
    return {"jsonrpc": "2.0", "id": ident, "result": resultado}


class Manejador(BaseHTTPRequestHandler):
    def _json(self, codigo: int, cuerpo: object | None = None) -> None:
        datos = b"" if cuerpo is None else json.dumps(cuerpo, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(datos)))
        self.end_headers()
        self.wfile.write(datos)

    def do_GET(self) -> None:
        self._json(200, {"status": "ok"}) if self.path == "/health" else self._json(405, {"error": "usa POST /mcp"})

    def do_POST(self) -> None:
        if self.path != "/mcp":
            return self._json(404, {"error": "ruta desconocida"})
        try:
            largo = int(self.headers.get("content-length", "0"))
        except ValueError:
            largo = -1
        if not 0 <= largo <= MAX_CUERPO:
            return self._json(
                413, {"jsonrpc": "2.0", "id": None, "error": {"code": -32600, "message": "cuerpo inválido"}}
            )
        try:
            peticion = json.loads(self.rfile.read(largo))
        except ValueError:
            return self._json(
                400, {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "JSON inválido"}}
            )
        lote = peticion if isinstance(peticion, list) else [peticion]
        respuestas = [r for r in (atiende(p) for p in lote if isinstance(p, dict)) if r is not None]
        if not respuestas:
            return self._json(202)
        return self._json(200, respuestas if isinstance(peticion, list) else respuestas[0])

    def log_message(self, formato: str, *args: object) -> None:
        """Sin registro de peticiones: las preguntas pueden traer datos de terceros."""


def main() -> None:
    puerto = int(os.environ.get("PUENTE_PUERTO", "8091"))
    escucha = os.environ.get("PUENTE_ESCUCHA", "0.0.0.0")  # noqa: S104 (dentro de la red interna del compose)
    print(f"puente-grafo: MCP en {escucha}:{puerto}/mcp -> A2A en {A2A_URL}", flush=True)
    ThreadingHTTPServer((escucha, puerto), Manejador).serve_forever()


if __name__ == "__main__":
    main()
