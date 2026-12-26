"""app.py: la API HTTP del grafo. Solo traduce: la lógica vive en nucleo.py, la cita en publica.py.

Lo que Hermes aprendió y se queda (PRP-002): importar `app` no abre conexiones, así que el OpenAPI se genera sin
base, y de él se imprime el CLI.

Las rutas de lectura del conocimiento no piden token. Publican las reglas públicas con su fuente, y de una regla
de un dominio interno solo que existe (sin fuente, sin texto, sin impactos). Las de evaluación sí piden token: dice la
vertical (negocio o clientes), la evaluación queda en SU bitácora, y solo por ahí sale el contenido de un dominio
interno, sin su fuente. Toda respuesta sin veredicto es un `FalloServicio` tipado, que no tiene forma de respuesta.

Sin `from __future__ import annotations`: FastAPI lee las anotaciones de las rutas en tiempo de ejecución.
"""

import os
from collections.abc import Callable
from datetime import date
from typing import Annotated

from fastapi import Depends, FastAPI, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

import db
from ajustes import Ajustes, Vertical
from bitacora import BitacoraPostgres
from contrato import Pregunta
from db import Fila
from nucleo import Fallo, Nucleo
from publica import publica_regla
from salud import salud_conocimiento
from schemas import (
    CatalogoItem,
    CategoriaItem,
    DimensionItem,
    DominioItem,
    EvaluacionListada,
    EvaluacionPublicada,
    FalloServicio,
    ReglaPublicada,
    Reproduccion,
    Salud,
    SaludConocimiento,
)

DESCRIPCION = (
    "El grafo regulatorio de la casa: evalúa conceptos contra reglas de fuente citada y responde con un veredicto "
    "del vocabulario de cada dimensión, o con el motivo de que no lo haya. Determinista, sin modelo. Señala riesgos; "
    "no asesora."
)
CON_FALLO: dict[int | str, dict[str, object]] = {c: {"model": FalloServicio} for c in (401, 404, 409, 422, 503)}


def nucleo_por_defecto(ajustes: Callable[[], Ajustes] = Ajustes.del_entorno) -> Nucleo:
    return Nucleo(
        carga=lambda: db.lee_conocimiento(ajustes().dsn_servicio),
        bitacora=BitacoraPostgres(ajustes),
        sonda=lambda: db.cuenta_reglas(ajustes().dsn_servicio),
    )


def crea_app(nucleo: Nucleo | None = None, ajustes: Callable[[], Ajustes] = Ajustes.del_entorno) -> FastAPI:
    # El host real: la red interna del compose por defecto; GRAFO_URL_SERVIDOR para quien lo alcance por otro sitio.
    servidor = {"url": os.environ.get("GRAFO_URL_SERVIDOR", "http://grafo:3000"), "description": "el grafo en su red"}
    app = FastAPI(title="grafo", version="3.0.0", description=DESCRIPCION, servers=[servidor])
    ajustes().valida_tokens()  # fail-closed: tokens cortos o iguales no dejan arrancar
    n = nucleo or nucleo_por_defecto(ajustes)

    @app.exception_handler(Fallo)
    async def _fallo(_: Request, f: Fallo) -> JSONResponse:
        return JSONResponse({"tipo": f.tipo, "detalle": f.detalle}, status_code=f.estado_http)

    @app.exception_handler(RequestValidationError)
    async def _invalida(_: Request, e: RequestValidationError) -> JSONResponse:
        detalle = "; ".join(f"{'.'.join(str(x) for x in err['loc'])}: {err['msg']}" for err in e.errors())
        return JSONResponse({"tipo": "pregunta_invalida", "detalle": detalle}, status_code=422)

    portador = HTTPBearer(auto_error=False, description="El token de una vertical (negocio o clientes)")

    def vertical(credencial: Annotated[HTTPAuthorizationCredentials | None, Depends(portador)]) -> Vertical:
        v = ajustes().vertical_de(f"Bearer {credencial.credentials}" if credencial else None)
        if v is None:
            raise Fallo("no_autorizado", "falta el token de una vertical (Authorization: Bearer …)", 401)
        return v

    _rutas_de_salud(app, n)
    _rutas_de_conocimiento(app, n)
    _rutas_de_evaluacion(app, n, vertical)
    return app


def _rutas_de_salud(app: FastAPI, n: Nucleo) -> None:
    @app.get("/health", response_model=Salud, tags=["salud"])
    def health() -> Salud:
        """Salud del servicio: responde aunque la base no, y dice qué conocimiento tiene cargado."""
        return n.salud_servicio()

    @app.get("/salud-conocimiento", response_model=SaludConocimiento, tags=["salud"], responses=CON_FALLO)
    def salud() -> SaludConocimiento:
        """Reglas cerradas (y si dejan hueco), cifras sin cotejar, ámbitos y el corte de cada dominio."""
        s = n.servido()
        return salud_conocimiento(s.conocimiento, s.source_versions, date.fromisoformat(n.hoy()))


def _rutas_de_conocimiento(app: FastAPI, n: Nucleo) -> None:
    @app.get("/reglas", response_model=list[ReglaPublicada], tags=["conocimiento"], responses=CON_FALLO)
    def reglas(
        response: Response,
        jurisdiccion: Annotated[str | None, Query(description="ISO-2, se normaliza a mayúsculas")] = None,
        dimension: Annotated[str | None, Query(description="Código de la dimensión, se normaliza a minúsculas")] = None,
        fecha: Annotated[date | None, Query(description="A qué fecha se evalúa `vigente`; por defecto, hoy")] = None,
    ) -> list[ReglaPublicada]:
        """Las reglas con sus impactos; las de un dominio de cita interna, sin su fuente."""
        response.headers["Cache-Control"] = "no-store"
        c = n.servido().conocimiento
        dia = fecha.isoformat() if fecha else n.hoy()
        elegidas = [
            r
            for r in c.reglas
            if (not jurisdiccion or r.jurisdiccion == jurisdiccion.upper())
            and (not dimension or r.dimension == dimension.lower())
        ]
        return [publica_regla(r, c, dia) for r in elegidas]

    @app.get("/jurisdicciones", response_model=list[CatalogoItem], tags=["conocimiento"], responses=CON_FALLO)
    def jurisdicciones() -> list[CatalogoItem]:
        return [CatalogoItem.model_validate(j.model_dump()) for j in n.servido().conocimiento.jurisdicciones]

    @app.get("/dimensiones", response_model=list[DimensionItem], tags=["conocimiento"], responses=CON_FALLO)
    def dimensiones() -> list[DimensionItem]:
        """Cada dimensión con su vocabulario: los únicos veredictos que puede dar."""
        dims = n.servido().conocimiento.dimensiones
        return [DimensionItem.model_validate(d.model_dump(include={"codigo", "nombre", "vocabulario"})) for d in dims]

    @app.get("/categorias", response_model=list[CategoriaItem], tags=["conocimiento"], responses=CON_FALLO)
    def categorias() -> list[CategoriaItem]:
        cats = n.servido().conocimiento.categorias
        return [CategoriaItem.model_validate(c.model_dump(include={"clave", "nombre", "descripcion"})) for c in cats]

    @app.get("/dominios", response_model=list[DominioItem], tags=["conocimiento"], responses=CON_FALLO)
    def dominios() -> list[DominioItem]:
        """Los dominios servidos, con su cita y su corte (la procedencia de uno interno no se publica)."""
        campos = {"clave", "nombre", "jurisdiccion", "dimension", "cita", "corte"}
        return [DominioItem.model_validate(d.model_dump(include=campos)) for d in n.servido().conocimiento.dominios]


def _rutas_de_evaluacion(
    app: FastAPI, n: Nucleo, vertical: Callable[[HTTPAuthorizationCredentials | None], Vertical]
) -> None:
    QuienPregunta = Annotated[Vertical, Depends(vertical)]

    @app.post("/evaluaciones", response_model=EvaluacionPublicada, tags=["evaluaciones"], responses=CON_FALLO)
    def evalua(pregunta: Pregunta, quien: QuienPregunta) -> EvaluacionPublicada:
        """Evalúa los conceptos: veredicto con su fuente, o el motivo de que no lo haya. Queda en la bitácora."""
        return n.evalua(quien, pregunta.model_dump(mode="json", exclude_none=True))

    @app.get("/evaluaciones", response_model=list[EvaluacionListada], tags=["evaluaciones"], responses=CON_FALLO)
    def lista(
        quien: QuienPregunta,
        limit: Annotated[int, Query(ge=1, le=100, description="Cuántas, la más reciente primero")] = 20,
    ) -> list[Fila]:
        """Las evaluaciones de la bitácora de quien pregunta (la otra vertical no se ve)."""
        return n.lista(quien, limit)

    @app.get("/evaluaciones/{ident}", response_model=EvaluacionListada, tags=["evaluaciones"], responses=CON_FALLO)
    def lee(ident: str, quien: QuienPregunta) -> Fila:
        return n.lee(quien, ident)

    @app.post(
        "/evaluaciones/{ident}/reproduccion", response_model=Reproduccion, tags=["evaluaciones"], responses=CON_FALLO
    )
    def reproduce(ident: str, quien: QuienPregunta) -> Reproduccion:
        """Vuelve a evaluar la pregunta guardada, con su fecha de consulta, sobre el mismo conocimiento."""
        return n.reproduce(quien, ident)


app = crea_app()
