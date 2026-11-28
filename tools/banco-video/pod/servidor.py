#!/usr/bin/env python3
"""El servidor del banco DENTRO del pod (spec 018, TAR-11). Habla el protocolo de
``src/proveedores/pod.ts``, el mismo que el pod simulado:

    POST   /trabajos             → 202 { id }     un clip; mientras dura, la actividad dice «en curso»
    GET    /trabajos/{id}        → { estado, motivo, pared_s, gpu_s, carga_s, vram_max_mb, sha256, parametros }
    GET    /trabajos/{id}/clip   → los bytes del clip
    GET    /salud                → { latido, vigilante, en_curso, fase, motivo, codigo, pasos, pesos, entornos, cargas_s, residentes }
    GET    /archivos             → [{ ruta, sha256, clase }]   pesos y clips: lo que la limpieza borra
    DELETE /archivos?ruta=…      → 204

El proxy de RunPod es público: toda ruta exige el token de un solo uso de la corrida (``BANCO_TOKEN``,
32 caracteres o más). Al arrancar, el servidor saca del entorno ese token y el de Hugging Face, para
que ningún motor ni ningún paso los herede (el de Hugging Face llega solo a la descarga de LTX).

Las fases: ``en_espera`` (sin preparar: ``BANCO_PREPARA=no``, el simulacro del vigilante),
``preparando``, ``listo`` o ``error``. Un clip solo se acepta con el pod listo y sin otro en curso, y
el fotograma tiene que traer la huella aprobada (RF-38). Los segundos de pared y de GPU cuentan
desde que el motor recibe el clip: la carga va aparte (``carga_s``), como la parte del pod sin clip.

La actividad se marca al encargarse el clip y otra vez cuando el motor termina de cargar (decisión del laboratorio
del 2026-11-28, TAR-13): el reloj de «clip colgado» del vigilante cuenta la carga y la generación cada una por su
lado. La carga tiene además su propio plazo aquí (``plazos.carga_s``). ``/salud`` suma los segundos de carga
(``cargas_s``): el conductor los separa del costo de una escena para proyectar las siguientes.

Con ``residentes`` en el plan y la RAM que pide, los motores se quedan cargados a la vez (alternativa 1 del mapa de la
corrida): Wan, con ``offload_model``, deja sus modelos en la RAM al terminar cada clip y LTX libera los suyos, así que
en la GPU no se estorban. Si un clip no cabe, los otros motores se cierran antes del reintento.
"""
import base64
import binascii
import hmac
import json
import os
import re
import shutil
import sys
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)  # -I no añade el directorio del programa
import gpu  # noqa: E402
import prepara  # noqa: E402
import proceso  # noqa: E402
import util  # noqa: E402

RAIZ = os.path.abspath(os.environ.get("BANCO_RAIZ", "/workspace"))
DIR = os.path.abspath(os.environ.get("BANCO_DIR", os.path.join(RAIZ, ".banco")))
PLAN = os.environ.get("BANCO_PLAN", os.path.join(AQUI, "pod.json"))
CUERPO_MAX = 32 * 1024 * 1024
RUTA_TRABAJO = re.compile(r"^/trabajos/(job-[0-9a-f]{12})(/clip)?$")
CLASES = {"pesos": "pesos", "clips": "clip"}


class ErrorPeticion(Exception):
    def __init__(self, codigo, mensaje):
        super().__init__(mensaje)
        self.codigo, self.mensaje = codigo, mensaje


def _entero(b, k, minimo, maximo):
    v = b.get(k)
    if not isinstance(v, int) or isinstance(v, bool) or not minimo <= v <= maximo:
        raise ErrorPeticion(400, "%s: entero entre %d y %d" % (k, minimo, maximo))
    return v


def valida(plan, b):
    """El pedido de un clip, o 400. El fotograma tiene que ser el aprobado: su huella se recalcula aquí."""
    if not isinstance(b, dict):
        raise ErrorPeticion(400, "el cuerpo no es un objeto JSON")
    motor = plan["motores"].get(b.get("motor"))
    if motor is None:
        raise ErrorPeticion(400, "motor desconocido: %s" % b.get("motor"))
    for k in ("task_id", "prompt"):
        if not isinstance(b.get(k), str) or not 0 < len(b[k]) <= 4000:
            raise ErrorPeticion(400, "%s: texto de 1 a 4000 caracteres" % k)
    if not isinstance(b.get("parametros"), dict):
        raise ErrorPeticion(400, "parametros: un objeto")
    p = {"motor": b["motor"], "task_id": b["task_id"], "prompt": b["prompt"], "parametros": b["parametros"],
         "ancho": _entero(b, "ancho", 64, 4096), "alto": _entero(b, "alto", 64, 4096), "semilla": _entero(b, "semilla", 0, 2 ** 63 - 1)}
    f = b.get("fotograma")
    if not isinstance(f, dict):
        raise ErrorPeticion(400, "RF-38: este motor genera desde el fotograma aprobado y no llegó ninguno")
    try:
        imagen = base64.b64decode(f.get("b64") or "", validate=True)
    except (binascii.Error, TypeError):
        raise ErrorPeticion(400, "fotograma: base64 inválido") from None
    if util.sha256_bytes(imagen) != f.get("sha256"):
        raise ErrorPeticion(400, "RF-38: el fotograma no es el aprobado (su huella no coincide)")
    return p, imagen


class Pod:
    def __init__(self, plan, token_hf):
        self.plan, self.token_hf = plan, token_hf
        self.lock = threading.Lock()
        self.fase, self.motivo, self.pasos, self.preparacion = "en_espera", None, {}, None
        self.trabajos, self.en_curso, self.activo = {}, None, None
        os.makedirs(os.path.join(RAIZ, "clips"), exist_ok=True)
        os.makedirs(os.path.join(DIR, "entradas"), exist_ok=True)
        os.makedirs(os.path.join(DIR, "logs"), exist_ok=True)
        self._huellas = {}
        self.cargas_s = 0.0  # lo que el pod lleva cargando motores, en total
        self.activos = {}  # motor → su trabajador vivo
        # Alternativa 1 del mapa de la corrida (TAR-13): los motores se quedan cargados a la vez, sin recargar al
        # cambiar de motor, solo si la RAM del pod alcanza (Wan retiene sus expertos y el T5 en la RAM entre clips).
        self.ram_gb = util.ram_gb()
        minimo = (plan.get("residentes") or {}).get("ram_minima_gb")
        self.residentes = bool(minimo) and self.ram_gb is not None and self.ram_gb >= minimo

    def latir(self):
        util.actividad(DIR, self.en_curso is not None)

    def exige_vigilante(self):
        """RF-23 antes de gastar: sin un vigilante que diga que puede apagar, no se baja ni un peso."""
        limite = time.time() + float(os.environ.get("BANCO_ESPERA_VIGILANTE_S", "120"))
        while True:
            s = (util.lee_json(os.path.join(DIR, "latido.json")) or {}).get("sonda")
            if s is not None:
                if not s.get("ok"):
                    raise RuntimeError("RF-23: el vigilante no podría apagar este pod (falta %s): no se prepara" % ", ".join(s.get("falta") or ["?"]))
                return
            if time.time() > limite:
                raise RuntimeError("RF-23: el vigilante no dijo si puede apagar este pod: no se prepara")
            time.sleep(0.5)

    def prepara(self):
        self.fase = "preparando"
        try:
            self.exige_vigilante()
            self.preparacion = prepara.corre(self.plan, RAIZ, DIR, self.token_hf, self.latir, self.pasos.__setitem__)
            self.fase = "listo"
        except Exception as e:  # noqa: BLE001 — el motivo va a /salud y el conductor se detiene
            self.fase, self.motivo = "error", ("%s: %s" % (type(e).__name__, e))[:600]
        finally:
            self.token_hf = None  # ya no hace falta en la memoria del servidor
        util.actividad(DIR, False)

    def salud(self):
        latido = util.lee_json(os.path.join(DIR, "latido.json")) or {}
        act = util.lee_json(os.path.join(DIR, "actividad.json")) or {}
        s = {"latido": latido.get("cuando"), "en_curso": self.en_curso is not None, "ultima": act.get("ultima"), "fase": self.fase,
             "motivo": self.motivo, "codigo": os.environ.get("BANCO_CODIGO_SHA256"), "pasos": dict(self.pasos),
             "motor_cargado": self.activo.motor if self.activo else None,
             "cargados": sorted(m for m, pr in self.activos.items() if pr.vivo()),
             # sin residentes, cambiar de motor cuesta una carga: el conductor proyecta con eso
             "cargas_s": round(self.cargas_s, 3), "residentes": self.residentes,
             "ram_gb": round(self.ram_gb, 1) if self.ram_gb is not None else None,
             # lo último que decidió el vigilante, con lo que pasó al apagar: el simulacro lo necesita si no apaga
             "vigilante": {k: latido.get(k) for k in ("apagar", "motivo", "accion", "sonda")} if latido else None}
        if self.preparacion:
            s["pesos"] = [{k: e[k] for k in ("ruta", "sha256", "esperada", "bytes")} for e in self.preparacion["pesos"]]
            s["entornos"] = self.preparacion["entornos"]
        return s

    def lanza(self, b):
        p, imagen = valida(self.plan, b)
        with self.lock:
            if self.fase != "listo":
                raise ErrorPeticion(409, "el pod no está listo (%s)" % self.fase)
            if self.en_curso:
                raise ErrorPeticion(409, "ya hay un clip en curso (%s)" % self.en_curso)
            id_ = "job-" + uuid.uuid4().hex[:12]
            img = os.path.join(DIR, "entradas", id_ + ".png")
            with open(img, "wb") as f:
                f.write(imagen)
            self.trabajos[id_] = {"estado": "cargando", "task_id": p["task_id"], "motor": p["motor"]}
            self.en_curso = id_
            util.actividad(DIR, True)
        threading.Thread(target=self._corre, args=(id_, p, img), daemon=True).start()
        return id_

    def _corre(self, id_, p, img):
        t = self.trabajos[id_]
        salida = os.path.join(RAIZ, "clips", id_ + ".mp4")
        try:
            t["carga_s"] = self._asegura(p["motor"])
            t["estado"] = "trabajando"
            util.actividad(DIR, True)  # el reloj de «clip colgado» vuelve a empezar: ahora cuenta la generación
            t.update(self._genera(p, img, salida))
            if self.residentes and t["estado"] == "fallo" and str(t.get("motivo", "")).startswith("no cabe"):
                self._suelta_otros(p["motor"])  # el reintento (RF-17) tiene la GPU solo para él
        except Exception as e:  # noqa: BLE001 — todo fallo es un intento fallido con su motivo (RF-16)
            t.update(estado="fallo", motivo=str(e)[:400])
        finally:
            if t["estado"] != "listo" and os.path.exists(salida):
                os.remove(salida)  # un clip a medias no se queda en el pod como si fuera uno bueno
            with self.lock:
                self.en_curso = None
            util.actividad(DIR, False)

    def _args_motor(self, motor):
        t = self.plan["motores"][motor]["trabajador"]
        pesos = prepara.dir_pesos(RAIZ, motor)
        args = {k: util.expande(v, RAIZ).replace("{pesos}", pesos) if isinstance(v, str) else v for k, v in t["args"].items()}
        return util.expande(t["python"], RAIZ), os.path.join(AQUI, t["programa"]), args

    def _asegura(self, motor):
        """El motor pedido, cargado. Con residentes, los otros se quedan cargados; sin ellos, se cierran antes (liberan
        la GPU y la RAM). Un trabajador muerto se reemplaza. Devuelve los segundos de carga: 0 si ya estaba."""
        pr = self.activos.get(motor)
        if pr and pr.vivo():
            self.activo = pr
            return 0.0
        for m in [m for m in self.activos if m == motor or not self.residentes]:
            self.activos.pop(m).cierra()
        self.activo = None
        t0 = time.monotonic()
        python, programa, args = self._args_motor(motor)
        pr = proceso.Proceso(motor, python, programa, args, os.path.join(DIR, "logs", motor + ".log"))
        r = pr.espera(self.plan.get("plazos", {}).get("carga_s", 1800))
        if not r.get("ok"):
            pr.cierra()
            raise proceso.FalloMotor(r.get("motivo") or "el motor %s no cargó" % motor)
        self.activos[motor] = self.activo = pr
        dur = round(time.monotonic() - t0, 3)
        self.cargas_s += dur
        return dur

    def _suelta_otros(self, motor):
        for m in [m for m in self.activos if m != motor]:
            self.activos.pop(m).cierra()

    def _genera(self, p, img, salida):
        pedido = {"op": "genera", "salida": salida, "imagen": img, **{k: p[k] for k in ("prompt", "ancho", "alto", "semilla", "parametros")}}
        muestreo = gpu.Muestreo().empieza()
        t0 = time.monotonic()
        try:
            r = self.activo.pide(pedido, self.plan.get("plazos", {}).get("genera_s", 2700))
        except proceso.FalloMotor as e:
            r = {"ok": False, "motivo": str(e)}
        finally:
            medida = {"pared_s": round(time.monotonic() - t0, 3)}
            medida["gpu_s"], medida["vram_max_mb"] = muestreo.termina()
        if not r.get("ok"):
            return {**medida, "estado": "fallo", "motivo": r.get("motivo") or "el motor falló sin decir por qué"}
        if not os.path.isfile(salida):
            return {**medida, "estado": "fallo", "motivo": "el motor dijo que terminó y no dejó clip"}
        return {**medida, "estado": "listo", "sha256": util.sha256_archivo(salida), "parametros": r.get("parametros") or {}}

    def vista(self, id_):
        t = self.trabajos.get(id_)
        if t is None:
            raise ErrorPeticion(404, "no existe el trabajo %s" % id_)
        return {k: t[k] for k in ("estado", "motivo", "pared_s", "gpu_s", "carga_s", "vram_max_mb", "sha256", "parametros") if k in t}

    def _huella_clip(self, ruta):
        st = os.stat(ruta)
        clave = (ruta, st.st_size, st.st_mtime_ns)
        if clave not in self._huellas:
            self._huellas[clave] = util.sha256_archivo(ruta)
        return self._huellas[clave]

    def archivos(self):
        """Pesos y clips. Los pesos llevan la huella medida al prepararse (``null`` si no se llegó a medir)."""
        medidas = {e["ruta"]: e["sha256"] for e in util.lee_json(os.path.join(DIR, "pesos.json")) or []}
        lista = []
        for dir_, clase in CLASES.items():
            for base, _, nombres in sorted(os.walk(os.path.join(RAIZ, dir_))):
                for n in sorted(nombres):
                    rel = os.path.relpath(os.path.join(base, n), RAIZ)
                    sha = self._huella_clip(os.path.join(RAIZ, rel)) if clase == "clip" else medidas.get(rel)
                    lista.append({"ruta": rel, "sha256": sha, "clase": clase})
        return lista

    def borra(self, ruta):
        partes = ruta.split("/")
        if partes[0] not in CLASES or len(partes) < 2 or any(s in ("", ".", "..") for s in partes) or "\x00" in ruta:
            raise ErrorPeticion(400, "solo se borra dentro de pesos/ y clips/")
        absoluta = os.path.realpath(os.path.join(RAIZ, ruta))
        if not absoluta.startswith(os.path.realpath(os.path.join(RAIZ, partes[0])) + os.sep):
            raise ErrorPeticion(400, "la ruta sale de %s/" % partes[0])
        if self.en_curso and ruta == "clips/%s.mp4" % self.en_curso:
            raise ErrorPeticion(409, "ese clip está en curso")
        if not os.path.isfile(absoluta):
            raise ErrorPeticion(404, "no existe %s" % ruta)
        os.remove(absoluta)


def manejador(pod, token):
    esperado = ("Bearer " + token).encode()

    class Manejador(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        server_version, sys_version = "banco-video-pod", ""

        def log_message(self, formato, *args):
            sys.stderr.write("%s %s\n" % (util.iso(), formato % args))

        def _json(self, codigo, dato):
            b = json.dumps(dato, ensure_ascii=False).encode()
            self.send_response(codigo)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)

        def _atiende(self, accion):
            if not hmac.compare_digest(self.headers.get("authorization", "").encode(), esperado):
                return self._json(401, {"error": "token"})
            try:
                accion(urlparse(self.path))
            except ErrorPeticion as e:
                self._json(e.codigo, {"error": e.mensaje})
            except Exception as e:  # noqa: BLE001 — el cliente recibe un 500 con motivo, no un corte
                self.log_message("error: %s: %s", type(e).__name__, e)
                self._json(500, {"error": "%s: %s" % (type(e).__name__, e)})

        def do_GET(self):  # noqa: N802
            self._atiende(self._get)

        def do_POST(self):  # noqa: N802
            self._atiende(self._post)

        def do_DELETE(self):  # noqa: N802
            self._atiende(self._delete)

        def _get(self, url):
            m = RUTA_TRABAJO.match(url.path)
            if url.path == "/salud":
                return self._json(200, pod.salud())
            if url.path == "/archivos":
                return self._json(200, pod.archivos())
            if not m:
                raise ErrorPeticion(404, "ruta desconocida")
            if not m.group(2):
                return self._json(200, pod.vista(m.group(1)))
            self._clip(m.group(1))

        def _clip(self, id_):
            if pod.vista(id_).get("estado") != "listo":
                raise ErrorPeticion(404, "el trabajo %s no tiene clip" % id_)
            ruta = os.path.join(RAIZ, "clips", id_ + ".mp4")
            if not os.path.isfile(ruta):
                raise ErrorPeticion(404, "el clip de %s ya no está" % id_)
            self.send_response(200)
            self.send_header("content-type", "video/mp4")
            self.send_header("content-length", str(os.path.getsize(ruta)))
            self.end_headers()
            with open(ruta, "rb") as f:
                shutil.copyfileobj(f, self.wfile, util.BLOQUE)

        def _post(self, url):
            if url.path != "/trabajos":
                raise ErrorPeticion(404, "ruta desconocida")
            largo = int(self.headers.get("content-length") or 0)
            if not 0 < largo <= CUERPO_MAX:
                raise ErrorPeticion(413, "cuerpo vacío o de más de %d bytes" % CUERPO_MAX)
            try:
                cuerpo = json.loads(self.rfile.read(largo))
            except ValueError:
                raise ErrorPeticion(400, "el cuerpo no es JSON") from None
            self._json(202, {"id": pod.lanza(cuerpo)})

        def _delete(self, url):
            if url.path != "/archivos":
                raise ErrorPeticion(404, "ruta desconocida")
            pod.borra((parse_qs(url.query).get("ruta") or [""])[0])
            self.send_response(204)
            self.send_header("content-length", "0")
            self.end_headers()

    return Manejador


def main():
    token = os.environ.pop("BANCO_TOKEN", "")
    token_hf = os.environ.pop("HF_TOKEN", "") or None
    if len(token) < 32:
        print("falta BANCO_TOKEN (32 caracteres o más): el pod no sirve nada sin él", file=sys.stderr)
        return 2
    plan = util.lee_json(PLAN)
    if not plan:
        print("no se pudo leer el plan del pod: %s" % PLAN, file=sys.stderr)
        return 2
    pod = Pod(plan, token_hf)
    util.actividad(DIR, False)  # el vigilante cuenta desde aquí
    srv = ThreadingHTTPServer((os.environ.get("BANCO_HOST", "0.0.0.0"), int(os.environ.get("BANCO_PUERTO", "8000"))), manejador(pod, token))
    srv.daemon_threads = True
    print(json.dumps({"escuchando": srv.server_address[1]}), flush=True)
    if os.environ.get("BANCO_PREPARA", "si") != "no":
        threading.Thread(target=pod.prepara, daemon=True).start()
    try:
        srv.serve_forever()
    finally:
        for pr in pod.activos.values():
            pr.cierra()
    return 0


if __name__ == "__main__":
    sys.exit(main())
