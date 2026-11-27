"""El muestreo de la GPU durante un clip (RF-13): segundos de GPU y memoria máxima.

Lee ``nvidia-smi`` en bucle (``-lms``), que viene con el driver en todo pod de RunPod. Por cada
muestra:

- ``utilization.gpu`` es el porcentaje del periodo en que al menos un kernel estaba corriendo, así
  que los **segundos de GPU** son la suma de ``utilización/100 × intervalo``: el tiempo con la GPU
  trabajando de verdad, que es menor que la pared cuando el motor baja pesos a la CPU.
- ``memory.used`` en MiB: la **memoria máxima** es la mayor muestra. Incluye lo que el motor ya
  tenía cargado, que es lo que de verdad necesita para el clip.

Sin ``nvidia-smi`` o sin muestras no hay cifra: se devuelve ``None``, nunca cero (RF-15).
"""
import subprocess
import threading
import time

ORDEN = ["nvidia-smi", "--query-gpu=utilization.gpu,memory.used", "--format=csv,noheader,nounits", "-lms", "500"]
INTERVALO_MAX_S = 2.0  # una muestra que llega tarde no infla la suma


class Muestreo:
    def __init__(self, orden=None):
        self.orden = orden or ORDEN
        self.gpu_s = 0.0
        self.vram_max = None
        self.muestras = 0
        self._proc = None
        self._hilo = None
        self._previa = None

    def empieza(self):
        try:
            self._proc = subprocess.Popen(self.orden, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
        except OSError:
            self._proc = None
            return self
        self._previa = time.monotonic()
        self._hilo = threading.Thread(target=self._lee, daemon=True)
        self._hilo.start()
        return self

    def _lee(self):
        for linea in self._proc.stdout:
            partes = [p.strip() for p in linea.split(",")]
            if len(partes) < 2:
                continue
            try:
                util, mem = float(partes[0]), float(partes[1])
            except ValueError:
                continue  # «[N/A]» o una línea a medias: no se inventa
            ahora = time.monotonic()
            self.gpu_s += min(ahora - self._previa, INTERVALO_MAX_S) * util / 100.0
            self._previa = ahora
            self.vram_max = mem if self.vram_max is None else max(self.vram_max, mem)
            self.muestras += 1

    def termina(self):
        """Devuelve ``(gpu_s, vram_max_mb)``; ``(None, None)`` si no hubo ni una muestra."""
        if self._proc:
            self._proc.terminate()
            try:
                self._proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self._proc.kill()
        if self._hilo:
            self._hilo.join(timeout=5)
        if not self.muestras:
            return None, None
        return round(self.gpu_s, 3), int(self.vram_max)
