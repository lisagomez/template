#!/usr/bin/env python3
"""Vigilante del pod (spec 018, RF-23): apaga la GPU sin depender de quien la encendió.

Corre DENTRO del pod, como proceso aparte del servidor de inferencia. Lee solo la actividad que deja
el servidor del banco en ``$BANCO_DIR/actividad.json`` ({"en_curso": bool, "ultima": ISO}) y decide:

- sin clip en curso y sin actividad hace más de ``VIGILANTE_UMBRAL_S`` (600 s = 10 min): apagar;
- un clip "en curso" desde hace más de ``VIGILANTE_CLIP_MAX_S`` (45 min): se da por colgado, apagar;
- encendido más de ``VIGILANTE_VIDA_MAX_S`` (8 h): tope duro, apagar pase lo que pase;
- sin archivo de actividad legible: no sabe si hay clip, así que cuenta desde su propio arranque.

No le pregunta nada a esta máquina, al orquestador ni a la red de afuera: si se caen, decide igual.
Apaga con el ``runpodctl`` que RunPod preinstala en cada pod y su llave acotada al pod
(``RUNPOD_API_KEY``, ``RUNPOD_POD_ID``; docs pods/references/environment-variables): la llave del
laboratorio no viaja al pod. APAGAR, no terminar: terminar borraría el volumen con clips que quizá
no se trajeron todavía (lazo l-sincronizado).

Cada vuelta deja su latido en ``$BANCO_DIR/latido.json``; el servidor lo sirve en ``/salud`` y el
conductor exige un latido reciente antes del primer clip.

``--una-vez`` corre una sola vuelta (pruebas y arranque). ``VIGILANTE_AHORA`` (segundos epoch) fija el
reloj: solo para pruebas.
"""
import datetime
import json
import os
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


def vuelta():
    t = ahora()
    inicio = arranque(t)
    apagar, motivo = decide(t, lee_json("actividad.json"), inicio)
    latido = {"cuando": iso(t), "apagar": apagar, "motivo": motivo}
    if apagar:
        pod = os.environ.get("RUNPOD_POD_ID", "")
        latido["accion"] = apaga(pod) if pod else "NO SE PUDO APAGAR: falta RUNPOD_POD_ID"
    escribe_json("latido.json", latido)
    print(json.dumps(latido, ensure_ascii=False), flush=True)
    return apagar


def main():
    if "--una-vez" in sys.argv:
        vuelta()
        return
    while True:
        vuelta()
        time.sleep(PAUSA_S)


if __name__ == "__main__":
    main()
