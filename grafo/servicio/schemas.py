"""schemas.py: lo que el servicio publica, tal cual lo describe su OpenAPI (y de él se imprime el CLI).

Los nombres de campo de la API de Hermes que no cambiaron de significado se quedan: `contexto`, `conceptos`,
`descripcion`, `categoria`, `razon`, `fuente`, `banderas`, `checklist`, `banderas_rojas`, `fuentes`, `disclaimer`,
`id`, `source_versions`… Lo que cambia está declarado (la lista entera, en grafo/docs/decisiones.md):
- `estado`, un `dudoso` que también era el fallo, se sustituye por `veredicto` y `motivo` en cada concepto y por
  `veredicto_global`; se añaden `identidad`, `cita` y `corte`;
- en `GET /evaluaciones`, `created_at` pasa a `creada` y `salida` a `respuesta`;
- `/reglas` pierde `source_version`, y `/dimensiones` gana su vocabulario.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, JsonValue

from contrato import ContextoResultado, Fuente, Motivo

TipoFallo = Literal[
    "conocimiento_no_disponible",
    "pregunta_invalida",
    "bitacora_no_disponible",
    "no_autorizado",
    "no_encontrada",
    "otro_conocimiento",
]


class Api(BaseModel):
    model_config = ConfigDict(extra="forbid")


class FalloServicio(Api):
    """Lo que sale cuando no hay veredicto. No tiene forma de respuesta: ni `veredicto`, ni `conceptos`, ni fuente."""

    tipo: TipoFallo
    detalle: str


class ConceptoPublicado(Api):
    descripcion: str
    categoria: str | None
    clasificacion: Literal["keywords", "parser"] | None
    dominio: str | None
    motivo: Motivo = Field(description="`regla` es el único motivo con veredicto; los demás son el fallo tipado")
    veredicto: str | None = Field(description="Del vocabulario de la dimensión; null si no hay regla que lo dicte")
    razon: str
    fuente: Fuente | None = Field(
        description="Regla rectora; null sin regla, con clasificación dudosa o con cita interna"
    )
    fuentes: list[Fuente]
    banderas: list[str]
    checklist: list[str]
    cita: Literal["publica", "interna"] = Field(description="`interna`: la fuente no se expone, por política (RF-5)")


class Publicado(Api):
    """Lo que sale de evaluar, con la cita de cada dominio ya aplicada. Es lo que guarda la bitácora."""

    contexto: ContextoResultado
    veredicto_global: str | None = Field(description="El de todos los conceptos si coinciden; si no, null")
    conceptos: list[ConceptoPublicado]
    banderas_rojas: list[str]
    checklist: list[str]
    fuentes: list[Fuente] = Field(description="Fuentes citadas, sin repetir y sin las de dominios de cita interna")
    corte: str | None = Field(description="Fecha de corte más antigua de los dominios del ámbito")
    disclaimer: str


class EvaluacionPublicada(Publicado):
    id: str = Field(description="UUID de la evaluación en la bitácora de la vertical que preguntó")
    identidad: str = Field(
        description="El conocimiento con que se calculó: `<nombre>@<versión> sha256:<huella>` o `mixta`"
    )


class Reproduccion(Api):
    id: str
    identidad: str
    reproducida: bool = Field(description="La pregunta guardada, evaluada hoy con el mismo conocimiento, da lo mismo")


class EvaluacionListada(Api):
    id: str
    creada: datetime
    vertical: Literal["negocio", "clientes"]
    identidad: str
    hoy: str
    pregunta: dict[str, JsonValue]
    respuesta: dict[str, JsonValue] = Field(description="La respuesta publicada (sin fuentes internas)")


class Salud(Api):
    status: Literal["ok"]
    db: str = Field(description="'ok' o por qué no (la API responde igual)")
    reglas: int | None = Field(description="Reglas en la base; null si no responde")
    identidad: str | None = Field(description="La del conocimiento cargado; null si no se pudo cargar")


class Vencida(Api):
    clave: str
    vigente_hasta: str
    sin_reemplazo: list[str] = Field(description="Categorías sin regla viva hoy: el único hueco que alerta")


class Pendiente(Api):
    regla: str
    cita: str | None = Field(description="null si la regla es de un dominio de cita interna")
    categoria: str | None
    parametros: dict[str, JsonValue]


class Ambito(Api):
    jurisdiccion: str
    dimension: str
    reglas: int


class Corte(Api):
    dominio: str
    corte: str
    dias: int


class SaludConocimiento(Api):
    generado: str
    source_versions: list[str]
    reglas_total: int
    reglas_vencidas: list[Vencida]
    verificar_pendientes: list[Pendiente]
    ambitos: list[Ambito]
    cortes: list[Corte]
    alerta: bool = Field(description="true solo si una regla cerrada dejó categorías sin reemplazo")
    advertencia: str | None


class CatalogoItem(Api):
    codigo: str
    nombre: str


class DimensionItem(Api):
    codigo: str
    nombre: str
    vocabulario: list[str] = Field(description="Los únicos veredictos que una regla de esta dimensión puede dictar")


class CategoriaItem(Api):
    clave: str
    nombre: str
    descripcion: str | None


class DominioItem(Api):
    clave: str
    nombre: str
    jurisdiccion: str
    dimension: str
    cita: Literal["publica", "interna"]
    corte: str


class ImpactoRegla(Api):
    categoria: str | None
    regimen: str
    veredicto_base: str | None
    tope_monto: float | None = None
    tope_pct: float | None = None
    requisitos: list[str]
    banderas: list[str]
    parametros: dict[str, JsonValue]


class ReglaPublicada(Api):
    clave: str
    jurisdiccion: str
    dimension: str
    titulo: str
    texto_resumen: str | None = Field(description="null si la regla es de un dominio de cita interna")
    fuente_cita: str | None = Field(None, description="null si la regla es de un dominio de cita interna")
    fuente_url: str | None = Field(None, description="null si la regla es de un dominio de cita interna")
    vigente_desde: str
    vigente_hasta: str | None
    reemplaza: str | None = None
    vigente: bool = Field(description="Evaluada a la `fecha` pedida")
    cita: Literal["publica", "interna"]
    impactos: list[ImpactoRegla] = Field(description="Vacío si la regla es de un dominio de cita interna")
