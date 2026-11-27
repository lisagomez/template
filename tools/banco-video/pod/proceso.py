"""Un trabajador de motor visto desde el servidor del pod: un proceso en el entorno de su motor que
carga una vez y responde por líneas JSON (protocolo en ``motores/comun.py``).

Lo que no responde a tiempo se mata, y lo que muere se dice: el servidor lo convierte en un intento
fallido con sus segundos (RF-16), y el siguiente clip arranca otro proceso.
"""
import json
import queue
import subprocess
import threading


class FalloMotor(Exception):
    pass


class Proceso:
    def __init__(self, motor, python, programa, args, log):
        self.motor = motor
        self._log = open(log, "ab")
        # -I: ni PYTHONPATH ni el sitio del usuario; el entorno del motor sigue valiendo (es su venv).
        self._p = subprocess.Popen([python, "-I", "-B", programa, json.dumps(args)], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                   stderr=self._log, text=True, bufsize=1, encoding="utf-8")
        self._cola = queue.Queue()
        threading.Thread(target=self._lee, daemon=True).start()

    def _lee(self):
        for linea in self._p.stdout:
            try:
                self._cola.put(json.loads(linea))
            except ValueError:
                continue
        self._cola.put(None)

    def espera(self, plazo_s):
        try:
            r = self._cola.get(timeout=plazo_s)
        except queue.Empty:
            self.mata()
            raise FalloMotor("el motor %s no respondió en %d s" % (self.motor, plazo_s)) from None
        if r is None:
            raise FalloMotor("el motor %s terminó (código %s); su registro está en logs/%s.log" % (self.motor, self._p.wait(), self.motor))
        return r

    def pide(self, dato, plazo_s):
        try:
            self._p.stdin.write(json.dumps(dato, ensure_ascii=False) + "\n")
            self._p.stdin.flush()
        except OSError as e:
            raise FalloMotor("el motor %s ya no escucha: %s" % (self.motor, e)) from None
        return self.espera(plazo_s)

    def vivo(self):
        return self._p.poll() is None

    def mata(self):
        self._p.kill()
        self._p.wait()

    def cierra(self):
        if self.vivo():
            try:
                self._p.stdin.write('{"op": "sale"}\n')
                self._p.stdin.flush()
                self._p.wait(timeout=60)
            except (OSError, subprocess.TimeoutExpired):
                self.mata()
        self._log.close()
