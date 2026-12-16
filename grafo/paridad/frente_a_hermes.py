"""La otra vara: el motor del servicio frente al motor de Hermes en e122f54, en los 17 dominios de Hermes.

El motor y el seed de Hermes se leen del commit de la importación (`git show`), no de una copia en el árbol. Los
casos son los de su propio generador sobre su seed (los 784 de `diferencias.py`). La salida nueva se proyecta a
la forma de Hermes como lo hace `aSalidaHermes` del motor TS: un fallo tipado (`veredicto: null`) se lee como
`dudoso` y se usa el disclaimer de Hermes. Cada caso queda idéntico, «solo orden» o distinto de contenido, y lo
distinto tiene que ser exactamente lo declarado en `divergencias-hermes.json`.

Uso: python3 grafo/paridad/frente_a_hermes.py
"""

from __future__ import annotations

import importlib.util
import json
import subprocess
import sys
import tempfile
from pathlib import Path
from types import ModuleType
from typing import Any

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[1]
SERVICIO = AQUI.parent / "servicio"
sys.path.insert(0, str(SERVICIO))
sys.path.insert(0, str(SERVICIO / "seed"))
import diferencias  # noqa: E402

import evaluador  # noqa: E402
from contrato import Conocimiento, Pregunta  # noqa: E402

IMPORTACION = "4deb463e"
RUTA_HERMES = "grafo/businessos/grafo"


def _git_show(ruta: str) -> str:
    return subprocess.run(
        ["git", "show", f"{IMPORTACION}:{ruta}"], cwd=RAIZ, capture_output=True, text=True, check=True
    ).stdout


def motor_de_hermes() -> ModuleType:
    with tempfile.NamedTemporaryFile("w", suffix=".py", encoding="utf-8", delete=False) as f:
        f.write(_git_show(f"{RUTA_HERMES}/evaluador.py"))
    spec = importlib.util.spec_from_file_location("evaluador_hermes_e122f54", f.name)
    assert spec is not None and spec.loader is not None
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    Path(f.name).unlink()
    return modulo


def _unicos(xs: list[Any]) -> list[Any]:
    vistos: dict[str, Any] = {}
    for x in xs:
        vistos.setdefault(json.dumps(x, ensure_ascii=False, sort_keys=True), x)
    return list(vistos.values())


def a_salida_hermes(r: dict[str, Any], disclaimer: str) -> dict[str, Any]:
    """`aSalidaHermes` del motor TS: el resultado del contrato en la forma de la salida de Hermes."""
    ctx = r["contexto"]
    return {
        "contexto": {k: ctx[k] for k in ("jurisdiccion", "dimension", "regimen", "fecha")},
        "estado": r["veredicto_global"] or "dudoso",
        "conceptos": [
            {
                "descripcion": c["descripcion"],
                "categoria": c["categoria"],
                "estado": c["veredicto"] or "dudoso",
                "razon": c["razon"],
                "fuente": c["fuente"],
                "banderas": c["banderas"],
                "checklist": c["checklist"],
            }
            for c in r["conceptos"]
        ],
        "banderas_rojas": _unicos([b for c in r["conceptos"] for b in c["banderas"]]),
        "checklist": _unicos([x for c in r["conceptos"] for x in c["checklist"]]),
        "fuentes": _unicos([f for c in r["conceptos"] for f in c["fuentes"]]),
        "disclaimer": disclaimer,
    }


def _sin_orden(s: dict[str, Any]) -> dict[str, Any]:
    ordena = lambda xs: sorted(xs, key=lambda x: json.dumps(x, sort_keys=True, ensure_ascii=False))  # noqa: E731
    return {
        **s,
        "conceptos": [
            {**c, "banderas": ordena(c["banderas"]), "checklist": ordena(c["checklist"])} for c in s["conceptos"]
        ],
        "banderas_rojas": ordena(s["banderas_rojas"]),
        "checklist": ordena(s["checklist"]),
        "fuentes": ordena(s["fuentes"]),
    }


def mide() -> dict[str, Any]:
    hermes = motor_de_hermes()
    seed_hermes = json.loads(_git_show(f"{RUTA_HERMES}/seed/reglas.json"))
    seed_nuevo = json.loads((SERVICIO / "seed" / "reglas.json").read_text(encoding="utf-8"))
    c = Conocimiento.model_validate({k: v for k, v in seed_nuevo.items() if k != "_meta"})
    casos = diferencias.construye_casos(seed_hermes, diferencias.FECHA)
    orden, contenido = [], []
    for caso in casos:
        e = caso["entrada"]
        antes = hermes.evaluar(e["conceptos"], seed_hermes["reglas"], seed_hermes["categorias"], e["contexto"])
        nuevo = evaluador.evaluar(c, Pregunta.model_validate(e)).model_dump(mode="json")
        ahora = a_salida_hermes(nuevo, antes["disclaimer"])
        if ahora == antes:
            continue
        (orden if _sin_orden(ahora) == _sin_orden(antes) else contenido).append(caso["id"])
    declaradas = json.loads((AQUI / "divergencias-hermes.json").read_text(encoding="utf-8"))
    esperadas = {d["id"] for d in declaradas["contenido"]}
    return {
        "hermes": f"hermes-os-a2a@e122f54 ({seed_hermes['_meta']['source_version']})",
        "servicio": seed_nuevo["_meta"]["source_version"],
        "casos": len(casos),
        "identicos": len(casos) - len(orden) - len(contenido),
        "solo_orden": len(orden),
        "contenido": contenido,
        "contenido_sin_declarar": sorted(set(contenido) - esperadas),
        "declaradas_que_ya_no_difieren": sorted(esperadas - set(contenido)),
        "solo_orden_declarado": declaradas["solo_orden"],
    }


def main() -> int:
    r = mide()
    print(json.dumps(r, ensure_ascii=False, indent=2))
    rojo = (
        r["contenido_sin_declarar"]
        or r["declaradas_que_ya_no_difieren"]
        or r["solo_orden"] != r["solo_orden_declarado"]
    )
    return 1 if rojo else 0


if __name__ == "__main__":
    sys.exit(main())
