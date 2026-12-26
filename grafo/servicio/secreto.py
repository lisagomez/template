"""secreto.py: un valor que funciona como `str` pero nunca se imprime.

Un DSN con contraseña o un token de vertical tiene que llegar intacto a psycopg y a `hmac`, pero no a un `repr`: ni al
de una dataclass, ni a una aserción de pytest que falla (su introspección muestra el `repr` de cada subexpresión), ni a
un traceback. `Secreto` es una `str` cuyo `repr` dice qué es y cuánto mide, nunca el valor.

Lo que lo motivó (2026-12-16): una contraprueba con `--tb=line` imprimió las contraseñas del Postgres de prueba,
porque `dsn("grafo_clientes")` y `Credenciales(...)` salían en la explicación de la aserción.
"""

from __future__ import annotations


class Secreto(str):
    __slots__ = ()

    def __repr__(self) -> str:
        return f"<secreto de {len(self)} caracteres>"
