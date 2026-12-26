"""El servicio armado para las pruebas sin base: el seed como conocimiento y una bitácora en memoria.

La bitácora en memoria solo sirve para probar la API (rutas, forma, fallos). Lo que la bitácora GARANTIZA (solo
añadir, frontera por vertical, resembrar sin borrar) no se prueba aquí: se prueba contra Postgres real
(test_postgres.py y test_servicio_pg.py), porque un doble escrito a mano no demuestra lo que hace la base.
"""

from __future__ import annotations

import copy
import uuid
from collections.abc import Callable
from datetime import UTC, date, datetime
from typing import Any

from apoyo import SEED
from fastapi.testclient import TestClient

import db
from ajustes import Ajustes, Vertical
from app import crea_app
from nucleo import Nucleo

TOKENS: dict[Vertical, str] = {"negocio": "prueba-negocio-" + "n" * 32, "clientes": "prueba-clientes-" + "c" * 32}
IDENTIDAD = SEED["_meta"]["source_version"]
HOY = "2026-12-16"


def cabecera(vertical: Vertical) -> dict[str, str]:
    return {"Authorization": f"Bearer {TOKENS[vertical]}"}


def ajustes(dsn_servicio: str = "", dsn_vertical: dict[Vertical, str] | None = None) -> Ajustes:
    return Ajustes(dsn_servicio, dsn_vertical or {"negocio": "", "clientes": ""}, dict(TOKENS))


def carga_del_seed(seed: dict[str, Any] = SEED) -> db.Cargado:
    """El seed como si viniera de la base: misma forma, y la identidad en cada regla."""
    return db.Cargado(
        {k: v for k, v in copy.deepcopy(seed).items() if k != "_meta"},
        [seed["_meta"]["source_version"]] * len(seed["reglas"]),
    )


class BitacoraEnMemoria:
    def __init__(self) -> None:
        self.filas: list[dict[str, Any]] = []
        self.caida = False

    def guarda(
        self, vertical: Vertical, *, identidad: str, pregunta: dict[str, Any], hoy: date, respuesta: dict[str, Any]
    ) -> str:
        if self.caida:
            raise ConnectionError("bitácora caída a propósito")
        fila = {
            "id": str(uuid.uuid4()),
            "creada": datetime.now(UTC),
            "vertical": vertical,
            "identidad": identidad,
            "pregunta": copy.deepcopy(pregunta),
            "hoy": hoy.isoformat(),
            "respuesta": copy.deepcopy(respuesta),
        }
        self.filas.append(fila)
        return str(fila["id"])

    def lista(self, vertical: Vertical, limite: int) -> list[dict[str, Any]]:
        if self.caida:
            raise ConnectionError("bitácora caída a propósito")
        return [f for f in reversed(self.filas) if f["vertical"] == vertical][:limite]

    def lee(self, vertical: Vertical, ident: str) -> dict[str, Any] | None:
        return next((f for f in self.filas if f["id"] == ident and f["vertical"] == vertical), None)


def cliente(
    carga: Callable[[], db.Cargado] = carga_del_seed,
    bitacora: BitacoraEnMemoria | None = None,
    sonda: Callable[[], int] = lambda: len(SEED["reglas"]),
) -> tuple[TestClient, BitacoraEnMemoria]:
    memoria = bitacora or BitacoraEnMemoria()
    nucleo = Nucleo(carga=carga, bitacora=memoria, sonda=sonda, hoy=lambda: HOY)
    return TestClient(crea_app(nucleo, ajustes=ajustes)), memoria


def cae(*_: object) -> Any:
    raise ConnectionError("la base no responde a propósito")
