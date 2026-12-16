"""La vara de tamaño de la casa sobre todo el Python del grafo: funciones ≤ 50 líneas y archivos ≤ 500.

Ningún linter lo mide así; esto sí. Exit 1 con la lista de lo que se pasa.
"""

from __future__ import annotations

import ast
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
MAX_FUNCION, MAX_ARCHIVO = 50, 500


def excesos(ruta: Path) -> list[str]:
    texto = ruta.read_text(encoding="utf-8")
    fuera = (
        [f"{ruta.relative_to(RAIZ)}: {texto.count(chr(10))} líneas (> {MAX_ARCHIVO})"]
        if texto.count("\n") > MAX_ARCHIVO
        else []
    )
    for nodo in ast.walk(ast.parse(texto)):
        if isinstance(nodo, ast.FunctionDef | ast.AsyncFunctionDef) and nodo.end_lineno is not None:
            largo = nodo.end_lineno - nodo.lineno + 1
            if largo > MAX_FUNCION:
                fuera.append(f"{ruta.relative_to(RAIZ)}:{nodo.lineno} {nodo.name}: {largo} líneas (> {MAX_FUNCION})")
    return fuera


def main() -> int:
    archivos = sorted(p for p in RAIZ.rglob("*.py") if ".venv" not in p.parts)
    fuera = [x for p in archivos for x in excesos(p)]
    for x in fuera:
        print(f"  ✗ {x}")
    print(f"tamaño: {len(archivos)} archivos de Python, {len(fuera)} por encima de la vara")
    return 1 if fuera else 0


if __name__ == "__main__":
    sys.exit(main())
