"""Contrato del conocimiento y de la evaluación: el espejo en Python de `tools/grafo-conocimiento/src/contrato.ts`.

Mismos campos, mismas reglas y mismo orden de campos que el contrato Zod. La paridad compara los dos motores
campo a campo, así que lo que aquí cambie de forma tiene que cambiar allí también, o declararse.

Lo que el contrato añade a Hermes (spec 004, PRP-005):
- **vocabulario por dimensión** (RF-1): cada dimensión declara sus veredictos y una regla no dicta uno ajeno;
- **cita por dominio** (RF-5): `publica` cita la fuente, `interna` no la expone;
- **fallo tipado** (RF-6): sin regla, en conflicto o sobre el tope no hay veredicto, hay un `motivo`.
"""

from __future__ import annotations

import re
from datetime import date
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints, model_validator

_FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _es_fecha(valor: str) -> str:
    if not _FECHA.match(valor):
        raise ValueError("fecha ISO YYYY-MM-DD")
    date.fromisoformat(valor)
    return valor


def _es_keyword(valor: str) -> str:
    if valor != valor.lower().strip():
        raise ValueError("keyword en minúsculas y sin espacios extremos")
    return valor


Clave = Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9][A-Za-z0-9_.-]*$")]
Fecha = Annotated[str, AfterValidator(_es_fecha)]
TextoVeredicto = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_]*$")]
TextoNoVacio = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Keyword = Annotated[str, StringConstraints(min_length=1), AfterValidator(_es_keyword)]
CodigoJurisdiccion = Annotated[str, StringConstraints(pattern=r"^[A-Z]{2}$")]
Parametro = Annotated[str | bool | int | float, Field(union_mode="left_to_right")]


class Estricto(BaseModel):
    """Como `z.strictObject`: un campo que el contrato no conoce es un error, no un dato que se ignora."""

    model_config = ConfigDict(extra="forbid", strict=True, frozen=True)


# --- El conocimiento -----------------------------------------------------------------------------------------


class Jurisdiccion(Estricto):
    codigo: CodigoJurisdiccion
    nombre: TextoNoVacio


class Dimension(Estricto):
    codigo: Clave
    nombre: TextoNoVacio
    vocabulario: list[TextoVeredicto] = Field(min_length=1)
    frases: dict[TextoVeredicto, TextoNoVacio] | None = None

    @model_validator(mode="after")
    def _vocabulario_coherente(self) -> Dimension:
        if len(set(self.vocabulario)) != len(self.vocabulario):
            raise ValueError("vocabulario con veredictos repetidos")
        if any(k not in self.vocabulario for k in self.frases or {}):
            raise ValueError("una frase para un veredicto que no está en el vocabulario de la dimensión")
        return self


class Categoria(Estricto):
    clave: Clave
    nombre: TextoNoVacio
    descripcion: str | None = None
    keywords: list[Keyword] = Field(min_length=1)
    exclusiones: list[Keyword] = Field(default_factory=list)


class Impacto(Estricto):
    categoria: Clave | None
    regimen: TextoNoVacio
    veredicto_base: TextoVeredicto | None
    tope_monto: Annotated[float, Field(ge=0)] | None = None
    tope_pct: Annotated[float, Field(ge=0, le=100)] | None = None
    requisitos: list[TextoNoVacio]
    banderas: list[TextoNoVacio]
    parametros: dict[str, Parametro]


class Regla(Estricto):
    clave: Clave
    jurisdiccion: CodigoJurisdiccion
    dimension: Clave
    titulo: TextoNoVacio
    texto_resumen: TextoNoVacio
    fuente_cita: TextoNoVacio
    fuente_url: Annotated[str, StringConstraints(pattern=r"^https?://\S+$")]
    vigente_desde: Fecha
    vigente_hasta: Fecha | None
    reemplaza: Clave | None = None
    impactos: list[Impacto] = Field(min_length=1)


class Dominio(Estricto):
    clave: Clave
    nombre: TextoNoVacio
    jurisdiccion: CodigoJurisdiccion
    dimension: Clave
    cita: Literal["publica", "interna"]
    corte: Fecha
    procedencia: TextoNoVacio
    categorias: list[Clave] = Field(min_length=1)


class Conocimiento(Estricto):
    version: Annotated[str, StringConstraints(pattern=r"^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$")]
    procedencia: TextoNoVacio
    jurisdicciones: list[Jurisdiccion] = Field(min_length=1)
    dimensiones: list[Dimension] = Field(min_length=1)
    dominios: list[Dominio] = Field(min_length=1)
    categorias: list[Categoria] = Field(min_length=1)
    reglas: list[Regla] = Field(min_length=1)


# --- La pregunta y el resultado ------------------------------------------------------------------------------


def _sin_null(cls: type[BaseModel], datos: object) -> object:
    """Como `.optional()` de Zod: un opcional se OMITE; `null` explícito no es lo mismo que ausente."""
    if isinstance(datos, dict):
        nulos = [k for k, v in datos.items() if v is None]
        if nulos:
            raise ValueError(f"{', '.join(nulos)}: null no vale, se omite")
    return datos


class ContextoPregunta(Estricto):
    jurisdiccion: CodigoJurisdiccion
    dimension: Clave
    regimen: TextoNoVacio
    fecha: Fecha | None = None

    _sin_null = model_validator(mode="before")(_sin_null)


class ConceptoPregunta(Estricto):
    descripcion: TextoNoVacio
    importe: Annotated[float, Field(ge=0, allow_inf_nan=False)] | None = None
    categoria: Clave | None = None

    _sin_null = model_validator(mode="before")(_sin_null)


class Pregunta(Estricto):
    contexto: ContextoPregunta
    conceptos: list[ConceptoPregunta] = Field(min_length=1)


Motivo = Literal["regla", "sin_regla", "conflicto", "tope_excedido", "clasificacion_dudosa"]


class Vigencia(Estricto):
    desde: Fecha
    hasta: Fecha | None


class Fuente(Estricto):
    clave: Clave
    cita: TextoNoVacio
    url: str
    vigencia: Vigencia


class ConceptoEvaluado(Estricto):
    descripcion: TextoNoVacio
    categoria: Clave | None
    clasificacion: Literal["keywords", "parser"] | None
    dominio: Clave | None
    motivo: Motivo
    veredicto: TextoVeredicto | None
    razon: TextoNoVacio
    fuente: Fuente | None
    fuentes: list[Fuente]
    banderas: list[str]
    checklist: list[str]

    @model_validator(mode="after")
    def _fail_safe_sin_forma_de_respuesta(self) -> ConceptoEvaluado:
        if (self.motivo == "regla") != (self.veredicto is not None):
            raise ValueError(
                "solo una regla aplicable da veredicto: un fail-safe nunca lleva la forma de una respuesta real"
            )
        if (self.motivo in ("sin_regla", "clasificacion_dudosa")) != (self.fuente is None):
            raise ValueError("fuente null ⇔ sin regla o clasificación dudosa")
        return self


class ContextoResultado(Estricto):
    jurisdiccion: str
    dimension: Clave
    regimen: TextoNoVacio
    fecha: Fecha
    fecha_supuesta: bool


class Resultado(Estricto):
    contexto: ContextoResultado
    conceptos: list[ConceptoEvaluado] = Field(min_length=1)
    veredicto_global: TextoVeredicto | None
    corte: Fecha | None
    disclaimer: TextoNoVacio
