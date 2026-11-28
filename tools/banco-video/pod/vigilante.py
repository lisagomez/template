#!/usr/bin/env python3
"""Vigilante del pod (spec 018, RF-23): apaga la GPU sin depender de quien la encendió.

Corre DENTRO del pod, como proceso aparte del servidor de inferencia. Lee solo la actividad que deja
el servidor del banco en ``$BANCO_DIR/actividad.json`` ({"en_curso": bool, "ultima": ISO}) y decide:

- sin clip en curso y sin actividad hace más de ``VIGILANTE_UMBRAL_S`` (600 s = 10 min): apagar;
- un clip "en curso" sin actividad desde hace más de ``VIGILANTE_CLIP_MAX_S`` (45 min): se da por colgado, apagar.
  El servidor marca actividad al encargarse el clip y otra vez cuando el motor termina de cargar, así que la carga
  y la generación tienen 45 min cada una (decisión del laboratorio del 2026-11-28, TAR-13);
- encendido más de ``VIGILANTE_VIDA_MAX_S`` (8 h): tope duro, apagar pase lo que pase;
- sin archivo de actividad legible: no sabe si hay clip, así que cuenta desde su propio arranque.

No le pregunta nada a esta máquina, al orquestador ni a la red de afuera: si se caen, decide igual.
Apaga con el ``runpodctl`` que RunPod preinstala en cada pod y su llave acotada al pod
(``RUNPOD_API_KEY``, ``RUNPOD_POD_ID``; docs pods/references/environment-variables): la llave del
laboratorio no viaja al pod. APAGAR, no terminar: terminar borraría el volumen con clips que quizá
no se trajeron todavía (lazo l-sincronizado).

Cada vuelta deja su latido en ``$BANCO_DIR/latido.json``; el servidor lo sirve en ``/salud`` y el
conductor exige un latido reciente antes del primer clip. Cada vuelta también va a la salida, una línea
JSON; antes de apagar, otra con ``apagando``. El arranque la manda al registro del contenedor, que RunPod
guarda y la API sirve (``GET /v2/pods/{id}/logs``): así queda escrito quién apagó, aunque el pod no vuelva.

Al arrancar (en bucle) se sonda a sí mismo, una vez: ¿está ``runpodctl``, está el id del pod, trae RunPod
la llave acotada? La sonda va en cada latido, y el servidor no prepara nada (no baja un peso) si dice que
este vigilante no podría apagar. La llave se dice presente y su largo; nunca su valor.

``--una-vez`` corre una sola vuelta (pruebas y arranque); ``--sonda`` imprime solo la sonda.
``VIGILANTE_AHORA`` (segundos epoch) fija el reloj: solo para pruebas.
"""
import datetime
import json
import os
import shutil
import subprocess
import sys
import time

DIR = os.environ.get("BANCO_DIR", "/workspace/.banco")
UMBRAL_S = int(os.environ.get("VIGILANTE_UMBRAL_S", "600"))
CLIP_MAX_S = int(os.environ.get("VIGILANTE_CLIP_MAX_S", "2700"))
VIDA_MAX_S = int(os.environ.get("VIGILANTE_VIDA_MAX_S", "28800"))
PAUSA_S = int(os.environ.get("VIGILANTE_PAUSA_S", "30"))


def ahora():
    fijo = os.environ.get("VIGILANTE_AHORA")
    return float(fijo) if fijo else time.time()


def iso(t):
    return datetime.datetime.fromtimestamp(t, datetime.timezone.utc).isoformat().replace("+00:00", "Z")


def de_iso(s):
    return datetime.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()


def lee_json(nombre):
    try:
        with open(os.path.join(DIR, nombre), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def escribe_json(nombre, dato):
    os.makedirs(DIR, exist_ok=True)
    tmp = os.path.join(DIR, nombre + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(dato, f)
    os.replace(tmp, os.path.join(DIR, nombre))


def arranque(t):
    previo = lee_json("arranque.json")
    if previo and "cuando" in previo:
        return de_iso(previo["cuando"])
    escribe_json("arranque.json", {"cuando": iso(t)})
    return t


def decide(t, actividad, desde_arranque):
    """Devuelve (apagar, motivo). Pura: la prueban sin pod."""
    if t - desde_arranque > VIDA_MAX_S:
        return True, "vida máxima de %d s alcanzada" % VIDA_MAX_S
    if not actividad or "ultima" not in actividad:
        quieta = t - desde_arranque
        return (quieta > UMBRAL_S, "sin actividad legible desde el arranque (%d s)" % quieta)
    ultima = de_iso(actividad["ultima"])
    if actividad.get("en_curso"):
        return (t - ultima > CLIP_MAX_S, "clip en curso hace %d s" % (t - ultima))
    return (t - ultima > UMBRAL_S, "sin clip en curso hace %d s" % (t - ultima))


def apaga(pod):
    """runpodctl v3 (`pod stop`); si no, la sintaxis anterior (`stop pod`). Devuelve lo que pasó."""
    for args in (["runpodctl", "pod", "stop", pod], ["runpodctl", "stop", "pod", pod]):
        try:
            r = subprocess.run(args, capture_output=True, text=True, timeout=60)
        except (OSError, subprocess.TimeoutExpired) as e:
            ultimo = "%s: %s" % (" ".join(args[:3]), e)
            continue
        if r.returncode == 0:
            return "apagado con «%s»" % " ".join(args[:3])
        ultimo = "%s → código %d" % (" ".join(args[:3]), r.returncode)
    return "NO SE PUDO APAGAR: " + ultimo


def sonda():
    """¿Podría apagar este pod? Lo indispensable decide (``runpodctl`` y el id del pod); la llave y la versión se
    informan. Que apaga de verdad lo mostró el simulacro con esta misma imagen (TAR-12): esto vigila que siga así."""
    ruta = shutil.which("runpodctl")
    version = None
    if ruta:
        try:
            r = subprocess.run([ruta, "version"], capture_output=True, text=True, timeout=10)
            version = (r.stdout or r.stderr).strip().splitlines()[0][:80] if (r.stdout or r.stderr).strip() else None
        except (OSError, subprocess.TimeoutExpired):
            version = None
    llave = os.environ.get("RUNPOD_API_KEY", "")
    falta = [n for n, ok in (("runpodctl", ruta), ("RUNPOD_POD_ID", os.environ.get("RUNPOD_POD_ID"))) if not ok]
    return {"ok": not falta, "falta": falta, "runpodctl": ruta, "version": version,
            "llave": ("presente (%d caracteres)" % len(llave)) if llave else "ausente"}


SONDA = None  # la de este arranque; en --una-vez no se sonda (no llama a nada que no sea apagar)


def vuelta():
    t = ahora()
    inicio = arranque(t)
    apagar, motivo = decide(t, lee_json("actividad.json"), inicio)
    latido = {"cuando": iso(t), "apagar": apagar, "motivo": motivo}
    if SONDA is not None:
        latido["sonda"] = SONDA
    if apagar:
        # antes de llamar: si el contenedor muere durante la llamada, el registro ya dice quién apagó y por qué
        print(json.dumps({"cuando": iso(t), "apagando": motivo}, ensure_ascii=False), flush=True)
        pod = os.environ.get("RUNPOD_POD_ID", "")
        latido["accion"] = apaga(pod) if pod else "NO SE PUDO APAGAR: falta RUNPOD_POD_ID"
    escribe_json("latido.json", latido)
    print(json.dumps(latido, ensure_ascii=False), flush=True)
    return apagar


def main():
    global SONDA
    if "--sonda" in sys.argv:
        print(json.dumps(sonda(), ensure_ascii=False), flush=True)
        return
    if "--una-vez" in sys.argv:
        vuelta()
        return
    SONDA = sonda()
    while True:
        vuelta()
        time.sleep(PAUSA_S)


if __name__ == "__main__":
    main()
