"""evaluador.py: el motor del grafo, determinista, sin base, sin modelo y sin red.

Es el motor de Hermes elevado al contrato de la casa. Responde lo mismo que `tools/grafo-conocimiento`
(`motor.ts`, que a su vez es el puerto de este archivo en el corte 97d9f9e), y la paridad lo mide caso por caso.

Lo que decide distinto del motor de Hermes en e122f54, a propósito y declarado (docs/goals/grafo-servicio):
- **Fallo tipado** (RF-6, RF-8): sin regla, con reglas en conflicto o por encima del tope, `veredicto: None` y un
  `motivo`. En Hermes los tres eran `estado: dudoso`, un veredicto con otro nombre, y en `soporte_sap` o
  `estilo-guion` ni siquiera existe `dudoso`.
- **Empates explícitos**: a igual largo de keyword gana la categoría de clave menor, y a igual `vigente_desde` la
  regla de clave menor, en el orden de `localeCompare` del motor TS. En Hermes decidía el orden del seed.
- **El tope acota cualquier veredicto**, no solo `deducible`, y la bandera no nombra moneda.
- **El régimen es obligatorio**, y una fecha que falta se dice (`fecha_supuesta`, RF-13).
- **La categoría que propone un parser se contrasta** con keywords y exclusiones (`clasificacion_dudosa`).
"""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass
from datetime import UTC, datetime
from decimal import ROUND_HALF_UP, Decimal
from functools import cache

from contrato import (
    Categoria,
    ConceptoEvaluado,
    ConceptoPregunta,
    Conocimiento,
    Dominio,
    FalloSinVeredicto,
    Fuente,
    Impacto,
    Pregunta,
    Regla,
    Resultado,
)
from pydantic import ValidationError
from valida import valida_conocimiento

DISCLAIMER = (
    "Veredicto informativo y automatizado, calculado con reglas de fuente citada: señala riesgos, no es asesoría. "
    "La decisión final es de quien la toma, con su asesor. "
    "Las cifras marcadas por verificar deben cotejarse con la fuente oficial."
)

RAZON_SIN_REGLA = "sin regla aplicable"

# --- Orden de claves: el de `localeCompare` (ICU) del motor TS -----------------------------------------------

_PUNTUACION = {"_": 1, "-": 2, ".": 3}


def orden_clave(clave: str) -> tuple[tuple[int, ...], tuple[int, ...]]:
    """Clave de orden igual a `localeCompare` en el alfabeto de las claves (`[A-Za-z0-9_.-]`).

    ICU compara primero sin mayúsculas, con `_` < `-` < `.` < dígitos < letras, y solo si empatan pone la
    minúscula antes. Medido contra Node sobre 3008 claves al azar: el mismo orden.
    """
    primario: list[int] = []
    terciario: list[int] = []
    for c in clave:
        if c in _PUNTUACION:
            primario.append(_PUNTUACION[c])
        elif c.isdigit():
            primario.append(10 + int(c))
        else:
            primario.append(100 + ord(c.lower()))
        terciario.append(1 if c.isupper() else 0)
    return tuple(primario), tuple(terciario)


# --- Clasificación -------------------------------------------------------------------------------------------


def normaliza(texto: str) -> str:
    """Minúsculas y sin acentos: así se casan las keywords."""
    return "".join(c for c in unicodedata.normalize("NFD", texto.lower()) if unicodedata.category(c) != "Mn")


@cache
def _patron(keyword_normalizada: str) -> re.Pattern[str]:
    return re.compile(r"(?<![a-z0-9])" + re.escape(keyword_normalizada) + r"(?![a-z0-9])")


def _casa(texto: str, keyword: str) -> bool:
    """Frontera de palabra: «interes» no casa en «interesante»."""
    return _patron(normaliza(keyword)).search(texto) is not None


def clasificar(descripcion: str, categorias: list[Categoria]) -> str | None:
    """La categoría de la keyword más larga que casa; una exclusión que casa descarta su categoría (RF-7)."""
    texto = normaliza(descripcion)
    mejor: tuple[int, str] | None = None
    for cat in sorted(categorias, key=lambda c: orden_clave(c.clave)):
        if any(_casa(texto, x) for x in cat.exclusiones):
            continue
        for kw in cat.keywords:
            largo = len(normaliza(kw))
            if _casa(texto, kw) and (mejor is None or largo > mejor[0]):
                mejor = (largo, cat.clave)
    return mejor[1] if mejor else None


# --- Reglas vivas --------------------------------------------------------------------------------------------


@dataclass(frozen=True)
class _Par:
    regla: Regla
    impacto: Impacto


@dataclass(frozen=True)
class _Ambito:
    reglas: list[Regla]
    categorias: list[Categoria]
    dominio_de: dict[str, str]
    fecha: str
    regimen: str


def _vigente(regla: Regla, fecha: str) -> bool:
    return regla.vigente_desde <= fecha and (regla.vigente_hasta is None or fecha <= regla.vigente_hasta)


def _impactos_vivos(reglas: list[Regla], fecha: str, regimen: str) -> list[_Par]:
    """Impactos de reglas vigentes a la fecha del hecho (RF-13), del régimen pedido o `GENERAL`."""
    return [
        _Par(r, i)
        for r in reglas
        if _vigente(r, fecha)
        for i in r.impactos
        if i.regimen in (regimen, "GENERAL")
    ]


def _fuente(regla: Regla) -> Fuente:
    return Fuente.model_validate(
        {
            "clave": regla.clave,
            "cita": regla.fuente_cita,
            "url": regla.fuente_url,
            "vigencia": {"desde": regla.vigente_desde, "hasta": regla.vigente_hasta},
        }
    )


def _unicos[T](xs: list[T]) -> list[T]:
    vistos: set[str] = set()
    out: list[T] = []
    for x in xs:
        llave = x.model_dump_json() if isinstance(x, Fuente) else json.dumps(x, ensure_ascii=False)
        if llave not in vistos:
            vistos.add(llave)
            out.append(x)
    return out


def _importe(n: float) -> str:
    """Como `toLocaleString('en-US', 2 decimales)` del motor TS: miles con coma y redondeo hacia arriba."""
    return f"{Decimal(repr(n)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP):,}"


# --- Un concepto ---------------------------------------------------------------------------------------------


@dataclass(frozen=True)
class _Clasificacion:
    categoria: str | None
    clasificacion: str | None
    duda: str | None


def _decide_categoria(concepto: ConceptoPregunta, a: _Ambito) -> _Clasificacion:
    """Sin propuesta clasifican las keywords; una categoría propuesta por un parser se CONTRASTA (O1)."""
    por_keywords = clasificar(concepto.descripcion, a.categorias)
    propuesta = concepto.categoria
    if propuesta is None:
        return _Clasificacion(por_keywords, None if por_keywords is None else "keywords", None)
    cat = next((c for c in a.categorias if c.clave == propuesta), None)
    texto = normaliza(concepto.descripcion)
    if cat is None:
        duda: str | None = f"la categoría propuesta {propuesta} no existe en este ámbito"
    elif any(_casa(texto, x) for x in cat.exclusiones):
        duda = f"una exclusión de {propuesta} casa la pregunta"
    elif por_keywords is not None and por_keywords != propuesta:
        duda = f"las palabras de la pregunta apuntan a {por_keywords} y el parser a {propuesta}"
    else:
        duda = None
    return _Clasificacion(propuesta if duda is None else None, "parser", duda)


def _rectora(con_veredicto: list[_Par]) -> _Par:
    """La más reciente; a igual fecha, la de clave menor (explícito, no el orden de llegada)."""
    por_clave = sorted(con_veredicto, key=lambda p: orden_clave(p.regla.clave))
    return sorted(por_clave, key=lambda p: p.regla.vigente_desde, reverse=True)[0]


def evaluar_concepto(concepto: ConceptoPregunta, a: _Ambito) -> ConceptoEvaluado:
    """Veredicto de un concepto con su motivo, o el motivo de que no haya veredicto."""
    decision = _decide_categoria(concepto, a)
    vivos = _impactos_vivos(a.reglas, a.fecha, a.regimen)
    generales = [p for p in vivos if p.impacto.categoria is None]
    especificos = [] if decision.categoria is None else [p for p in vivos if p.impacto.categoria == decision.categoria]
    banderas = [b for p in especificos for b in p.impacto.banderas]
    base = {
        "descripcion": concepto.descripcion,
        "categoria": decision.categoria,
        "clasificacion": decision.clasificacion,
        "dominio": None if decision.categoria is None else a.dominio_de.get(decision.categoria),
        "fuentes": _unicos([_fuente(p.regla) for p in generales + especificos]),
        "checklist": _unicos([req for p in generales + especificos for req in p.impacto.requisitos]),
    }
    if decision.duda is not None:
        razon = f"clasificacion dudosa: {decision.duda}"
        return _concepto(base, "clasificacion_dudosa", None, razon, None, [])
    con_veredicto = [p for p in especificos if p.impacto.veredicto_base is not None]
    if not con_veredicto:
        return _concepto(base, "sin_regla", None, RAZON_SIN_REGLA, None, _unicos(banderas))
    rector = _rectora(con_veredicto)
    regla, impacto = rector.regla, rector.impacto
    if len({p.impacto.veredicto_base for p in con_veredicto}) > 1:
        pares = ", ".join(sorted(f"{p.regla.clave}={p.impacto.veredicto_base}" for p in con_veredicto))
        bandera = f"Reglas vigentes en conflicto: {pares} — requiere revision"
        razon = f"contradiccion entre reglas vigentes; rectora: {regla.fuente_cita}"
        return _concepto(base, "conflicto", None, razon, _fuente(regla), _unicos([*banderas, bandera]))
    tope = impacto.tope_monto
    if tope is not None and concepto.importe is not None and concepto.importe > tope:
        bandera = f"Importe {_importe(concepto.importe)} excede el tope de {_importe(tope)} ({regla.fuente_cita})"
        razon = f"excede tope de {regla.fuente_cita}"
        return _concepto(base, "tope_excedido", None, razon, _fuente(regla), _unicos([*banderas, bandera]))
    razon = f"{regla.titulo} ({regla.fuente_cita})"
    return _concepto(base, "regla", impacto.veredicto_base, razon, _fuente(regla), _unicos(banderas))


def _concepto(
    base: dict[str, object],
    motivo: str,
    veredicto: str | None,
    razon: str,
    fuente: Fuente | None,
    banderas: list[str],
) -> ConceptoEvaluado:
    campos = {"motivo": motivo, "veredicto": veredicto, "razon": razon, "fuente": fuente, "banderas": banderas}
    return ConceptoEvaluado.model_validate({**base, **campos})


# --- La pregunta ---------------------------------------------------------------------------------------------


def _dominio_por_categoria(dominios: list[Dominio]) -> dict[str, str]:
    """Categoría → dominio que la trae. Si dos dominios del ámbito la comparten, el primero."""
    m: dict[str, str] = {}
    for d in dominios:
        for k in d.categorias:
            m.setdefault(k, d.clave)
    return m


def hoy_utc() -> str:
    return datetime.now(UTC).date().isoformat()


def evaluar(conocimiento: Conocimiento, pregunta: Pregunta, hoy: str | None = None) -> Resultado:
    """Evalúa una pregunta ya validada contra un conocimiento ya validado (`valida_conocimiento`)."""
    ctx = pregunta.contexto
    fecha = ctx.fecha or hoy or hoy_utc()
    reglas = [r for r in conocimiento.reglas if r.jurisdiccion == ctx.jurisdiccion and r.dimension == ctx.dimension]
    usadas = {i.categoria for r in reglas for i in r.impactos}
    dominios = [d for d in conocimiento.dominios if d.jurisdiccion == ctx.jurisdiccion and d.dimension == ctx.dimension]
    ambito = _Ambito(
        reglas=reglas,
        # Solo categorías que alguna regla del ámbito usa: una cláusula no clasifica en una consulta fiscal.
        categorias=[c for c in conocimiento.categorias if c.clave in usadas],
        dominio_de=_dominio_por_categoria(dominios),
        fecha=fecha,
        regimen=ctx.regimen,
    )
    evaluados = [evaluar_concepto(c, ambito) for c in pregunta.conceptos]
    veredictos = {c.veredicto for c in evaluados}
    contexto = {**ctx.model_dump(), "fecha": fecha, "fecha_supuesta": ctx.fecha is None}
    return Resultado.model_validate(
        {
            "contexto": contexto,
            "conceptos": evaluados,
            "veredicto_global": next(iter(veredictos)) if len(veredictos) == 1 else None,
            "corte": min((d.corte for d in dominios), default=None),
            "disclaimer": DISCLAIMER,
        }
    )


def evaluar_seguro(conocimiento: object, pregunta: object, hoy: str | None = None) -> Resultado | FalloSinVeredicto:
    """La puerta del servicio: si el conocimiento o la pregunta no tienen forma, un fallo sin forma de respuesta.

    Un conocimiento con cualquier problema de validación NO se usa: mejor no responder que responder con reglas
    rotas.
    """
    v = valida_conocimiento(conocimiento)
    if not v.ok or v.conocimiento is None:
        primeros = ", ".join(f"{p.tipo}:{p.clave}" for p in v.problemas[:3])
        detalle = f"el conocimiento no valida ({len(v.problemas)}): {primeros}"
        return FalloSinVeredicto(tipo="conocimiento_no_disponible", detalle=detalle)
    try:
        p = Pregunta.model_validate(pregunta)
    except ValidationError as error:
        detalle = "; ".join(f"{'.'.join(str(x) for x in e['loc'])}: {e['msg']}" for e in error.errors())
        return FalloSinVeredicto(tipo="pregunta_invalida", detalle=detalle)
    return evaluar(v.conocimiento, p, hoy)
