"""ajustes.py: lo que el servicio lee del entorno, y qué vertical es cada token.

El servicio no tiene un secreto propio que proteger, pero sí tres credenciales de base y dos tokens:
- `GRAFO_DSN_SERVICIO`: grafo_servicio, que lee el conocimiento;
- `GRAFO_DSN_NEGOCIO` y `GRAFO_DSN_CLIENTES`: el rol de la bitácora de cada vertical;
- `GRAFO_TOKEN_NEGOCIO` y `GRAFO_TOKEN_CLIENTES`: con cuál se presenta cada vertical. Cada uno tiene al menos
  32 caracteres, y quien pregunta sin uno válido no evalúa: toda evaluación queda en la bitácora de alguien.

Ningún valor se imprime ni se devuelve en una respuesta.
"""

from __future__ import annotations

import hmac
import os
from dataclasses import dataclass
from typing import Literal

Vertical = Literal["negocio", "clientes"]
VERTICALES: tuple[Vertical, ...] = ("negocio", "clientes")
TOKEN_MINIMO = 32


@dataclass(frozen=True)
class Ajustes:
    dsn_servicio: str
    dsn_vertical: dict[Vertical, str]
    tokens: dict[Vertical, str]

    @classmethod
    def del_entorno(cls) -> Ajustes:
        return cls(
            dsn_servicio=os.environ.get("GRAFO_DSN_SERVICIO", ""),
            dsn_vertical={v: os.environ.get(f"GRAFO_DSN_{v.upper()}", "") for v in VERTICALES},
            tokens={v: os.environ.get(f"GRAFO_TOKEN_{v.upper()}", "") for v in VERTICALES},
        )

    def valida_tokens(self) -> None:
        """Fail-closed al arrancar: un token corto o repetido mezclaría bitácoras sin que nadie lo note."""
        presentes = [t for t in self.tokens.values() if t]
        if any(len(t) < TOKEN_MINIMO for t in presentes):
            raise RuntimeError(f"un GRAFO_TOKEN_* tiene menos de {TOKEN_MINIMO} caracteres: el servicio no arranca")
        if len(set(presentes)) != len(presentes):
            raise RuntimeError("GRAFO_TOKEN_NEGOCIO y GRAFO_TOKEN_CLIENTES son iguales: el servicio no arranca")

    def vertical_de(self, autorizacion: str | None) -> Vertical | None:
        """La vertical del token `Bearer`, comparado en tiempo constante; None si no es de ninguna."""
        if not autorizacion or not autorizacion.startswith("Bearer "):
            return None
        # En bytes: compare_digest sobre `str` lanza con un carácter no ASCII (sería un 500, no un 401).
        presentado = autorizacion.removeprefix("Bearer ").encode("utf-8")
        for vertical, token in self.tokens.items():
            if len(token) >= TOKEN_MINIMO and hmac.compare_digest(presentado, token.encode("utf-8")):
                return vertical
        return None
