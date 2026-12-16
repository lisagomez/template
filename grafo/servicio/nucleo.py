"""nucleo.py: cargar el conocimiento, evaluar, publicar y registrar. Sin HTTP: app.py solo traduce.

Lo que aquí se decide:
- **El conocimiento se carga una vez** y se valida entero (`valida_conocimiento`). Si la base no responde, si lo
  cargado no valida o si no hay ninguna regla, no hay respuesta: hay un fallo tipado `conocimiento_no_disponible`.
- **La identidad sale de lo cargado**: la `source_version` de las reglas, o «mixta» si hay más de una.
- **Ninguna evaluación sin registro.** Si la bitácora no responde, el veredicto calculado no se entrega: hay un fallo
  tipado `bitacora_no_disponible`. En Hermes el guardado era de mejor esfuerzo (`id: null`) y la respuesta salía
  igual; aquí sería una decisión sin rastro.
- **Reproducir** es volver a evaluar la pregunta guardada, con la fecha de consulta guardada, sobre el mismo
  conocimiento. Con otra identidad no se reproduce: se dice.
"""

from __future__ import annotations

import threading
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date

from pydantic import ValidationError

import db
import evaluador
from ajustes import Vertical
from bitacora import Bitacora
from contrato import Conocimiento, Pregunta
from db import Fila
from publica import publica_resultado
from schemas import EvaluacionPublicada, Reproduccion, Salud
from valida import valida_conocimiento


class Fallo(Exception):
    """Un fallo tipado: no trae nada con forma de veredicto (el incidente del 2026-07-09)."""

    def __init__(self, tipo: str, detalle: str, estado_http: int) -> None:
        super().__init__(f"{tipo}: {detalle}")
        self.tipo, self.detalle, self.estado_http = tipo, detalle, estado_http


@dataclass(frozen=True)
class Servido:
    conocimiento: Conocimiento
    identidad: str
    source_versions: list[str]


class Nucleo:
    def __init__(
        self,
        carga: Callable[[], db.Cargado],
        bitacora: Bitacora,
        sonda: Callable[[], int],
        hoy: Callable[[], str] = evaluador.hoy_utc,
    ) -> None:
        self._carga, self._bitacora, self._sonda, self._hoy = carga, bitacora, sonda, hoy
        self._servido: Servido | None = None
        self._cerrojo = threading.Lock()

    def olvida(self) -> None:
        """Tras resembrar: la siguiente consulta carga de nuevo y recalcula la identidad."""
        with self._cerrojo:
            self._servido = None

    def servido(self) -> Servido:
        with self._cerrojo:
            if self._servido is None:
                self._servido = self._carga_y_valida()
            return self._servido

    def _carga_y_valida(self) -> Servido:
        try:
            cargado = self._carga()
        except Exception as error:  # la base caída no tumba el servicio: lo deja sin conocimiento
            raise Fallo("conocimiento_no_disponible", f"la base no respondió ({type(error).__name__})", 503) from error
        v = valida_conocimiento(cargado.conocimiento)
        identidad = db.identidad(cargado.source_versions)
        if not v.ok or v.conocimiento is None or identidad is None:
            primeros = ", ".join(f"{p.tipo}:{p.clave}" for p in v.problemas[:3]) or "sin reglas cargadas"
            raise Fallo("conocimiento_no_disponible", f"el conocimiento cargado no valida ({primeros})", 503)
        return Servido(v.conocimiento, identidad, cargado.source_versions)

    def hoy(self) -> str:
        return self._hoy()

    def salud_servicio(self) -> Salud:
        """Salud del servicio: responde siempre, y dice si la base responde y qué conocimiento hay cargado."""
        try:
            reglas: int | None = self._sonda()
            estado_db = "ok"
        except Exception as error:
            reglas, estado_db = None, f"no disponible ({type(error).__name__})"
        try:
            identidad: str | None = self.servido().identidad
        except Fallo:
            identidad = None
        return Salud(status="ok", db=estado_db, reglas=reglas, identidad=identidad)

    def evalua(self, vertical: Vertical, entrada: object) -> EvaluacionPublicada:
        servido = self.servido()
        pregunta = _pregunta(entrada)
        hoy = self._hoy()
        publicado = publica_resultado(evaluador.evaluar(servido.conocimiento, pregunta, hoy), servido.conocimiento)
        try:
            ident = self._bitacora.guarda(
                vertical,
                identidad=servido.identidad,
                pregunta=pregunta.model_dump(mode="json"),
                hoy=date.fromisoformat(hoy),
                respuesta=publicado.model_dump(mode="json"),
            )
        except Exception as error:
            detalle = f"la evaluación no se pudo registrar ({type(error).__name__})"
            raise Fallo("bitacora_no_disponible", detalle, 503) from error
        return EvaluacionPublicada(id=ident, identidad=servido.identidad, **publicado.model_dump())

    def reproduce(self, vertical: Vertical, ident: str) -> Reproduccion:
        fila = self._lee(vertical, ident)
        servido = self.servido()
        if "mixta" in (fila["identidad"], servido.identidad) or fila["identidad"] != servido.identidad:
            detalle = f"se calculó con «{fila['identidad']}» y hoy está cargado «{servido.identidad}»"
            raise Fallo("otro_conocimiento", detalle, 409)
        resultado = evaluador.evaluar(servido.conocimiento, _pregunta(fila["pregunta"]), str(fila["hoy"]))
        igual = publica_resultado(resultado, servido.conocimiento).model_dump(mode="json") == fila["respuesta"]
        return Reproduccion(id=ident, identidad=servido.identidad, reproducida=igual)

    def lista(self, vertical: Vertical, limite: int) -> list[Fila]:
        try:
            return self._bitacora.lista(vertical, limite)
        except Exception as error:
            raise Fallo("bitacora_no_disponible", f"la bitácora no respondió ({type(error).__name__})", 503) from error

    def lee(self, vertical: Vertical, ident: str) -> Fila:
        return self._lee(vertical, ident)

    def _lee(self, vertical: Vertical, ident: str) -> Fila:
        try:
            fila = self._bitacora.lee(vertical, ident)
        except Exception as error:
            raise Fallo("bitacora_no_disponible", f"la bitácora no respondió ({type(error).__name__})", 503) from error
        if fila is None:
            raise Fallo("no_encontrada", "esa evaluación no existe en la bitácora de esta vertical", 404)
        return fila


def _pregunta(entrada: object) -> Pregunta:
    try:
        return Pregunta.model_validate(entrada)
    except ValidationError as error:
        detalle = "; ".join(f"{'.'.join(str(x) for x in e['loc'])}: {e['msg']}" for e in error.errors())
        raise Fallo("pregunta_invalida", detalle, 422) from error
