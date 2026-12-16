"""Lo que sale del servicio: la política de cita por dominio (RF-5), aplicada en un solo sitio.

El motor da el resultado completo, igual que el motor TS, y la paridad lo compara así. Todo lo que SALE (la
respuesta de `POST /evaluaciones`, lo que guarda la bitácora, `GET /reglas`, la salud, el A2A y el CLI) pasa por
aquí. En un dominio de cita `interna` la fuente no se expone:
- un concepto lleva `cita: "interna"`, `fuente: null` y `fuentes: []`, y su cita se tacha también dentro de la razón,
  las banderas y el checklist. `cita` es lo que hace que «sin fuente por política» nunca se lea como «sin fuente por
  error»;
- una regla de un ámbito interno sale sin `fuente_cita` ni `fuente_url`.

Ante la duda, interna: una regla general (sin categoría) de un ámbito con algún dominio interno no expone su fuente,
y un concepto sin dominio (sin regla, clasificación dudosa) en un ámbito con dominios internos tampoco.
"""

from __future__ import annotations

from typing import Literal

from contrato import ConceptoEvaluado, Conocimiento, Fuente, Regla, Resultado
from schemas import ConceptoPublicado, ImpactoRegla, Publicado, ReglaPublicada

Cita = Literal["publica", "interna"]


def cita_de_dominio(c: Conocimiento) -> dict[str, Cita]:
    return {d.clave: d.cita for d in c.dominios}


def cita_de_regla(c: Conocimiento, regla: Regla) -> Cita:
    del_ambito = [d for d in c.dominios if d.jurisdiccion == regla.jurisdiccion and d.dimension == regla.dimension]
    categorias = {i.categoria for i in regla.impactos if i.categoria is not None}
    suyos = [d for d in del_ambito if categorias & set(d.categorias)] if categorias else del_ambito
    return "interna" if any(d.cita == "interna" for d in suyos) or not suyos else "publica"


def _cita_del_concepto(c: ConceptoEvaluado, ambito: tuple[str, str], conocimiento: Conocimiento) -> Cita:
    """La del dominio que respondió; sin dominio, la del ámbito (interna si alguno de sus dominios lo es)."""
    if c.dominio is not None:
        return cita_de_dominio(conocimiento).get(c.dominio, "interna")
    del_ambito = [d.cita for d in conocimiento.dominios if (d.jurisdiccion, d.dimension) == ambito]
    return "interna" if "interna" in del_ambito else "publica"


def _tacha(texto: str, secretos: list[str]) -> str:
    for s in secretos:
        texto = texto.replace(f" ({s})", "").replace(s, "fuente interna")
    return texto


def _publica_concepto(c: ConceptoEvaluado, cita: Cita) -> ConceptoPublicado:
    if cita == "publica":
        return ConceptoPublicado.model_validate({**c.model_dump(), "cita": cita})
    fuentes = ([c.fuente] if c.fuente else []) + c.fuentes
    secretos = sorted({x for f in fuentes for x in (f.cita, f.url)}, key=len, reverse=True)
    return ConceptoPublicado.model_validate(
        {
            **c.model_dump(),
            "fuente": None,
            "fuentes": [],
            "razon": _tacha(c.razon, secretos),
            "banderas": [_tacha(b, secretos) for b in c.banderas],
            "checklist": [_tacha(x, secretos) for x in c.checklist],
            "cita": cita,
        }
    )


def publica_resultado(resultado: Resultado, conocimiento: Conocimiento) -> Publicado:
    """El resultado tal como sale del servicio, con la cita de cada dominio aplicada.

    Conserva los agregados que daba Hermes (`banderas_rojas`, `checklist`, `fuentes`), calculados ya sin las fuentes
    internas.
    """
    ambito = (resultado.contexto.jurisdiccion, resultado.contexto.dimension)
    conceptos = [_publica_concepto(c, _cita_del_concepto(c, ambito, conocimiento)) for c in resultado.conceptos]
    fuentes: dict[str, Fuente] = {}
    for c in conceptos:
        for f in c.fuentes:
            fuentes.setdefault(f.clave, f)
    return Publicado(
        contexto=resultado.contexto,
        veredicto_global=resultado.veredicto_global,
        conceptos=conceptos,
        banderas_rojas=list(dict.fromkeys(b for c in conceptos for b in c.banderas)),
        checklist=list(dict.fromkeys(x for c in conceptos for x in c.checklist)),
        fuentes=list(fuentes.values()),
        corte=resultado.corte,
        disclaimer=resultado.disclaimer,
    )


def publica_regla(regla: Regla, conocimiento: Conocimiento, dia: str) -> ReglaPublicada:
    """La regla para `GET /reglas`, con `vigente` evaluada a `dia`, y sin fuente si su ámbito es interno."""
    cita = cita_de_regla(conocimiento, regla)
    publica = cita == "publica"
    return ReglaPublicada(
        clave=regla.clave,
        jurisdiccion=regla.jurisdiccion,
        dimension=regla.dimension,
        titulo=regla.titulo,
        texto_resumen=regla.texto_resumen,
        fuente_cita=regla.fuente_cita if publica else None,
        fuente_url=regla.fuente_url if publica else None,
        vigente_desde=regla.vigente_desde,
        vigente_hasta=regla.vigente_hasta,
        reemplaza=regla.reemplaza,
        vigente=regla.vigente_desde <= dia and (regla.vigente_hasta is None or dia <= regla.vigente_hasta),
        cita=cita,
        impactos=[ImpactoRegla.model_validate(i.model_dump()) for i in regla.impactos],
    )
