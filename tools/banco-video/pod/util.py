"""Lo que comparten el servidor del pod, su preparación y su muestreo (spec 018, TAR-11).

Solo biblioteca estándar: corre con el Python de la imagen, antes de que exista ningún entorno.
El vigilante (``vigilante.py``) no lo importa a propósito: se mantiene de un solo archivo, para
que nada de aquí pueda impedir que apague la GPU.
"""
import datetime
import hashlib
import json
import os
import threading
import time

BLOQUE = 8 * 1024 * 1024


def iso(t=None):
    t = time.time() if t is None else t
    return datetime.datetime.fromtimestamp(t, datetime.timezone.utc).isoformat().replace("+00:00", "Z")


def lee_json(ruta):
    try:
        with open(ruta, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def escribe_json(ruta, dato):
    """Escritura atómica: quien lea (el vigilante, otra petición) nunca ve un archivo a medias."""
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    tmp = "%s.%d.%d.tmp" % (ruta, os.getpid(), threading.get_ident())  # la preparación escribe desde dos hilos
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(dato, f, ensure_ascii=False)
    os.replace(tmp, ruta)


def sha256_archivo(ruta, al_avanzar=None):
    """La huella en el formato del banco (``sha256:<hex>``). ``al_avanzar`` se llama por bloque leído."""
    h = hashlib.sha256()
    with open(ruta, "rb") as f:
        while True:
            b = f.read(BLOQUE)
            if not b:
                break
            h.update(b)
            if al_avanzar:
                al_avanzar(len(b))
    return "sha256:" + h.hexdigest()


def sha256_bytes(b):
    return "sha256:" + hashlib.sha256(b).hexdigest()


def gitblob_archivo(ruta):
    """El identificador de blob de git (``gitblob:<sha1>``): lo que Hugging Face publica de los archivos
    que no van por LFS (configuraciones e índices), y que también se puede comprobar."""
    h = hashlib.sha1(b"blob %d\0" % os.path.getsize(ruta))  # noqa: S324 — es el formato de git, no una firma
    with open(ruta, "rb") as f:
        for b in iter(lambda: f.read(BLOQUE), b""):
            h.update(b)
    return "gitblob:" + h.hexdigest()


def actividad(dir_banco, en_curso):
    """Lo único que lee el vigilante: si hay un clip en curso y cuándo fue la última actividad real."""
    escribe_json(os.path.join(dir_banco, "actividad.json"), {"en_curso": bool(en_curso), "ultima": iso()})


def ram_gb():
    """La RAM que este contenedor puede usar, en GiB: el límite de su cgroup si lo tiene; si no, la de la máquina.
    ``BANCO_RAM_GB`` la fija (pruebas). ``None`` si no se puede leer."""
    if os.environ.get("BANCO_RAM_GB"):
        return float(os.environ["BANCO_RAM_GB"])
    for ruta in ("/sys/fs/cgroup/memory.max", "/sys/fs/cgroup/memory/memory.limit_in_bytes"):
        try:
            with open(ruta, encoding="utf-8") as f:
                v = f.read().strip()
        except OSError:
            continue
        if v.isdigit() and int(v) < 1 << 60:  # «max» o un número enorme: sin límite
            return int(v) / 2 ** 30
    try:
        with open("/proc/meminfo", encoding="utf-8") as f:
            for linea in f:
                if linea.startswith("MemTotal:"):
                    return int(linea.split()[1]) / 2 ** 20
    except OSError:
        pass
    return None


CODIGO = os.path.dirname(os.path.abspath(__file__))


def expande(valor, raiz):
    """``{raiz}`` (el volumen) y ``{banco}`` (este código) en un texto del plan; lo demás se deja igual."""
    return valor.replace("{raiz}", raiz).replace("{banco}", CODIGO) if isinstance(valor, str) else valor
