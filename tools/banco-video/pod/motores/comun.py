"""El bucle de un trabajador de motor (spec 018, TAR-11). Corre en el entorno de SU motor.

El servidor del pod arranca un trabajador por motor y le habla por líneas JSON: el motor se carga
UNA vez y genera clip tras clip, así que cambiar de motor cuesta una carga y repetirlo no (por eso
`src/escenas.ts` alterna el orden de los abiertos entre escenas).

    argv[1]                 los argumentos del motor (JSON): rutas de código y de pesos
    → stdout  {"ok": true, "carga_s": n}              al terminar de cargar (o {"ok": false, "motivo"})
    ← stdin   {"op": "genera", "salida", "imagen", "prompt", "ancho", "alto", "semilla", "parametros"}
    → stdout  {"ok": true, "parametros": {...}}       los parámetros con que se generó de verdad
    ← stdin   {"op": "sale"}

Los motores escriben su registro en stdout. Para que no se mezcle con el protocolo, el canal es una
copia del stdout original y el stdout del proceso pasa a ser stderr (que el servidor guarda en
``logs/``). Un error de memoria se dice «no cabe» (caso límite de la spec, lo cuenta el informe).
"""
import json
import os
import sys
import time
import traceback


def _canal():
    fd = os.dup(1)
    os.dup2(2, 1)
    return os.fdopen(fd, "w", buffering=1, encoding="utf-8")


def _responde(canal, dato):
    canal.write(json.dumps(dato, ensure_ascii=False) + "\n")
    canal.flush()


def motivo_de(e):
    texto = "%s: %s" % (type(e).__name__, e)
    if "OutOfMemory" in type(e).__name__ or "out of memory" in str(e).lower():
        texto = "no cabe: " + texto
    return texto[:400]


def sirve(carga, genera):
    args = json.loads(sys.argv[1])
    canal = _canal()
    t0 = time.monotonic()
    try:
        motor = carga(args)
    except BaseException as e:  # noqa: BLE001 — también SystemExit de un argparse del motor
        traceback.print_exc()
        _responde(canal, {"ok": False, "motivo": "al cargar: " + motivo_de(e)})
        return 1
    _responde(canal, {"ok": True, "carga_s": round(time.monotonic() - t0, 3)})
    for linea in sys.stdin:
        pedido = json.loads(linea)
        if pedido.get("op") == "sale":
            break
        try:
            _responde(canal, {"ok": True, "parametros": genera(motor, pedido)})
        except BaseException as e:  # noqa: BLE001
            traceback.print_exc()
            _responde(canal, {"ok": False, "motivo": motivo_de(e)})
    return 0
