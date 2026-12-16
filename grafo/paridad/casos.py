"""Los casos de la paridad: los derivados del seed (el generador de Hermes) y los del contrato.

Los del seed salen de `seed/diferencias.py`: el mismo generador del corpus de 782 casos de la fuente única, ahora
sobre los 19 dominios. Los del contrato ejercen lo que el corpus de Hermes no podía:
- la categoría que propone un parser: la correcta, otra que existe, una que no existe y una con exclusión;
- la fecha que falta, juzgada con una `hoy` fija;
- el tope, justo en el límite y por encima, sea cual sea el veredicto;
- mayúsculas y acentos en la pregunta;
- varios conceptos de categorías distintas en una pregunta.

Los del seed van con la fecha del corpus de Hermes (2026-09-06). Los del contrato, con una fecha en la que la regla
de su categoría ya vive y con cada régimen que la regla declara: si no, las reglas de SAP (ECC y S4HANA, desde
2026-11-17) nunca se ejercerían. Todo con fechas fijas: la paridad no depende del día en que se corre.

`sintetico.json` es un conocimiento a propósito inválido (con conflicto, topes y empates de orden) para lo que el
pin real no tiene y el contrato prohíbe sembrar: los dos motores tienen que fallar igual de seguro.
"""

from __future__ import annotations

import json
import sys
import unicodedata
from pathlib import Path
from typing import Any

SERVICIO = Path(__file__).resolve().parent.parent / "servicio"
sys.path.insert(0, str(SERVICIO))
sys.path.insert(0, str(SERVICIO / "seed"))
import diferencias  # noqa: E402

HOY_CORPUS = "2026-09-06"
HOY = "2026-12-01"
Caso = dict[str, Any]


def _pregunta(
    ambito: tuple[str, str], conceptos: list[dict[str, Any]], fecha: str | None = HOY, regimen: str = "GENERAL"
) -> dict[str, Any]:
    contexto: dict[str, Any] = {"jurisdiccion": ambito[0], "dimension": ambito[1], "regimen": regimen}
    if fecha is not None:
        contexto["fecha"] = fecha
    return {"contexto": contexto, "conceptos": conceptos}


def _acentua(texto: str) -> str:
    """Una vocal acentuada y todo en mayúsculas: el motor casa sin acentos ni mayúsculas."""
    con = texto.replace("a", "á", 1) if "a" in texto else texto.replace("e", "é", 1)
    return unicodedata.normalize("NFC", con.upper())


def _ambitos(seed: dict[str, Any]) -> dict[str, list[tuple[str, str]]]:
    return diferencias._ambitos_por_categoria(seed)


def _regimenes(seed: dict[str, Any], categoria: str) -> list[str]:
    return sorted({i["regimen"] for r in seed["reglas"] for i in r["impactos"] if i.get("categoria") == categoria})


def _fecha_viva(seed: dict[str, Any], categoria: str) -> str:
    """El día en que ya vive la regla más reciente de la categoría (o la `hoy` de la paridad, si es después)."""
    desdes = [r["vigente_desde"] for r in seed["reglas"] for i in r["impactos"] if i.get("categoria") == categoria]
    return max([HOY_CORPUS, *desdes])


def casos_del_contrato(seed: dict[str, Any]) -> list[Caso]:
    ambitos = _ambitos(seed)
    categorias = sorted(seed["categorias"], key=lambda c: c["clave"])
    casos: list[tuple[str, dict[str, Any]]] = []
    for n, cat in enumerate(categorias):
        otra = categorias[(n + 1) % len(categorias)]["clave"]
        kw, viva = cat["keywords"][0], _fecha_viva(seed, cat["clave"])
        for amb in ambitos.get(cat["clave"], []):
            for regimen in _regimenes(seed, cat["clave"]):
                casos.append(("viva", _pregunta(amb, [{"descripcion": kw}], fecha=viva, regimen=regimen)))
            regimen = _regimenes(seed, cat["clave"])[0]
            for propuesta in (cat["clave"], otra, "NO_EXISTE"):
                concepto = {"descripcion": kw, "categoria": propuesta}
                casos.append(("parser", _pregunta(amb, [concepto], fecha=viva, regimen=regimen)))
            for x in cat.get("exclusiones", [])[:1]:
                concepto = {"descripcion": f"{x} {kw}", "categoria": cat["clave"]}
                casos.append(("parser", _pregunta(amb, [concepto], fecha=viva, regimen=regimen)))
            casos.append(("sin_fecha", _pregunta(amb, [{"descripcion": kw}], fecha=None, regimen=regimen)))
            casos.append(("acentos", _pregunta(amb, [{"descripcion": _acentua(kw)}], fecha=viva, regimen=regimen)))
    casos += _topes(seed, ambitos)
    casos += _varios_conceptos(categorias, ambitos)
    return [
        {"id": f"contrato-{familia}-{n + 1:04d}", "familia": familia, "entrada": e}
        for n, (familia, e) in enumerate(casos)
    ]


def _topes(seed: dict[str, Any], ambitos: dict[str, list[tuple[str, str]]]) -> list[tuple[str, dict[str, Any]]]:
    kw_de = {c["clave"]: c["keywords"][0] for c in seed["categorias"]}
    casos: list[tuple[str, dict[str, Any]]] = []
    for r in seed["reglas"]:
        for i in r["impactos"]:
            tope, cat = i.get("tope_monto"), i.get("categoria")
            if tope is None or cat is None:
                continue
            amb = (r["jurisdiccion"], r["dimension"])
            for importe in (tope, tope + 0.005, tope * 2 + 1234.5):
                concepto = {"descripcion": kw_de[cat], "importe": importe}
                casos.append(("tope", _pregunta(amb, [concepto], fecha=r["vigente_desde"], regimen=i["regimen"])))
    return casos


def _varios_conceptos(
    categorias: list[dict[str, Any]], ambitos: dict[str, list[tuple[str, str]]]
) -> list[tuple[str, dict[str, Any]]]:
    por_ambito: dict[tuple[str, str], list[str]] = {}
    for cat in categorias:
        for amb in ambitos.get(cat["clave"], []):
            por_ambito.setdefault(amb, []).append(cat["keywords"][0])
    casos: list[tuple[str, dict[str, Any]]] = []
    for amb, kws in sorted(por_ambito.items()):
        conceptos = [{"descripcion": k} for k in kws[:3]] + [{"descripcion": "compra de flores para la oficina"}]
        casos.append(("varios", _pregunta(amb, conceptos)))
    return casos


def casos_del_seed(seed: dict[str, Any]) -> list[Caso]:
    return diferencias.construye_casos(seed, HOY_CORPUS)


def casos_sinteticos() -> list[Caso]:
    """Sobre sintetico.json: conflicto, tope con redondeo, empates de keyword y de rectora, régimen y GENERAL."""
    amb = ("MX", "prueba")
    textos = [
        ("conflicto", [{"descripcion": "un regalo para el cliente"}], "R1"),
        ("empate_keyword", [{"descripcion": "gasto de viaje y viaje de gasto"}], "R1"),
        ("empate_rectora", [{"descripcion": "pago de licencia"}], "R1"),
        ("regimen", [{"descripcion": "pago de licencia"}], "R2"),
        ("sin_regla", [{"descripcion": "nada que ver"}], "R1"),
    ]
    casos = [(f, _pregunta(amb, c, fecha="2026-06-01", regimen=r)) for f, c, r in textos]
    for importe in (1000.0, 1000.004, 1000.005, 1234.565, 0.125, 2_500_000.5, 1e7 + 0.015, 1e27):
        conceptos = [{"descripcion": "comida de trabajo", "importe": importe}]
        casos.append(("tope", _pregunta(amb, conceptos, fecha="2026-06-01", regimen="R1")))
    casos.append(
        (
            "varios",
            _pregunta(
                amb,
                [
                    {"descripcion": "comida de trabajo", "importe": 10.0},
                    {"descripcion": "un regalo"},
                    {"descripcion": "pago de licencia"},
                ],
                fecha="2026-06-01",
                regimen="R1",
            ),
        )
    )
    # `null` explícito en un opcional: los dos motores se niegan (Zod `.optional()` no admite null).
    nulo_fecha = {"jurisdiccion": "MX", "dimension": "prueba", "regimen": "R1", "fecha": None}
    casos.append(("null", {"contexto": nulo_fecha, "conceptos": [{"descripcion": "pago de licencia"}]}))
    casos.append(("null", _pregunta(amb, [{"descripcion": "comida de trabajo", "importe": None}], regimen="R1")))
    return [
        {"id": f"sintetico-{familia}-{n + 1:04d}", "familia": familia, "entrada": e}
        for n, (familia, e) in enumerate(casos)
    ]


def todos(seed: dict[str, Any]) -> list[Caso]:
    return casos_del_seed(seed) + casos_del_contrato(seed)


if __name__ == "__main__":
    seed = json.loads((SERVICIO / "seed" / "reglas.json").read_text(encoding="utf-8"))
    json.dump(todos(seed), sys.stdout, ensure_ascii=False)
