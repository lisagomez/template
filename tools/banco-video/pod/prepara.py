"""La preparación del pod (spec 018, TAR-11): código fijado, entornos, pesos y sus huellas (RF-10).

Corre los pasos del plan (``pod.json``, sección ``preparacion``) en orden, y ninguno se rodea:

- ``git``: clona y deja el árbol en el commit exacto; si ``HEAD`` no es ese commit, falla.
- ``archivo``: baja un archivo (una rueda, por ejemplo) y comprueba su SHA-256 antes de usarlo.
- ``orden``: un programa con sus argumentos, sin shell. ``hecho`` marca que ya corrió, para que un
  pod que se reinicia no repita lo que terminó.
- ``pesos``: baja los pesos de un motor en su revisión exacta.

Un paso con ``en_paralelo`` arranca en su propio hilo y la preparación sigue con el siguiente (alternativa 2 del
mapa de la corrida, TAR-13: los pesos bajan mientras se instalan los entornos). Si falla, la preparación se detiene
en el paso siguiente o al esperarlo; las huellas se miden cuando todos terminaron.

Después mide la SHA-256 de **cada** archivo de pesos y la compara con la que publica Hugging Face
para esa revisión (la de LFS; en los archivos pequeños, su blob de git): si una no coincide, el pod
no se da por listo. Lo medido queda en
``pesos.json`` y no se vuelve a leer si el archivo no cambió (tamaño y fecha).

La actividad (lo que lee el vigilante) se refresca solo cuando hay **progreso real**: crece el disco
o crece el registro del paso. Un paso colgado deja de latir y el vigilante apaga la GPU a los 10 min.

El token de Hugging Face (D-3) llega solo a los pasos marcados ``token``: ni a los demás pasos ni a
los motores.
"""
import os
import shutil
import subprocess
import threading
import time
import urllib.request

import util

PAUSA_S = float(os.environ.get("BANCO_PREPARA_PAUSA_S", "15"))


class FalloPreparacion(Exception):
    pass


class Contexto:
    def __init__(self, plan, raiz, dir_banco, token, latir):
        self.plan, self.raiz, self.dir, self.token, self.latir = plan, raiz, dir_banco, token, latir
        self.logs = os.path.join(dir_banco, "logs")
        os.makedirs(self.logs, exist_ok=True)

    def entorno(self, con_token):
        env = dict(os.environ)
        env.pop("HF_TOKEN", None)
        cache = os.path.join(self.raiz, ".cache")
        env.update({"HF_HOME": cache + "/hf", "UV_CACHE_DIR": cache + "/uv", "HF_HUB_DISABLE_TELEMETRY": "1",
                    "HF_XET_CHUNK_CACHE_SIZE_BYTES": "0", "PIP_DISABLE_PIP_VERSION_CHECK": "1"})
        if con_token:
            if not self.token:
                raise FalloPreparacion("este paso necesita el token de Hugging Face (D-3) y el pod no lo recibió")
            env["HF_TOKEN"] = self.token
        return env

    def progreso(self, log):
        return shutil.disk_usage(self.raiz).used, os.path.getsize(log) if os.path.exists(log) else 0

    def ejecuta(self, nombre, argv, cwd=None, con_token=False, plazo_s=3600):
        log = os.path.join(self.logs, nombre + ".log")
        with open(log, "ab") as salida:
            p = subprocess.Popen(argv, cwd=cwd, env=self.entorno(con_token), stdout=salida, stderr=subprocess.STDOUT)
            inicio, previo = time.monotonic(), self.progreso(log)
            while True:
                try:
                    codigo = p.wait(timeout=PAUSA_S)
                    break
                except subprocess.TimeoutExpired:
                    pass
                ahora = self.progreso(log)
                if ahora != previo:
                    self.latir()
                    previo = ahora
                if time.monotonic() - inicio > plazo_s:
                    p.kill()
                    p.wait()
                    raise FalloPreparacion("%s no terminó en %d s" % (nombre, plazo_s))
        self.latir()
        if codigo != 0:
            raise FalloPreparacion("%s salió con %d (registro: logs/%s.log)" % (nombre, codigo, nombre))


def _cabeza(dir_git):
    r = subprocess.run(["git", "-C", dir_git, "rev-parse", "HEAD"], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else None


def paso_git(c, p):
    destino, commit = util.expande(p["dir"], c.raiz), p["commit"]
    if _cabeza(destino) == commit:
        return "ya estaba en %s" % commit[:12]
    shutil.rmtree(destino, ignore_errors=True)
    c.ejecuta(p["id"], ["git", "clone", "--no-checkout", p["url"], destino], plazo_s=p.get("plazo_s", 1800))
    c.ejecuta(p["id"], ["git", "-C", destino, "checkout", "--detach", commit], plazo_s=600)
    if _cabeza(destino) != commit:
        raise FalloPreparacion("%s: HEAD no es %s" % (p["id"], commit))
    return "en %s" % commit[:12]


def paso_archivo(c, p):
    destino, esperada = util.expande(p["destino"], c.raiz), p["sha256"]
    if os.path.exists(destino) and util.sha256_archivo(destino) == esperada:
        return "ya estaba"
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    tmp, bajados = destino + ".parcial", [0]

    def avanza(n):
        bajados[0] += n
        if bajados[0] >= 256 * 1024 * 1024:
            bajados[0] = 0
            c.latir()

    with urllib.request.urlopen(p["url"], timeout=120) as r, open(tmp, "wb") as f:
        shutil.copyfileobj(_Contador(r, avanza), f, util.BLOQUE)
    medida = util.sha256_archivo(tmp)
    if medida != esperada:
        os.remove(tmp)
        raise FalloPreparacion("%s: la huella no coincide (esperada %s, medida %s)" % (p["id"], esperada, medida))
    os.replace(tmp, destino)
    return "verificado"


class _Contador:
    def __init__(self, r, avanza):
        self.r, self.avanza = r, avanza

    def read(self, n=-1):
        b = self.r.read(n)
        self.avanza(len(b))
        return b


def paso_orden(c, p):
    hecho = util.expande(p.get("hecho"), c.raiz)
    if hecho and os.path.exists(hecho):
        return "ya estaba"
    argv = [util.expande(a, c.raiz) for a in p["argv"]]
    c.ejecuta(p["id"], argv, cwd=util.expande(p.get("cwd"), c.raiz), con_token=bool(p.get("token")), plazo_s=p.get("plazo_s", 3600))
    if hecho:
        os.makedirs(os.path.dirname(hecho), exist_ok=True)
        open(hecho, "w").close()
    return "hecho"


def dir_pesos(raiz, motor):
    return os.path.join(raiz, "pesos", motor)


def paso_pesos(c, p):
    motor = p["motor"]
    pesos = c.plan["motores"][motor]["pesos"]
    if _vigentes(c, motor, pesos, _previas(c)) is not None:
        return "ya estaban, con su huella medida"
    expande = lambda a: util.expande(a, c.raiz).replace("{pesos}", dir_pesos(c.raiz, motor))  # noqa: E731
    c.ejecuta(p["id"], [expande(a) for a in pesos["descarga"]], con_token=bool(pesos.get("token")), plazo_s=p.get("plazo_s", 5400))
    return "bajados"


def _previas(c):
    """Lo medido en una preparación anterior de este mismo pod (un reinicio no vuelve a leer 190 GB)."""
    return {e["ruta"]: e for e in util.lee_json(os.path.join(c.dir, "pesos.json")) or []}


def _vigentes(c, motor, pesos, previas):
    """Las entradas de este motor si todas siguen en disco sin cambios; si no, ``None``."""
    salida = []
    for rel in pesos["archivos"]:
        e = previas.get("pesos/%s/%s" % (motor, rel))
        ruta = os.path.join(dir_pesos(c.raiz, motor), rel)
        if not e or not os.path.exists(ruta):
            return None
        st = os.stat(ruta)
        if (st.st_size, st.st_mtime_ns) != (e["bytes"], e["mtime_ns"]):
            return None
        salida.append(e)
    return salida


def _mide(c, motor, rel, esperada):
    ruta = os.path.join(dir_pesos(c.raiz, motor), rel)
    if not os.path.exists(ruta):
        raise FalloPreparacion("RF-10: falta %s/%s después de bajarlo" % (motor, rel))
    leidos = [0]

    def avanza(n):
        leidos[0] += n
        if leidos[0] >= 1024 * 1024 * 1024:
            leidos[0] = 0
            c.latir()

    medida = util.sha256_archivo(ruta, avanza)
    comparada = util.gitblob_archivo(ruta) if (esperada or "").startswith("gitblob:") else medida
    if esperada and comparada != esperada:
        raise FalloPreparacion("RF-10: %s/%s no coincide con su revisión (esperada %s, medida %s)" % (motor, rel, esperada, comparada))
    st = os.stat(ruta)
    return {"ruta": "pesos/%s/%s" % (motor, rel), "sha256": medida, "esperada": esperada, "bytes": st.st_size, "mtime_ns": st.st_mtime_ns}


def verifica_pesos(c):
    """RF-10: la SHA-256 de cada archivo de pesos, medida aquí y comparada con la publicada."""
    entradas, previas = [], _previas(c)
    for motor, m in c.plan["motores"].items():
        vigentes = _vigentes(c, motor, m["pesos"], previas)
        entradas += vigentes if vigentes is not None else [_mide(c, motor, rel, esp) for rel, esp in m["pesos"]["archivos"].items()]
        util.escribe_json(os.path.join(c.dir, "pesos.json"), entradas)
    return entradas


def inventario(c):
    """Lo que quedó instalado en cada entorno (RF-10: la versión del programa que corre el motor)."""
    salida = {}
    for motor, m in c.plan["motores"].items():
        t = m["trabajador"]
        argv = [util.expande(a, c.raiz).replace("{python}", util.expande(t["python"], c.raiz)) for a in c.plan["inventario"]]
        r = subprocess.run(argv, capture_output=True, text=True, env=c.entorno(False), timeout=300)
        bloqueo = util.expande(t.get("bloqueo"), c.raiz)
        salida[motor] = {
            "paquetes": r.stdout.split() if r.returncode == 0 else None,
            "bloqueo": util.sha256_archivo(bloqueo) if bloqueo and os.path.exists(bloqueo) else None,
        }
    return salida


PASOS = {"git": paso_git, "archivo": paso_archivo, "orden": paso_orden, "pesos": paso_pesos}


def _en_paralelo(c, p, al_paso):
    """Corre el paso en un hilo. Lo que lance queda en la caja y se relanza en el hilo de la preparación."""
    caja = {}

    def paso():
        try:
            al_paso(p["id"], PASOS[p["tipo"]](c, p))
        except Exception as e:  # noqa: BLE001 — se relanza en _revisa
            caja["error"] = e

    hilo = threading.Thread(target=paso, name="paso-" + p["id"], daemon=True)
    hilo.start()
    return p, hilo, caja


def _revisa(fondo):
    for p, _, caja in fondo:
        if "error" in caja:
            raise FalloPreparacion("%s (en paralelo): %s" % (p["id"], caja["error"]))


def corre(plan, raiz, dir_banco, token, latir, al_paso=lambda paso, resultado: None):
    c = Contexto(plan, raiz, dir_banco, token, latir)
    fondo = []
    for p in plan["preparacion"]:
        _revisa(fondo)
        al_paso(p["id"], "en curso")
        if p.get("en_paralelo"):
            fondo.append(_en_paralelo(c, p, al_paso))
        else:
            al_paso(p["id"], PASOS[p["tipo"]](c, p))
    for _, hilo, _ in fondo:
        hilo.join()
    _revisa(fondo)
    al_paso("huellas", "en curso")
    pesos = verifica_pesos(c)
    al_paso("huellas", "%d archivos verificados" % len(pesos))
    return {"pesos": pesos, "entornos": inventario(c)}
