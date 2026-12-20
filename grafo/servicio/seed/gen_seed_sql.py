#!/usr/bin/env python3
"""gen_seed_sql.py: el gate de procedencia y 02-seed.sql, generados de reglas.json.

Gate de procedencia (regla de oro: ninguna afirmación sin fuente citada). Es el contrato de la casa
(`valida.py`, espejo de `validaConocimiento`) más dos chequeos que Hermes ya hacía y el contrato no:
- **vocabulario por dimensión** (RF-1): un veredicto que no está en el vocabulario de su dimensión no siembra.
  El enum global de Hermes rechazaba `escalar_al_experto` y `bloquea`, y aceptaba `deducible` en una regla
  regulatoria;
- toda regla con fuente_cita, fuente_url http(s) y vigente_desde, y `_meta.source_version` presente;
- todo tope o monto numérico con `parametros.verificar = true`;
- sin `_bajas`: retirar es cerrar `vigente_hasta` (RF-14);
- además, de Hermes: `vigente_hasta` no antes de `vigente_desde`, y un solo impacto por (categoría, régimen).

02-seed.sql siembra el esquema `conocimiento` de 01-schema.sql en UNA transacción. Upsert por clave natural y,
en cada regla sembrada, sus impactos se reescriben enteros. No borra reglas: una que ya no viene en el pin se
queda con su `source_version` vieja y el servicio declara la identidad «mixta». La bitácora no se toca.

Uso:
  python3 gen_seed_sql.py --check   # solo el gate, no escribe
  python3 gen_seed_sql.py           # gate y 02-seed.sql
"""

from __future__ import annotations

import argparse
import json
import sys
from collections.abc import Callable
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from contrato import Conocimiento
from valida import valida_conocimiento

AQUI = Path(__file__).resolve().parent
SEED_JSON = AQUI / "reglas.json"
SEED_SQL = AQUI / "02-seed.sql"


def sin_meta(seed: dict[str, object]) -> dict[str, object]:
    return {k: v for k, v in seed.items() if k != "_meta"}


def validar(seed: dict[str, object]) -> list[str]:
    errores: list[str] = []
    meta = seed.get("_meta")
    if not isinstance(meta, dict) or not str(meta.get("source_version", "")).strip():
        errores.append("_meta.source_version vacío (procedencia obligatoria)")
    v = valida_conocimiento(sin_meta(seed))
    errores += [f"{p.tipo} {p.clave}: {p.detalle}" for p in v.problemas]
    if v.conocimiento is not None:
        errores += _chequeos_de_hermes(v.conocimiento)
    return errores


def _chequeos_de_hermes(c: Conocimiento) -> list[str]:
    errores: list[str] = []
    for r in c.reglas:
        if r.vigente_hasta is not None and r.vigente_hasta < r.vigente_desde:
            errores.append(f"regla {r.clave}: vigente_hasta < vigente_desde")
        vistos: set[tuple[str | None, str]] = set()
        for i in r.impactos:
            llave = (i.categoria, i.regimen)
            if llave in vistos:
                errores.append(f"regla {r.clave}: impacto duplicado para (categoria, regimen)={llave}")
            vistos.add(llave)
    return errores


# --- Generación SQL ------------------------------------------------------------------------------------------


def lit(s: str) -> str:
    return "'" + s.replace("'", "''") + "'"


def jsonb(obj: object) -> str:
    return lit(json.dumps(obj, ensure_ascii=False)) + "::jsonb"


def arr(items: list[str]) -> str:
    return "array[" + ", ".join(lit(x) for x in items) + "]::text[]" if items else "'{}'::text[]"


def opt(v: object, envuelve: Callable[[object], str] = str) -> str:
    return "null" if v is None else envuelve(v)


def _fecha(v: object) -> str:
    return lit(str(v)) + "::date"


def _texto(v: object) -> str:
    return lit(str(v))


def _upsert(tabla: str, columnas: list[str], valores: list[str], clave: str) -> str:
    resto = ", ".join(f"{c} = excluded.{c}" for c in columnas if c != clave)
    return (
        f"insert into conocimiento.{tabla} ({', '.join(columnas)}) values\n"
        f"  ({', '.join(valores)})\n  on conflict ({clave}) do update set {resto};"
    )


def _catalogos(c: Conocimiento) -> list[str]:
    out = [
        _upsert("jurisdicciones", ["codigo", "nombre", "orden"], [lit(j.codigo), lit(j.nombre), str(n)], "codigo")
        for n, j in enumerate(c.jurisdicciones)
    ]
    for n, d in enumerate(c.dimensiones):
        valores = [lit(d.codigo), lit(d.nombre), arr(d.vocabulario), opt(d.frases, jsonb), str(n)]
        out.append(_upsert("dimensiones", ["codigo", "nombre", "vocabulario", "frases", "orden"], valores, "codigo"))
    for n, k in enumerate(c.categorias):
        valores = [lit(k.clave), lit(k.nombre), opt(k.descripcion, _texto), arr(k.keywords), arr(k.exclusiones), str(n)]
        columnas = ["clave", "nombre", "descripcion", "keywords", "exclusiones", "orden"]
        out.append(_upsert("categorias", columnas, valores, "clave"))
    for n, dom in enumerate(c.dominios):
        valores = [
            lit(dom.clave),
            lit(dom.nombre),
            lit(dom.jurisdiccion),
            lit(dom.dimension),
            lit(dom.cita),
            _fecha(dom.corte),
            lit(dom.procedencia),
            arr(dom.categorias),
            str(n),
        ]
        columnas = [
            "clave",
            "nombre",
            "jurisdiccion",
            "dimension",
            "cita",
            "corte",
            "procedencia",
            "categorias",
            "orden",
        ]
        out.append(_upsert("dominios", columnas, valores, "clave"))
    return out


def _reglas(c: Conocimiento, source_version: str) -> list[str]:
    columnas = [
        "clave",
        "jurisdiccion",
        "dimension",
        "titulo",
        "texto_resumen",
        "fuente_cita",
        "fuente_url",
        "source_version",
        "vigente_desde",
        "vigente_hasta",
        "reemplaza",
        "orden",
    ]
    out = []
    for n, r in enumerate(c.reglas):
        valores = [
            lit(r.clave),
            lit(r.jurisdiccion),
            lit(r.dimension),
            lit(r.titulo),
            lit(r.texto_resumen),
            lit(r.fuente_cita),
            lit(r.fuente_url),
            lit(source_version),
            _fecha(r.vigente_desde),
            opt(r.vigente_hasta, _fecha),
            opt(r.reemplaza, _texto),
            str(n),
        ]
        out.append(_upsert("reglas", columnas, valores, "clave"))
    return out


def _impactos(c: Conocimiento) -> list[str]:
    claves = [r.clave for r in c.reglas]
    # Literales escapados por `lit`/`arr` desde el seed validado: no es entrada de usuario.
    out = [f"delete from conocimiento.impactos where regla = any ({arr(claves)});"]  # noqa: S608
    filas = []
    for r in c.reglas:
        for n, i in enumerate(r.impactos):
            clave = (lit(r.clave), str(n), opt(i.categoria, _texto), lit(i.regimen), opt(i.veredicto_base, _texto))
            numeros = (opt(i.tope_monto), opt(i.tope_pct))
            listas = (jsonb(i.requisitos), jsonb(i.banderas), jsonb(i.parametros))
            filas.append(f"  ({', '.join((*clave, *numeros, *listas))})")
    out.append(
        "insert into conocimiento.impactos (regla, posicion, categoria, regimen, veredicto_base,\n"
        "  tope_monto, tope_pct, requisitos, banderas, parametros) values\n" + ",\n".join(filas) + ";"
    )
    return out


def generar_sql(seed: dict[str, object]) -> str:
    meta = seed["_meta"]
    assert isinstance(meta, dict)
    source_version = str(meta["source_version"])
    c = Conocimiento.model_validate(sin_meta(seed))
    paquete = _upsert(
        "paquete",
        ["unico", "version", "procedencia", "source_version"],
        ["true", lit(c.version), lit(c.procedencia), lit(source_version)],
        "unico",
    )
    partes = [
        "-- ALTO: ARTEFACTO AUTOGENERADO por gen_seed_sql.py desde reglas.json. No se edita: se regenera.",
        f"-- source_version: {source_version}",
        "-- Una transacción: o entra el pin entero o no entra nada. No borra reglas ni toca la bitácora.",
        "begin;",
        paquete,
        *_catalogos(c),
        *_reglas(c, source_version),
        *_impactos(c),
        "commit;",
    ]
    return "\n".join(partes) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="solo el gate, no escribe SQL")
    ap.add_argument("--comprueba", action="store_true", help="no escribe: falla si 02-seed.sql no es el regenerado")
    ap.add_argument("--json", type=Path, default=SEED_JSON)
    ap.add_argument("--out", type=Path, default=SEED_SQL)
    args = ap.parse_args()

    seed = json.loads(args.json.read_text(encoding="utf-8"))
    errores = validar(seed)
    if errores:
        print(f"GATE DE PROCEDENCIA: FALLO ({len(errores)} errores)", file=sys.stderr)
        for msg in errores:
            print(f"  - {msg}", file=sys.stderr)
        return 1
    reglas = seed.get("reglas", [])
    n_imp = sum(len(r.get("impactos", [])) for r in reglas)
    n_cat = len(seed.get("categorias", []))
    print(f"GATE DE PROCEDENCIA: OK — {len(reglas)} reglas, {n_imp} impactos, {n_cat} categorías")
    if args.check:
        return 0
    if args.comprueba:
        if not args.out.exists() or args.out.read_text(encoding="utf-8") != generar_sql(seed):
            print(f"{args.out.name} NO es el regenerado de reglas.json: no se edita, se regenera.", file=sys.stderr)
            return 1
        print(f"{args.out.name} = regenerado de reglas.json")
        return 0
    args.out.write_text(generar_sql(seed), encoding="utf-8")
    print(f"Escrito {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
