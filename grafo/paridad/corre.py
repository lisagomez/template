"""La paridad: el motor del servicio (Python) y el de la casa (`@tu-scope/grafo-conocimiento`, TS), caso por caso.

Dos conjuntos, los dos motores sobre el MISMO conocimiento:
- **el pin**: el seed generado de los 19 dominios, con los casos del seed (el generador de Hermes) y los del contrato;
- **el sintético**: `sintetico.json`, para conflicto, tope, redondeo y empates que el pin real no tiene.

Cada salida se compara entera, campo a campo. Una diferencia solo se acepta si está en `divergencias.json`, con su
porqué; sin declarar, sale en rojo (exit 1). `--sabotaje` rompe a propósito el motor Python antes de medir: es la
contraprueba de que la comparación ve lo que dice ver.

Uso: python3 grafo/paridad/corre.py [--json] [--sabotaje orden|tope|fail-safe|razon]
"""

from __future__ import annotations

import argparse
import collections
import json
import subprocess
import sys
import tempfile
from collections.abc import Callable
from pathlib import Path
from typing import Any

AQUI = Path(__file__).resolve().parent
SERVICIO = AQUI.parent / "servicio"
SEED = SERVICIO / "seed" / "reglas.json"
SINTETICO = AQUI / "sintetico.json"
sys.path.insert(0, str(SERVICIO))
sys.path.insert(0, str(AQUI))
import casos as generador  # noqa: E402
from pydantic import ValidationError  # noqa: E402

import evaluador  # noqa: E402
from contrato import Conocimiento, Pregunta  # noqa: E402


def corre_python(conocimiento: dict[str, Any], lista: list[dict[str, Any]]) -> dict[str, Any]:
    c = Conocimiento.model_validate({k: v for k, v in conocimiento.items() if k != "_meta"})
    salidas: dict[str, Any] = {}
    for caso in lista:
        try:
            p = Pregunta.model_validate(caso["entrada"])
            salidas[caso["id"]] = evaluador.evaluar(c, p, generador.HOY).model_dump(mode="json")
        except ValidationError as error:
            salidas[caso["id"]] = {"error": str(error)[:300]}
    return salidas


def corre_ts(ruta: Path, lista: list[dict[str, Any]], solo_esquema: bool) -> dict[str, Any]:
    with tempfile.NamedTemporaryFile("w", suffix=".json", encoding="utf-8") as f:
        json.dump(lista, f, ensure_ascii=False)
        f.flush()
        orden = ["node", str(AQUI / "motor-ts.mjs"), str(ruta), f.name, generador.HOY]
        hecho = subprocess.run(
            orden + (["--solo-esquema"] if solo_esquema else []), capture_output=True, text=True, check=False
        )
    if hecho.returncode != 0:
        raise SystemExit(f"el motor TS no corrió (exit {hecho.returncode}): {hecho.stderr[-500:]}")
    salidas: dict[str, Any] = json.loads(hecho.stdout)
    return salidas


def iguales(a: Any, b: Any) -> bool:
    """Igual campo a campo; dos preguntas inválidas cuentan como iguales (las dos se niegan a responder)."""
    if isinstance(a, dict) and isinstance(b, dict) and "error" in a and "error" in b:
        return True
    return bool(a == b)


def _sabotea(nombre: str) -> None:
    """Rompe el motor Python a propósito: la paridad tiene que verlo."""
    sabotajes: dict[str, Callable[[], None]] = {
        # Orden por punto de código en vez del de ICU: cambia quién gana un empate.
        "orden": lambda: setattr(evaluador, "orden_clave", lambda clave: (tuple(map(ord, clave)), ())),
        # El tope como en Hermes: solo acotaría `deducible`.
        "tope": lambda: setattr(evaluador, "_importe", lambda n: f"{n:,.2f} MXN"),
        # El fail-safe de Hermes: sin regla, «dudoso» como si fuera un veredicto.
        "fail-safe": lambda: setattr(evaluador, "RAZON_SIN_REGLA", "sin regla aplicable (dudoso)"),
        # Una razón con otra forma.
        "razon": lambda: setattr(evaluador, "normaliza", lambda t: t.lower()),
    }
    sabotajes[nombre]()


def _conjunto(nombre: str, ruta: Path, lista: list[dict[str, Any]], solo_esquema: bool) -> dict[str, Any]:
    datos = json.loads(ruta.read_text(encoding="utf-8"))
    py, ts = corre_python(datos, lista), corre_ts(ruta, lista, solo_esquema)
    distintos = [c["id"] for c in lista if not iguales(py[c["id"]], ts[c["id"]])]
    motivos = collections.Counter(x["motivo"] for s in py.values() if "conceptos" in s for x in s["conceptos"])
    return {
        "conjunto": nombre,
        "conocimiento": datos["_meta"]["source_version"],
        "casos": len(lista),
        "por_familia": dict(sorted(collections.Counter(c["familia"] for c in lista).items())),
        "por_dimension": dict(
            sorted(collections.Counter(c["entrada"]["contexto"]["dimension"] for c in lista).items())
        ),
        "motivos": dict(sorted(motivos.items())),
        "veredictos": dict(
            sorted(
                collections.Counter(
                    str(x["veredicto"]) for s in py.values() if "conceptos" in s for x in s["conceptos"]
                ).items()
            )
        ),
        "preguntas_invalidas_en_los_dos": sum(1 for c in lista if "error" in py[c["id"]] and "error" in ts[c["id"]]),
        "distintos": distintos,
        "muestra": {i: {"python": py[i], "ts": ts[i]} for i in distintos[:1]},
    }


def mide() -> dict[str, Any]:
    seed = json.loads(SEED.read_text(encoding="utf-8"))
    conjuntos = [
        _conjunto("pin", SEED, generador.todos(seed), solo_esquema=False),
        _conjunto("sintetico", SINTETICO, generador.casos_sinteticos(), solo_esquema=True),
    ]
    declaradas = {d["id"] for d in json.loads((AQUI / "divergencias.json").read_text(encoding="utf-8"))["declaradas"]}
    distintos = [i for c in conjuntos for i in c["distintos"]]
    return {
        "conjuntos": conjuntos,
        "distintos_declarados": [i for i in distintos if i in declaradas],
        "distintos_sin_declarar": [i for i in distintos if i not in declaradas],
        "declaradas_que_ya_no_difieren": sorted(declaradas - set(distintos)),
    }


def _imprime(r: dict[str, Any]) -> None:
    for c in r["conjuntos"]:
        print(f"[{c['conjunto']}] {c['conocimiento']}")
        print(f"  {c['casos']} casos · {c['casos'] - len(c['distintos'])} idénticos · {len(c['distintos'])} distintos")
        print(f"  motivos: {c['motivos']}")
        print(f"  veredictos: {c['veredictos']}")
        print(f"  por dimensión: {c['por_dimension']}")
        print(f"  por familia: {c['por_familia']}")
    print(
        f"distintos declarados: {len(r['distintos_declarados'])} · SIN declarar: {len(r['distintos_sin_declarar'])}"
        f" · declarados que ya no difieren: {len(r['declaradas_que_ya_no_difieren'])}"
    )
    for i in r["distintos_sin_declarar"][:8]:
        print(f"  ✗ {i}")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--json", action="store_true", help="el informe entero en JSON")
    ap.add_argument("--sabotaje", choices=["orden", "tope", "fail-safe", "razon"], help="contraprueba: rompe el motor")
    args = ap.parse_args()
    if args.sabotaje:
        _sabotea(args.sabotaje)
        print(f"SABOTAJE «{args.sabotaje}» aplicado al motor Python: esto TIENE que salir en rojo")
    r = mide()
    print(json.dumps(r, ensure_ascii=False, indent=2)) if args.json else _imprime(r)
    return 1 if r["distintos_sin_declarar"] or r["declaradas_que_ya_no_difieren"] else 0


if __name__ == "__main__":
    sys.exit(main())
