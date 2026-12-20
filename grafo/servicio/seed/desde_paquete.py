#!/usr/bin/env python3
"""reglas.json se GENERA del recorte del paquete de conocimiento fijado en paquete/PIN.json.

La fuente única del conocimiento es `tools/conocimiento` de este mismo monorepo (PRP-005). Aquí llega el RECORTE
de los dominios que sirve el grafo (`npm run recorta -- --dominios … --salida …`), de una versión registrada.
Nadie edita reglas.json a mano; para recibir reglas nuevas se sube el pin (actualiza_paquete.py), con firma.

El recorte pasa ENTERO: el vocabulario y las frases de cada dimensión, `reemplaza` de cada regla, los dominios con
su cita y su corte, la versión y la procedencia. El motor del contrato los necesita: sin vocabulario no hay
gate por dimensión (RF-1), y sin dominios no hay cita por dominio (RF-5). En Hermes se quitaban (cambio declarado).
Lo único que se añade es `_meta.source_version` = `<nombre>@<versión> sha256:<huella del recorte>`, la identidad
del conocimiento servido (contrato común con prp-cola-huecos-regulatorios.md de Hermes).

Uso:
  python3 desde_paquete.py           # escribe reglas.json
  python3 desde_paquete.py --check   # exit 1 si reglas.json no es exactamente el generado (CI)
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

SEED = Path(__file__).resolve().parent
PAQUETE = SEED / "paquete"
SEED_JSON = SEED / "reglas.json"


def huella(datos: bytes) -> str:
    return "sha256:" + hashlib.sha256(datos).hexdigest()


def lee_fijado(paquete: Path = PAQUETE) -> tuple[dict[str, Any], dict[str, Any]]:
    """(recorte, pin), comprobando que el recorte es exactamente el que el pin fija."""
    pin = json.loads((paquete / "PIN.json").read_text(encoding="utf-8"))
    crudo = (paquete / "recorte.json").read_bytes()
    if huella(crudo) != pin["sha256_recorte"]:
        raise ValueError("recorte.json no tiene la huella de PIN.json: se vendoriza tal cual, no se edita")
    recorte = json.loads(crudo)
    if recorte.get("version") != pin["version"]:
        raise ValueError(f"recorte {recorte.get('version')!r} y PIN {pin['version']!r} no son la misma version")
    dominios = sorted(d["clave"] for d in recorte["dominios"])
    if dominios != sorted(pin["dominios"]):
        raise ValueError("los dominios del recorte no son los que registra PIN.json")
    return recorte, pin


def desde_paquete(recorte: dict[str, Any], pin: dict[str, Any]) -> dict[str, Any]:
    """Recorte del paquete -> seed: el recorte entero, con su identidad en `_meta`."""
    return {
        "_meta": {
            "_ALTO": (
                "ALTO: ARTEFACTO AUTOGENERADO por seed/desde_paquete.py desde el paquete fijado. "
                "No se edita: se regenera."
            ),
            "descripcion": (
                f"GENERADO desde {pin['nombre']}@{pin['version']}, recorte de {len(pin['dominios'])} dominios "
                "(seed/paquete/PIN.json). No se edita a mano: las reglas se siembran en la fuente unica "
                "y aqui se sube el pin con seed/actualiza_paquete.py."
            ),
            "source_version": f"{pin['nombre']}@{pin['version']} {pin['sha256_recorte']}",
        },
        **recorte,
    }


def texto(seed: dict[str, Any]) -> str:
    return json.dumps(seed, ensure_ascii=False, indent=2) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="no escribe: falla si reglas.json no es el generado")
    args = ap.parse_args()
    try:
        recorte, pin = lee_fijado()
    except (ValueError, KeyError, OSError) as e:
        print(f"PAQUETE FIJADO: FALLO — {e}", file=sys.stderr)
        return 1
    generado = texto(desde_paquete(recorte, pin))
    if args.check:
        if not SEED_JSON.exists() or SEED_JSON.read_text(encoding="utf-8") != generado:
            print(
                "reglas.json NO es el generado del paquete fijado. No se edita a mano: la regla se siembra "
                "en la fuente unica y aqui se sube el pin (seed/actualiza_paquete.py).",
                file=sys.stderr,
            )
            return 1
        print(f"reglas.json = generado de {pin['nombre']}@{pin['version']} ({len(recorte['reglas'])} reglas)")
        return 0
    SEED_JSON.write_text(generado, encoding="utf-8")
    print(f"Escrito {SEED_JSON.name} desde {pin['nombre']}@{pin['version']} ({len(recorte['reglas'])} reglas)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
