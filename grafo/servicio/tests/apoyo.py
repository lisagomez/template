"""Apoyo de las pruebas: el conocimiento del seed generado y una pregunta en una línea."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from contrato import Conocimiento, Pregunta
from evaluador import evaluar

SEED_JSON = Path(__file__).resolve().parent.parent / "seed" / "reglas.json"
SEED: dict[str, Any] = json.loads(SEED_JSON.read_text(encoding="utf-8"))
CONOCIMIENTO = Conocimiento.model_validate({k: v for k, v in SEED.items() if k != "_meta"})
CATEGORIAS = CONOCIMIENTO.categorias
REGLAS: list[dict[str, Any]] = SEED["reglas"]


def evalua(
    conceptos: list[dict[str, Any]],
    contexto: dict[str, Any],
    conocimiento: Conocimiento = CONOCIMIENTO,
    hoy: str | None = None,
) -> dict[str, Any]:
    """La salida del motor como la vería un consumidor: JSON."""
    pregunta = Pregunta.model_validate({"contexto": contexto, "conceptos": conceptos})
    return evaluar(conocimiento, pregunta, hoy).model_dump(mode="json")


def fuentes(resultado: dict[str, Any]) -> list[dict[str, Any]]:
    """Todas las fuentes de una respuesta, en orden y sin repetir (lo que Hermes llamaba `fuentes`)."""
    vistas: dict[str, dict[str, Any]] = {}
    for c in resultado["conceptos"]:
        for f in c["fuentes"]:
            vistas.setdefault(f["clave"], f)
    return list(vistas.values())


def banderas(resultado: dict[str, Any]) -> list[str]:
    """Todas las banderas de una respuesta (lo que Hermes llamaba `banderas_rojas`)."""
    return [b for c in resultado["conceptos"] for b in c["banderas"]]


def conocimiento_con(reglas: list[dict[str, Any]], base: dict[str, Any] = SEED) -> Conocimiento:
    """El catálogo del seed con otras reglas: para fixtures sintéticos (el motor no revalida el conocimiento)."""
    return Conocimiento.model_validate({**{k: v for k, v in base.items() if k != "_meta"}, "reglas": reglas})


def estado(concepto: dict[str, Any]) -> str:
    """Lo que Hermes leía como `estado` de un concepto: el veredicto, o «dudoso» si no hay (`aSalidaHermes`).

    Solo para las pruebas de dominio heredadas de Hermes, que aseveran sobre esa lectura. Distinguir el fallo tipado
    de un `dudoso` que dicta una regla es cosa de `motivo`, y lo fijan test_evaluador.py y la paridad.
    """
    return concepto["veredicto"] or "dudoso"


def estado_global(resultado: dict[str, Any]) -> str:
    return resultado["veredicto_global"] or "dudoso"
