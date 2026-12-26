"""grafo-gate — puerta PUBLICA del grafo regulatorio (puente Vercel→grafo).

Publica EXCLUSIVAMENTE `POST /evaluaciones` del grafo (mínimo privilegio) detrás
de un token Bearer. Fail-closed por diseño: sin `GRAFO_GATE_TOKEN` (≥32 chars)
el servicio NO arranca — un gate sin candado es config inválida, no un default.

Hacia el grafo se presenta con el token de UNA vertical (`GRAFO_TOKEN_GRAFO`): el grafo
no evalúa sin token y la evaluación queda en la bitácora de esa vertical. Cuál lleva la puerta
lo decide el C3; sin él el gate tampoco arranca. Este gate existe solo para el camino público
que entraría por el edge (Caddy), y aquí no está publicado. La comparación del token es de
tiempo constante, en bytes (hmac.compare_digest con `str` lanza ante un carácter no ASCII).
"""

from __future__ import annotations

import hmac
import os

import httpx
from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse

MAX_BODY = 64 * 1024  # espejo del request_body del edge: nadie legítimo manda más
TIMEOUT_S = 15.0
TOKEN_MIN = 32


def _exige(valor: str | None, variable: str, por_que: str) -> str:
    """El valor dado o el del entorno; si falta o es corto, el gate no arranca."""
    final = valor if valor is not None else os.environ.get(variable, "")
    if len(final) < TOKEN_MIN:
        raise RuntimeError(f"{variable} ausente o menor a {TOKEN_MIN} caracteres: {por_que}")
    return final


def crear_app(
    token: str | None = None,
    upstream: str | None = None,
    transport: httpx.AsyncBaseTransport | None = None,  # solo tests
    token_grafo: str | None = None,
) -> FastAPI:
    token_final = _exige(token, "GRAFO_GATE_TOKEN", "el gate NO arranca sin candado (fail-closed).")
    grafo_final = _exige(token_grafo, "GRAFO_TOKEN_GRAFO", "sin token de vertical el grafo no evalúa (fail-closed).")
    upstream_final = (upstream or os.environ.get("GRAFO_UPSTREAM", "http://grafo:3000")).rstrip("/")

    app = FastAPI(openapi_url=None, docs_url=None, redoc_url=None)
    cliente = httpx.AsyncClient(timeout=TIMEOUT_S, transport=transport)
    esperado = f"Bearer {token_final}".encode()

    def autorizado(req: Request) -> bool:
        return hmac.compare_digest(req.headers.get("authorization", "").encode(), esperado)

    @app.get("/health")
    async def health() -> dict[str, object]:
        # Salud del GATE, no del grafo: no se convierte en oráculo del upstream.
        return {"ok": True, "servicio": "grafo-gate"}

    @app.post("/evaluaciones")
    async def evaluaciones(req: Request) -> Response:
        if not autorizado(req):
            return JSONResponse({"error": "no autorizado"}, status_code=401)
        cuerpo = await req.body()
        if len(cuerpo) > MAX_BODY:
            return JSONResponse({"error": "cuerpo demasiado grande"}, status_code=413)
        try:
            r = await cliente.post(
                f"{upstream_final}/evaluaciones",
                content=cuerpo,
                headers={
                    "content-type": req.headers.get("content-type", "application/json"),
                    "authorization": f"Bearer {grafo_final}",
                },
            )
        except httpx.HTTPError as exc:  # timeout, conexión, etc.
            # Regla 2026-07-13: ningún camino degradado silencioso.
            print(f"[grafo-gate] upstream inalcanzable: {type(exc).__name__}: {exc}", flush=True)
            return JSONResponse({"error": "el grafo no respondió"}, status_code=502)
        return Response(
            content=r.content,
            status_code=r.status_code,
            media_type=r.headers.get("content-type", "application/json"),
        )

    return app
