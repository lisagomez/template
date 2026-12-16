"""Lo que sale del servicio: la política de cita por dominio (RF-5), aplicada en un solo sitio.

El motor da el resultado completo, igual que el motor TS, y la paridad lo compara así. Todo lo que SALE (la
respuesta de `POST /evaluaciones`, lo que guarda la bitácora, `GET /reglas`, la salud, el A2A y el CLI) pasa por
aquí. En un dominio de cita `interna` la fuente no se expone:
- un concepto lleva `cita: "interna"`, `fuente: null` y `fuentes: []`, y su cita se tacha también dentro de la razón,
  las banderas y el checklist. `cita` es lo que hace que «sin fuente por política» nunca se lea como «sin fuente por
  error»;
- una regla de un ámbito interno sale sin `fuente_cita` ni `fuente_url`.

Ante la duda, interna: una regla general (sin categoría) de un ámbito con algún dominio interno no expone su fuente.
"""

from __future__ import annotations

from typing import Any, Literal

from contrato import Conocimiento, Regla, Resultado

Cita = Literal["publica", "interna"]


def cita_de_dominio(c: Conocimiento) -> dict[str, Cita]:
    return {d.clave: d.cita for d in c.dominios}


def cita_de_regla(c: Conocimiento, regla: Regla) -> Cita:
    del_ambito = [d for d in c.dominios if d.jurisdiccion == regla.jurisdiccion and d.dimension == regla.dimension]
    categorias = {i.categoria for i in regla.impactos if i.categoria is not None}
    suyos = [d for d in del_ambito if categorias & set(d.categorias)] if categorias else del_ambito
    return "interna" if any(d.cita == "interna" for d in suyos) or not suyos else "publica"


def _fuentes_publicas(conceptos: list[dict[str, Any]]) -> list[dict[str, Any]]:
    vistas: dict[str, dict[str, Any]] = {}
    for c in conceptos:
        for f in c.get("fuentes", []):
            vistas.setdefault(f["clave"], f)
    return list(vistas.values())


def _cita_del_concepto(c: dict[str, Any], ambito: tuple[str, str], conocimiento: Conocimiento) -> Cita:
    """La del dominio que respondió. Sin dominio (sin regla, clasificación dudosa), la del ámbito: interna si
    alguno de sus dominios lo es, porque las fuentes generales que lleva el concepto son de ese ámbito."""
    if c["dominio"] is not None:
        return cita_de_dominio(conocimiento).get(c["dominio"], "interna")
    del_ambito = [d.cita for d in conocimiento.dominios if (d.jurisdiccion, d.dimension) == ambito]
    return "interna" if "interna" in del_ambito else "publica"


def _tacha(texto: str, secretos: list[str]) -> str:
    for s in secretos:
        texto = texto.replace(f" ({s})", "").replace(s, "fuente interna")
    return texto


def _retiene_fuente(c: dict[str, Any]) -> dict[str, Any]:
    """Un concepto de cita interna sin su fuente: ni `fuente`, ni `fuentes`, ni la cita dentro de razón o banderas."""
    fuentes = ([c["fuente"]] if c["fuente"] else []) + c["fuentes"]
    secretos = sorted({x for f in fuentes for x in (f["cita"], f["url"])}, key=len, reverse=True)
    return {
        **c,
        "fuente": None,
        "fuentes": [],
        "razon": _tacha(c["razon"], secretos),
        "banderas": [_tacha(b, secretos) for b in c["banderas"]],
        "checklist": [_tacha(x, secretos) for x in c["checklist"]],
    }


def publica_resultado(resultado: Resultado, conocimiento: Conocimiento) -> dict[str, Any]:
    """El resultado tal como sale del servicio, con la cita de cada dominio aplicada.

    Conserva los nombres de campo de la API de Hermes que no cambiaron de significado (`contexto`, `conceptos`,
    `descripcion`, `categoria`, `razon`, `fuente`, `banderas`, `checklist`, `disclaimer`) y los agregados que daba
    (`banderas_rojas`, `checklist`, `fuentes`), calculados ya sin las fuentes internas.
    """
    datos = resultado.model_dump(mode="json")
    ambito = (datos["contexto"]["jurisdiccion"], datos["contexto"]["dimension"])
    conceptos = []
    for c in datos["conceptos"]:
        cita = _cita_del_concepto(c, ambito, conocimiento)
        conceptos.append({**(_retiene_fuente(c) if cita == "interna" else c), "cita": cita})
    return {
        "contexto": datos["contexto"],
        "veredicto_global": datos["veredicto_global"],
        "conceptos": conceptos,
        "banderas_rojas": _unicos([b for c in conceptos for b in c["banderas"]]),
        "checklist": _unicos([x for c in conceptos for x in c["checklist"]]),
        "fuentes": _fuentes_publicas(conceptos),
        "corte": datos["corte"],
        "disclaimer": datos["disclaimer"],
    }


def publica_regla(regla: Regla, conocimiento: Conocimiento) -> dict[str, Any]:
    datos = regla.model_dump(mode="json")
    cita = cita_de_regla(conocimiento, regla)
    if cita == "interna":
        datos = {k: v for k, v in datos.items() if k not in ("fuente_cita", "fuente_url")}
    return {**datos, "cita": cita}


def _unicos(xs: list[str]) -> list[str]:
    return list(dict.fromkeys(xs))
