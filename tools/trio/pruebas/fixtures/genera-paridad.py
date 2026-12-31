#!/usr/bin/env python3
"""Genera paridad-contrato.json leyendo contrato.py de hermes-os-a2a. Solo lectura.

No corre en las pruebas: el fixture queda versionado y las pruebas lo comparan con la version en TypeScript.
`sys.dont_write_bytecode` evita dejar __pycache__ del lado de Hermes.

Uso: python3 tools/trio/pruebas/fixtures/genera-paridad.py <ruta a businessos/trio-contrato>
"""
import json
import pathlib
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, sys.argv[1])
import contrato as c  # noqa: E402

TAREA = {
    "task_id": "rec-2026-0042",
    "objetivo": "Auth email+password y Google OAuth, con profiles y RLS",
    "contexto": {"repo": "recetas"},
    "criterios_aceptacion": ["build verde", "login probado"],
    "limites": {"intentos_max": 3, "modelo_pref": "sonnet"},
}
RESULTADO = {
    "task_id": "rec-2026-0042",
    "worktree": "worktree/rec-2026-0042",
    "diff": "--- a/x\n+++ b/x\n",
    "archivos": ["app/x.ts"],
    "artefactos": {"build": "ok"},
    "notas": "listo",
}
GATE_OK = {"regla": "compila", "estado": "paso", "evidencia": "exit 0"}
GATE_MAL = {"regla": "tests", "estado": "fallo", "evidencia": "falla"}
HALLAZGO = {"regla": "tests", "evidencia": "falla", "archivo": "app/x.ts"}
RECHAZO = {"task_id": "rec-2026-0042", "veredicto": "rechazado", "gates": [GATE_OK, GATE_MAL], "hallazgos": [HALLAZGO]}
APROBADO = {"task_id": "rec-2026-0042", "veredicto": "aprobado", "gates": [GATE_OK]}


def con(base, **cambios):
    return {**base, **cambios}


def sin(base, clave):
    return {k: v for k, v in base.items() if k != clave}


CASOS_TAREA = [
    TAREA,
    con(TAREA, limites={}),
    sin(TAREA, "limites"),
    sin(TAREA, "contexto"),
    con(TAREA, limites={"intentos_max": 3.0}),
    con(TAREA, limites={"intentos_max": 2.5}),
    con(TAREA, limites={"intentos_max": 0}),
    con(TAREA, limites={"intentos_max": True}),
    con(TAREA, limites={"intentos_max": "3"}),
    con(TAREA, limites={"modelo_pref": "  "}),
    con(TAREA, task_id="../evil"),
    con(TAREA, task_id=""),
    con(TAREA, task_id="a" * 64),
    con(TAREA, task_id="a" * 65),
    con(TAREA, task_id="-empieza-mal"),
    con(TAREA, task_id=7),
    con(TAREA, objetivo="  "),
    con(TAREA, objetivo="  con espacios  "),
    con(TAREA, criterios_aceptacion=[]),
    con(TAREA, criterios_aceptacion=None),
    con(TAREA, criterios_aceptacion=["bien", "  "]),
    con(TAREA, departamento="finanzas"),
    con(TAREA, departamento="adquisicion"),
    con(TAREA, contexto="no es objeto"),
    con(TAREA, observaciones=["corrige esto"]),
    con(TAREA, observaciones=[""]),
    con(TAREA, clasificacion={"eje_dei": "desarrollo", "vendible": True}),
    con(TAREA, clasificacion={"eje_dei": "operacion", "vendible": True}),
    con(TAREA, clasificacion={"eje_dei": "inventado"}),
    con(TAREA, clasificacion={"vendible": "si"}),
    con(TAREA, clasificacion="no es objeto"),
    "no es objeto",
    None,
]
CASOS_RESULTADO = [
    RESULTADO,
    sin(RESULTADO, "diff"),
    sin(RESULTADO, "archivos"),
    con(RESULTADO, departamento="adquisicion"),
    con(RESULTADO, departamento="finanzas"),
    con(RESULTADO, worktree="../fuera"),
    con(RESULTADO, worktree="  "),
    con(RESULTADO, worktree=" worktree/x "),
    sin(RESULTADO, "worktree"),
    con(RESULTADO, task_id="../evil"),
    con(RESULTADO, diff=3),
    con(RESULTADO, archivos=["a", ""]),
    con(RESULTADO, artefactos="afirmacion"),
    con(RESULTADO, notas=3),
    [],
]
CASOS_VEREDICTO = [
    RECHAZO,
    APROBADO,
    con(RECHAZO, hallazgos=[]),
    sin(RECHAZO, "hallazgos"),
    con(APROBADO, gates=[GATE_OK, GATE_MAL]),
    con(APROBADO, gates=[GATE_OK, {"regla": "x", "estado": "no_ejecutable", "evidencia": "no corrio"}]),
    con(APROBADO, gates=[]),
    sin(APROBADO, "gates"),
    con(APROBADO, veredicto="tal vez"),
    con(APROBADO, gates=[{"regla": "x", "estado": "paso", "evidencia": "  "}]),
    con(APROBADO, gates=[{"regla": " ", "estado": "paso", "evidencia": "e"}]),
    con(APROBADO, gates=[{"regla": "x", "estado": "inventado", "evidencia": "e"}]),
    con(RECHAZO, hallazgos=[{"regla": "x", "evidencia": "  "}]),
    con(RECHAZO, hallazgos=[{"regla": "x"}]),
    con(RECHAZO, hallazgos=[{"regla": "x", "evidencia": "e", "archivo": 3}]),
    con(RECHAZO, hallazgos=[{"regla": "x", "evidencia": "e", "archivo": None}]),
    con(RECHAZO, task_id="../evil"),
    "no es objeto",
]


def sub(task_id, depende_de=None, alcance=None, **extra):
    """Una sub-tarea minima del PLAN del enjambre (fase 7): TAREA + depende_de + alcance."""
    d = {"task_id": task_id, "objetivo": f"hacer {task_id}", "criterios_aceptacion": ["build verde"]}
    if depende_de is not None:
        d["depende_de"] = depende_de
    if alcance is not None:
        d["alcance"] = alcance
    return {**d, **extra}


CASOS_PLAN = [
    {"sub_tareas": [sub("auth-google", alcance=["app/auth/**"]), sub("emails-bienvenida", alcance=["app/emails/**"]),
                    sub("perfil-editable", depende_de=["auth-google"], alcance=["app/perfil/**"])]},
    {"sub_tareas": [sub("a")]},
    {"sub_tareas": [sub("c", depende_de=["b"]), sub("b", depende_de=["a"]), sub("a")]},
    {"sub_tareas": [sub("z"), sub("y"), sub("x", depende_de=["z", "y"])]},
    {"sub_tareas": [sub("x", alcance=["app/core/**"]), sub("y", alcance=["app/core/db.ts"])]},
    {"sub_tareas": [sub("x", alcance=["app/core/**"]), sub("y", depende_de=["x"], alcance=["app/core/db.ts"])]},
    {"sub_tareas": [sub("x", alcance=["src/*.ts"]), sub("y", alcance=["src/a.ts"])]},
    {"sub_tareas": [sub("x", alcance=["src/a?.ts"]), sub("y", alcance=["src/ab.ts"])]},
    {"sub_tareas": [sub("x", alcance=["src/[ab].ts"]), sub("y", alcance=["src/b.ts"])]},
    {"sub_tareas": [sub("x", alcance=["src/[!ab].ts"]), sub("y", alcance=["lib/c.ts"])]},
    {"sub_tareas": [sub("x", alcance=["docs/"]), sub("y", alcance=["docs/a.md"]), sub("w", alcance=["lib/"])]},
    {"sub_tareas": [sub("x", alcance=["a/b", "c/d"]), sub("y", alcance=["a/c", "c/d"])]},
    {"sub_tareas": [sub("x", alcance=["*"]), sub("y", alcance=["cualquier/cosa"])]},
    {"sub_tareas": [sub("x", alcance=["a/[b"]), sub("y", alcance=["a/[b"])]},
    {"sub_tareas": [sub("a", depende_de=["b"]), sub("b", depende_de=["a"])]},
    {"sub_tareas": [sub("a", depende_de=["b"]), sub("b", depende_de=["c"]), sub("c", depende_de=["a"])]},
    {"sub_tareas": [sub("a", depende_de=["fantasma"])]},
    {"sub_tareas": [sub("a", depende_de=["a"])]},
    {"sub_tareas": [sub("a"), sub("a")]},
    {"sub_tareas": []},
    {"sub_tareas": None},
    {},
    [sub("a")],
    "no es objeto",
    None,
    {"sub_tareas": [sub("../evil")]},
    {"sub_tareas": [{"task_id": "a", "objetivo": "x", "criterios_aceptacion": []}]},
    {"sub_tareas": [sub("a", depende_de=[1, 2])]},
    {"sub_tareas": [sub("a", depende_de="b")]},
    {"sub_tareas": [sub("a", depende_de=["  "])]},
    {"sub_tareas": [{**sub("a"), "depende_de": None}]},
    {"sub_tareas": [sub("a", alcance="app/**")]},
    {"sub_tareas": [sub("a", alcance=[""])]},
    {"sub_tareas": [sub("a", limites={"intentos_max": 2, "clase": "busqueda-y-exploracion"})]},
    {"sub_tareas": [sub("a", departamento="finanzas")]},
    {"sub_tareas": ["no es objeto"]},
]


def caso(funcion, validador, entrada):
    try:
        return {"funcion": funcion, "entrada": entrada, "valido": True, "salida": validador(entrada)}
    except Exception as exc:  # noqa: BLE001 — cualquier excepcion es un payload invalido
        return {"funcion": funcion, "entrada": entrada, "valido": False, "error": str(exc)}


salida = {
    "origen": "hermes-os-a2a@97d9f9e businessos/trio-contrato/contrato.py",
    "departamentos": list(c.DEPARTAMENTOS),
    "estados": list(c.ESTADOS),
    "veredictos": list(c.VEREDICTOS),
    "gate_estados": list(c.GATE_ESTADOS),
    "transiciones": [
        {"desde": d, "hacia": h, "valida": c.transicion_valida(d, h)} for d in c.ESTADOS for h in c.ESTADOS
    ],
    "casos": [caso("tarea", c.validar_tarea, e) for e in CASOS_TAREA]
    + [caso("resultado", c.validar_resultado, e) for e in CASOS_RESULTADO]
    + [caso("veredicto", c.validar_veredicto, e) for e in CASOS_VEREDICTO]
    + [caso("plan", c.validar_plan, e) for e in CASOS_PLAN],
}
destino = pathlib.Path(__file__).with_name("paridad-contrato.json")
destino.write_text(json.dumps(salida, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(salida['casos'])} casos y {len(salida['transiciones'])} transiciones en {destino.name}")
