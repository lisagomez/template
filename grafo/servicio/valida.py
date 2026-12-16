"""Validación del conocimiento completo: el esquema (contrato.py) y lo que cruza reglas.

Puerto de `tools/grafo-conocimiento/src/valida.ts`, con los mismos tipos de problema y en el mismo orden.
Devuelve problemas tipados en vez de lanzar: un conocimiento con cualquier problema no se usa para responder.
Lo que el esquema no ve y vive en el gate de siembra de la fuente única (colisiones por contención, historial
de solo añadir) tampoco se mira aquí.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, field
from typing import Literal

from pydantic import ValidationError

from contrato import Conocimiento, Impacto, Regla

TipoProblema = Literal[
    "esquema",
    "baja_por_borrado",
    "duplicado",
    "referencia_rota",
    "veredicto_fuera_de_vocabulario",
    "reemplazo_abierto",
    "conflicto_de_veredicto",
    "keyword_repetida",
    "monto_sin_verificar",
    "categoria_sin_dominio",
]


@dataclass(frozen=True)
class Problema:
    tipo: TipoProblema
    clave: str
    detalle: str


@dataclass(frozen=True)
class Validacion:
    ok: bool
    conocimiento: Conocimiento | None
    problemas: list[Problema] = field(default_factory=list)


def valida_conocimiento(entrada: object) -> Validacion:
    problemas: list[Problema] = []
    limpia = _retira_bajas(entrada, problemas)
    try:
        c = Conocimiento.model_validate(limpia)
    except ValidationError as error:
        for issue in error.errors():
            ruta = ".".join(str(p) for p in issue["loc"]) or "(raíz)"
            problemas.append(Problema("esquema", ruta, issue["msg"]))
        return Validacion(False, None, problemas)
    for chequeo in (
        _duplicados,
        _referencias,
        _vocabulario,
        _reemplazos,
        _conflictos,
        _keywords_repetidas,
        _montos_sin_verificar,
        _categorias_sin_dominio,
    ):
        problemas.extend(chequeo(c))
    return Validacion(not problemas, c, problemas)


def _retira_bajas(entrada: object, problemas: list[Problema]) -> object:
    """`_bajas` es borrar reglas: el patrón que reescribió el pasado en Hermes (RF-14)."""
    if not isinstance(entrada, dict) or "_bajas" not in entrada:
        return entrada
    resto = {k: v for k, v in entrada.items() if k != "_bajas"}
    bajas = entrada["_bajas"]
    for clave in bajas if isinstance(bajas, list) else []:
        problemas.append(
            Problema(
                "baja_por_borrado",
                str(clave),
                "retirada borrándola: aquí se retira cerrando vigente_hasta, y el pasado la sigue encontrando",
            )
        )
    return resto


def _repetidas(claves: Iterable[str]) -> list[str]:
    vistas: set[str] = set()
    repetidas: list[str] = []
    for k in claves:
        if k in vistas:
            repetidas.append(k)
        vistas.add(k)
    return repetidas


def _duplicados(c: Conocimiento) -> list[Problema]:
    grupos = (
        ("jurisdicción", [j.codigo for j in c.jurisdicciones]),
        ("dimensión", [d.codigo for d in c.dimensiones]),
        ("dominio", [d.clave for d in c.dominios]),
        ("categoría", [x.clave for x in c.categorias]),
        ("regla", [x.clave for x in c.reglas]),
    )
    return [Problema("duplicado", clave, f"{que} repetida") for que, claves in grupos for clave in _repetidas(claves)]


def _referencias(c: Conocimiento) -> list[Problema]:
    jur = {j.codigo for j in c.jurisdicciones}
    dim = {d.codigo for d in c.dimensiones}
    cat = {x.clave for x in c.categorias}
    reglas = {x.clave for x in c.reglas}
    out: list[Problema] = []
    for r in c.reglas:
        if r.jurisdiccion not in jur:
            out.append(Problema("referencia_rota", r.clave, f"jurisdicción desconocida {r.jurisdiccion}"))
        if r.dimension not in dim:
            out.append(Problema("referencia_rota", r.clave, f"dimensión desconocida {r.dimension}"))
        if r.reemplaza and r.reemplaza not in reglas:
            out.append(Problema("referencia_rota", r.clave, f"reemplaza a {r.reemplaza}, que no existe"))
        for i in r.impactos:
            if i.categoria is not None and i.categoria not in cat:
                out.append(Problema("referencia_rota", r.clave, f"categoría desconocida {i.categoria}"))
    for d in c.dominios:
        if d.jurisdiccion not in jur:
            out.append(Problema("referencia_rota", d.clave, f"jurisdicción desconocida {d.jurisdiccion}"))
        if d.dimension not in dim:
            out.append(Problema("referencia_rota", d.clave, f"dimensión desconocida {d.dimension}"))
        out.extend(
            Problema("referencia_rota", d.clave, f"categoría desconocida {k}") for k in d.categorias if k not in cat
        )
    return out


def _vocabulario(c: Conocimiento) -> list[Problema]:
    voc = {d.codigo: set(d.vocabulario) for d in c.dimensiones}
    return [
        Problema(
            "veredicto_fuera_de_vocabulario",
            r.clave,
            f"«{i.veredicto_base}» no está en el vocabulario de {r.dimension}",
        )
        for r in c.reglas
        for i in r.impactos
        if i.veredicto_base is not None and r.dimension in voc and i.veredicto_base not in voc[r.dimension]
    ]


def _reemplazos(c: Conocimiento) -> list[Problema]:
    """Un reemplazo deja cerrada la versión anterior antes de que empiece la nueva."""
    por_clave = {r.clave: r for r in c.reglas}
    out: list[Problema] = []
    for r in c.reglas:
        anterior = por_clave.get(r.reemplaza) if r.reemplaza else None
        if anterior is None:
            continue
        if anterior.vigente_hasta is None or anterior.vigente_hasta >= r.vigente_desde:
            out.append(
                Problema(
                    "reemplazo_abierto",
                    r.clave,
                    f"reemplaza a {anterior.clave}, que sigue vigente el {r.vigente_desde}: vivirían las dos",
                )
            )
    return out


def _se_solapan(a: Regla, b: Regla) -> bool:
    return a.vigente_desde <= (b.vigente_hasta or "9999-12-31") and b.vigente_desde <= (a.vigente_hasta or "9999-12-31")


def _regimenes_compatibles(a: Impacto, b: Impacto) -> bool:
    return a.regimen == b.regimen or "GENERAL" in (a.regimen, b.regimen)


def _conflictos(c: Conocimiento) -> list[Problema]:
    """RF-8/RF-12: dos reglas vivas a la vez con veredictos distintos sobre la misma categoría del mismo ámbito."""
    grupos: dict[str, list[tuple[Regla, Impacto]]] = {}
    for regla in c.reglas:
        for impacto in regla.impactos:
            if impacto.categoria is None or impacto.veredicto_base is None:
                continue
            grupos.setdefault(f"{regla.jurisdiccion}/{regla.dimension}/{impacto.categoria}", []).append(
                (regla, impacto)
            )
    out: list[Problema] = []
    for llave, pares in grupos.items():
        for n, (ra, ia) in enumerate(pares):
            for rb, ib in pares[n + 1 :]:
                if ia.veredicto_base == ib.veredicto_base:
                    continue
                if not _regimenes_compatibles(ia, ib) or not _se_solapan(ra, rb):
                    continue
                detalle = f"{ra.clave}={ia.veredicto_base} y {rb.clave}={ib.veredicto_base} vigentes a la vez"
                out.append(Problema("conflicto_de_veredicto", llave, detalle))
    return out


def _keywords_repetidas(c: Conocimiento) -> list[Problema]:
    """La misma keyword en dos categorías hace ambigua la clasificación."""
    categoria_de: dict[str, str] = {}
    out: list[Problema] = []
    for cat in c.categorias:
        for kw in cat.keywords:
            otra = categoria_de.get(kw)
            if otra is not None and otra != cat.clave:
                out.append(Problema("keyword_repetida", kw, f"en {otra} y en {cat.clave}"))
            else:
                categoria_de[kw] = cat.clave
    return out


def _montos_sin_verificar(c: Conocimiento) -> list[Problema]:
    """Un tope o umbral numérico sin `verificar: true` es una cifra que nadie cotejó contra la fuente."""

    def numerico(i: Impacto) -> bool:
        return (
            i.tope_monto is not None
            or i.tope_pct is not None
            or any(isinstance(v, int | float) and not isinstance(v, bool) for v in i.parametros.values())
        )

    return [
        Problema("monto_sin_verificar", r.clave, "tope o umbral numérico sin parametros.verificar = true")
        for r in c.reglas
        for i in r.impactos
        if numerico(i) and i.parametros.get("verificar") is not True
    ]


def _categorias_sin_dominio(c: Conocimiento) -> list[Problema]:
    """Registrar un dominio tiene que traer todas las reglas de sus categorías (RF-15)."""
    cubiertas = {f"{d.jurisdiccion}/{d.dimension}/{k}" for d in c.dominios for k in d.categorias}
    vistas: set[str] = set()
    out: list[Problema] = []
    for r in c.reglas:
        for i in r.impactos:
            llave = f"{r.jurisdiccion}/{r.dimension}/{i.categoria}"
            if i.categoria is None or llave in cubiertas or llave in vistas:
                continue
            vistas.add(llave)
            out.append(Problema("categoria_sin_dominio", llave, "ningún dominio de ese ámbito la incluye"))
    return out
