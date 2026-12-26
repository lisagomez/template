"""La evidencia en vivo del perfil `grafo`, tomada desde DENTRO de la red del compose (sin puertos publicados).

Solo librería estándar. Corre en cualquier contenedor del perfil:
`docker compose exec -T <servicio> python - <modo>`.
Los tokens se leen del entorno del contenedor y no se imprimen.

Modos:
  servicio   contra grafo (127.0.0.1:3000): salud, OpenAPI, las 7 dimensiones, sin regla, identidad y bitácora
  a2a        contra grafo-a2a (A2A_URL): Agent Card, una tarea pública y una interna
  mcp        contra el puente (127.0.0.1:8091): tools/list y tools/call evaluar
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
import uuid

Json = dict[str, object]
PREGUNTAS = {
    "fiscal": ("PM_TITULO_II", "2026-06-15", "Honorarios de consultoria fiscal"),
    "contable": ("GENERAL", "2026-06-15", "laptop para el contador"),
    "contractual": ("GENERAL", "2026-06-15", "clausula de confidencialidad"),
    "datos-personales": ("GENERAL", "2026-06-15", "correo personal de titular"),
    "regulatorio": ("GENERAL", "2026-06-15", "Uso de drones para delivery en Mexico"),
    "soporte_sap": ("S4HANA", "2026-12-01", "dump MESSAGE_TYPE_UNKNOWN"),
    "estilo-guion": ("GENERAL", "2026-12-01", "el mejor del mundo"),
}


def pide(url: str, cuerpo: object | None = None, token: str = "") -> tuple[int, object]:
    cabeceras = {"content-type": "application/json", "A2A-Version": "1.0"}
    if token:
        cabeceras["Authorization"] = f"Bearer {token}"
    datos = None if cuerpo is None else json.dumps(cuerpo).encode()
    req = urllib.request.Request(url, data=datos, headers=cabeceras, method="GET" if datos is None else "POST")  # noqa: S310
    try:
        with urllib.request.urlopen(req, timeout=20) as r:  # noqa: S310
            return r.status, json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"null")


def pregunta(dimension: str, texto: str | None = None) -> Json:
    regimen, fecha, ejemplo = PREGUNTAS[dimension]
    return {
        "contexto": {"jurisdiccion": "MX", "dimension": dimension, "regimen": regimen, "fecha": fecha},
        "conceptos": [{"descripcion": texto or ejemplo}],
    }


def resumen_concepto(c: Json) -> Json:
    fuente = c.get("fuente")
    clave = fuente.get("clave") if isinstance(fuente, dict) else None
    return {k: c.get(k) for k in ("descripcion", "motivo", "veredicto", "cita", "dominio")} | {"fuente": clave}


def servicio() -> None:
    base, token = "http://127.0.0.1:3000", os.environ["GRAFO_TOKEN_NEGOCIO"]
    print("GET /health →", pide(f"{base}/health"))
    estado, spec = pide(f"{base}/openapi.json")
    rutas = sorted(spec["paths"]) if isinstance(spec, dict) else spec
    titulo = spec.get("info", {}).get("title") if isinstance(spec, dict) else "?"
    print(f"GET /openapi.json → {estado}, título {titulo}, rutas: {rutas}")
    ids = []
    for dim in PREGUNTAS:
        estado, r = pide(f"{base}/evaluaciones", pregunta(dim), token)
        assert isinstance(r, dict)
        ids.append(r.get("id"))
        print(f"POST /evaluaciones [{dim}] → {estado} identidad={r.get('identidad')!r}")
        print("   ", json.dumps(resumen_concepto(r["conceptos"][0]), ensure_ascii=False))
    estado, r = pide(f"{base}/evaluaciones", pregunta("fiscal", "compra de flores para la oficina"), token)
    print(f"POST sin regla → {estado}", json.dumps(resumen_concepto(r["conceptos"][0]), ensure_ascii=False))  # type: ignore[index]
    estado, r = pide(f"{base}/evaluaciones", pregunta("fiscal"))
    print(f"POST sin token → {estado} {r}")
    estado, s = pide(f"{base}/salud-conocimiento")
    if isinstance(s, dict):
        print(
            f"GET /salud-conocimiento → {estado} reglas={s['reglas_total']} vencidas={len(s['reglas_vencidas'])} "
            f"alerta={s['alerta']} cortes={len(s['cortes'])} (el más viejo: {s['cortes'][0]}) "
            f"source_versions={s['source_versions']}"
        )
    print("POST reproduccion →", pide(f"{base}/evaluaciones/{ids[0]}/reproduccion", {}, token))
    estado, lista = pide(f"{base}/evaluaciones?limit=100", token=os.environ["GRAFO_TOKEN_CLIENTES"])
    filas = len(lista) if isinstance(lista, list) else lista
    print(f"GET /evaluaciones como clientes → {estado}, {filas} filas (todas las de arriba son de negocio)")


def tarea_a2a(base: str, datos: Json) -> Json:
    mensaje = {"messageId": str(uuid.uuid4()), "role": "ROLE_USER", "parts": [{"data": datos}]}
    _, r = pide(f"{base}/", {"jsonrpc": "2.0", "id": "1", "method": "SendMessage", "params": {"message": mensaje}})
    tarea = r.get("result", {}).get("task", {}) if isinstance(r, dict) else {}
    evaluacion = [p["data"] for a in tarea.get("artifacts", []) for p in a.get("parts", []) if "data" in p]
    razon = [p.get("text") for p in tarea.get("status", {}).get("message", {}).get("parts", [])]
    salida: Json = {"estado": tarea.get("status", {}).get("state"), "razon": razon or None}
    if evaluacion:
        salida |= {
            "identidad": evaluacion[0].get("identidad"),
            "concepto": resumen_concepto(evaluacion[0]["conceptos"][0]),
        }
    return salida


def a2a() -> None:
    base = os.environ.get("A2A_URL", "http://grafo-a2a-negocio:4000").rstrip("/")
    estado, card = pide(f"{base}/.well-known/agent-card.json")
    if isinstance(card, dict):
        print(f"Agent Card → {estado} {card.get('name')} v{card.get('version')}, skill {card['skills'][0]['id']}")
    print("tarea pública (fiscal) →", json.dumps(tarea_a2a(base, pregunta("fiscal")), ensure_ascii=False))
    print("tarea interna (soporte_sap) →", json.dumps(tarea_a2a(base, pregunta("soporte_sap")), ensure_ascii=False))


def mcp() -> None:
    base = "http://127.0.0.1:8091/mcp"
    _, r = pide(base, {"jsonrpc": "2.0", "id": 1, "method": "tools/list"})
    print("tools/list →", [h["name"] for h in r["result"]["tools"]])  # type: ignore[index]
    for dim in ("regulatorio", "soporte_sap"):
        _, r = pide(
            base,
            {
                "jsonrpc": "2.0",
                "id": 2,
                "method": "tools/call",
                "params": {"name": "evaluar", "arguments": pregunta(dim)},
            },
        )
        resultado = r["result"]  # type: ignore[index]
        print(f"tools/call evaluar [{dim}] → isError={resultado['isError']}: {resultado['content'][0]['text'][:400]}")


if __name__ == "__main__":
    {"servicio": servicio, "a2a": a2a, "mcp": mcp}[sys.argv[1]]()
