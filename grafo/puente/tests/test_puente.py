"""El puente MCP → A2A del grafo, contra un A2A falso en loopback.

Lo que se fija: Hermes ve dos herramientas; una tarea completada entrega la evaluación íntegra; una fallida, un A2A
caído o un error JSON-RPC devuelven `isError` y NADA con forma de veredicto (el incidente del 2026-07-09).
"""

import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import mcp_grafo
import pytest

EVALUACION = {
    "identidad": "@tu-scope/conocimiento@0.4.0 sha256:cfce5b5c…",
    "veredicto_global": "permitido",
    "conceptos": [{"veredicto": "permitido", "motivo": "regla"}],
    "disclaimer": "no es asesoría",
}


def _tarea(estado, datos=None, razon=None):
    tarea = {"id": "t1", "status": {"state": estado}}
    if datos is not None:
        tarea["artifacts"] = [{"parts": [{"data": datos}]}]
    if razon:
        tarea["status"]["message"] = {"parts": [{"text": razon}]}
    return {"jsonrpc": "2.0", "id": "1", "result": {"task": tarea}}


@pytest.fixture
def a2a(monkeypatch):
    """Un A2A falso: responde lo que la prueba ponga en `respuesta` y guarda lo que recibe."""
    estado = {"respuesta": None, "recibido": []}

    class Falso(BaseHTTPRequestHandler):
        def do_GET(self):
            self._responde({"name": "grafo-a2a"})

        def do_POST(self):
            estado["recibido"].append(json.loads(self.rfile.read(int(self.headers["content-length"]))))
            self._responde(estado["respuesta"])

        def _responde(self, cuerpo):
            datos = json.dumps(cuerpo).encode()
            self.send_response(200)
            self.send_header("content-length", str(len(datos)))
            self.end_headers()
            self.wfile.write(datos)

        def log_message(self, *a):
            pass

    servidor = ThreadingHTTPServer(("127.0.0.1", 0), Falso)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    monkeypatch.setattr(mcp_grafo, "A2A_URL", f"http://127.0.0.1:{servidor.server_address[1]}")
    yield estado
    servidor.shutdown()


def _llama(nombre, argumentos=None):
    r = mcp_grafo.atiende(
        {"jsonrpc": "2.0", "id": 7, "method": "tools/call", "params": {"name": nombre, "arguments": argumentos or {}}}
    )
    return r["result"]["isError"], r["result"]["content"][0]["text"]


PREGUNTA = {
    "contexto": {"jurisdiccion": "MX", "dimension": "regulatorio", "regimen": "GENERAL"},
    "conceptos": [{"descripcion": "Uso de drones para delivery"}],
}


def test_hermes_ve_dos_herramientas():
    r = mcp_grafo.atiende({"jsonrpc": "2.0", "id": 1, "method": "tools/list"})
    assert [h["name"] for h in r["result"]["tools"]] == ["descubrir_grafo", "evaluar"]


def test_una_tarea_completada_entrega_la_evaluacion_integra(a2a):
    a2a["respuesta"] = _tarea("TASK_STATE_COMPLETED", EVALUACION)
    error, texto = _llama("evaluar", PREGUNTA)
    assert error is False and json.loads(texto)["evaluacion"] == EVALUACION
    [peticion] = a2a["recibido"]
    assert peticion["method"] == "SendMessage" and peticion["params"]["message"]["parts"] == [{"data": PREGUNTA}]


@pytest.mark.parametrize(
    "respuesta",
    [
        _tarea("TASK_STATE_FAILED", razon="el grafo no dio veredicto (503): bitacora_no_disponible"),
        _tarea("TASK_STATE_COMPLETED"),  # completada sin evaluación: tampoco se entrega
        {"jsonrpc": "2.0", "id": "1", "error": {"code": -32603, "message": "interno"}},
    ],
)
def test_sin_tarea_completada_no_sale_nada_con_forma_de_veredicto(a2a, respuesta):
    a2a["respuesta"] = respuesta
    error, texto = _llama("evaluar", PREGUNTA)
    assert error is True
    assert not {"veredicto", "conceptos", "checklist", "evaluacion"} & set(json.loads(texto))
    assert "permitido" not in texto.lower()


def test_con_el_a2a_caido_no_sale_nada_con_forma_de_veredicto(monkeypatch):
    monkeypatch.setattr(mcp_grafo, "A2A_URL", "http://127.0.0.1:9")
    error, texto = _llama("evaluar", PREGUNTA)
    assert error is True and json.loads(texto)["estado"] == "sin_respuesta"
    assert "veredicto" not in texto


def test_descubrir_lee_la_card(a2a):
    assert _llama("descubrir_grafo") == (False, json.dumps({"name": "grafo-a2a"}, indent=1))


def test_notificaciones_y_metodos_desconocidos():
    assert mcp_grafo.atiende({"jsonrpc": "2.0", "method": "notifications/initialized"}) is None
    assert mcp_grafo.atiende({"jsonrpc": "2.0", "id": 2, "method": "nada"})["error"]["code"] == -32601


def test_una_respuesta_a2a_que_no_es_un_objeto_es_un_error_tipado(a2a):
    a2a["respuesta"] = ["no", "es", "un", "objeto"]
    error, texto = _llama("evaluar", PREGUNTA)
    assert error is True and json.loads(texto)["estado"] == "sin_respuesta"


@pytest.mark.parametrize("largo", ["-1", "999999999", "abc"])
def test_un_cuerpo_sin_largo_valido_se_rechaza_sin_colgarse(largo):
    import http.client

    servidor = mcp_grafo.ThreadingHTTPServer(("127.0.0.1", 0), mcp_grafo.Manejador)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    con = http.client.HTTPConnection("127.0.0.1", servidor.server_address[1], timeout=5)
    con.putrequest("POST", "/mcp")
    con.putheader("content-length", largo)
    con.endheaders()
    assert con.getresponse().status == 413
    servidor.shutdown()
