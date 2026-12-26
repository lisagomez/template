"""bitacora.py: lo que se guarda de cada evaluación, y el único punto donde se enmascara.

Como el registro de decisiones de Open Policy Agent: cada evaluación guarda la identidad del conocimiento con que se
calculó, la pregunta, la fecha de la consulta y la respuesta PUBLICADA. Con eso se reproduce.

`enmascara` es el único sitio donde se decide qué se guarda de la pregunta. Hoy guarda la pregunta sintética
completa. Qué se recorta de una pregunta real (texto de un cliente, un caso de SAP) lo decide la AISIA de la
bitácora, y la AISIA tiene que pesar esto: lo que se recorte aquí ya no se puede reproducir.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date
from typing import Protocol

import db
from ajustes import Ajustes, Vertical
from db import Fila


def enmascara(pregunta: Fila) -> Fila:
    """El punto único de enmascarado antes de guardar. Hoy, identidad: solo entran datos sintéticos."""
    return pregunta


class Bitacora(Protocol):
    def guarda(self, vertical: Vertical, *, identidad: str, pregunta: Fila, hoy: date, respuesta: Fila) -> str: ...

    def lista(self, vertical: Vertical, limite: int) -> list[Fila]: ...

    def lee(self, vertical: Vertical, ident: str) -> Fila | None: ...


@dataclass(frozen=True)
class BitacoraPostgres:
    """La de verdad: cada vertical con su rol, y la base pone la vertical y la frontera."""

    ajustes: Callable[[], Ajustes]

    def _dsn(self, vertical: Vertical) -> str:
        dsn = self.ajustes().dsn_vertical[vertical]
        if not dsn:
            raise RuntimeError(f"la bitácora de {vertical} no está configurada")
        return dsn

    def guarda(self, vertical: Vertical, *, identidad: str, pregunta: Fila, hoy: date, respuesta: Fila) -> str:
        return db.guarda_evaluacion(
            self._dsn(vertical), identidad=identidad, pregunta=enmascara(pregunta), hoy=hoy, respuesta=respuesta
        )

    def lista(self, vertical: Vertical, limite: int) -> list[Fila]:
        return db.lista_evaluaciones(self._dsn(vertical), limite)

    def lee(self, vertical: Vertical, ident: str) -> Fila | None:
        return db.lee_evaluacion(self._dsn(vertical), ident)
