#!/usr/bin/env python3
"""Un motor de mentira para las pruebas del servidor del pod: habla el mismo protocolo que
``wan.py`` y ``ltx.py`` y genera un video real con FFmpeg (``testsrc2``), sin GPU.

Argumentos (JSON): ``fps``, ``carga_s`` (lo que tarda en «cargar») y ``pesos`` (un archivo que lee
al cargar, para que la prueba vea que el motor recibe su ruta). Fallos sembrados por la descripción:
``#oom`` lanza un error de memoria y ``#muere`` termina el proceso a medio clip.
"""
import os
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comun  # noqa: E402


class OutOfMemoryError(RuntimeError):
    pass


def carga(a):
    with open(a["pesos"], encoding="utf-8") as f:
        f.read()
    print("cargando el motor simulado")  # va a stderr: el canal del protocolo no lo ve
    time.sleep(a.get("carga_s", 0))
    return a


def genera(a, p):
    if "#oom" in p["prompt"]:
        raise OutOfMemoryError("CUDA out of memory. Tried to allocate 20.00 GiB (simulado)")
    if "#muere" in p["prompt"]:
        with open(p["salida"], "wb") as f:
            f.write(b"un clip a medias")  # lo que deja un motor que cae escribiendo
        os._exit(9)
    cuadros = p["parametros"].get("cuadros", 25)
    dur = cuadros / float(a["fps"])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=%dx%d:rate=%s" % (p["ancho"], p["alto"], a["fps"]),
                    "-t", str(dur), "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", p["salida"]], check=True)
    time.sleep(a.get("genera_s", 0))
    return {"ancho": p["ancho"], "alto": p["alto"], "cuadros": cuadros, "fps": a["fps"], "imagen_bytes": os.path.getsize(p["imagen"])}


if __name__ == "__main__":
    sys.exit(comun.sirve(carga, genera))
