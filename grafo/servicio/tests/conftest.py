"""El Postgres de las pruebas: real y efímero, nunca un doble escrito a mano.

Un contenedor de la imagen fijada por digest, publicado solo en loopback, con contraseñas al azar que viajan por un
archivo de entorno (no por la línea de comandos) y no se imprimen. Se levanta una vez por sesión, con `migra.py` de
verdad, y se borra al terminar.

Sin Docker, las pruebas `pg` se saltan con su motivo. Con `GRAFO_PG_OBLIGATORIO=1` (el comando de validación del
servicio) fallan: un salto nunca cuenta como pasado.
"""

from __future__ import annotations

import os
import secrets
import shutil
import socket
import subprocess
import tempfile
import time
from collections.abc import Iterator
from dataclasses import dataclass

import psycopg
import pytest
from psycopg.conninfo import make_conninfo
from secreto import Secreto

import migra

IMAGEN_POSTGRES = "postgres:17-alpine@sha256:b0f9560a2de083e2cc7382e75f808c7381a32852a7ec49117deedb300e552b24"


@dataclass(frozen=True)
class PostgresDePrueba:
    contenedor: str
    credenciales: migra.Credenciales

    def dsn(self, rol: str) -> str:
        return self.credenciales.dsn_de(rol)

    @property
    def admin(self) -> str:
        return self.credenciales.admin

    def detiene(self) -> None:
        subprocess.run(["docker", "stop", "-t", "2", self.contenedor], capture_output=True, check=False)

    def arranca(self) -> None:
        subprocess.run(["docker", "start", self.contenedor], capture_output=True, check=True)
        _espera(self.admin)


def _sin_docker() -> str | None:
    if shutil.which("docker") is None:
        return "no hay docker"
    if subprocess.run(["docker", "info"], capture_output=True, check=False).returncode != 0:
        return "docker no responde"
    return None


def _espera(dsn: str, segundos: float = 60) -> None:
    limite = time.monotonic() + segundos
    while True:
        try:
            with psycopg.connect(dsn, connect_timeout=2) as con:
                con.execute("select 1")
                return
        except psycopg.OperationalError:
            if time.monotonic() > limite:
                raise
            time.sleep(0.5)


def _puerto_libre() -> int:
    """Uno fijo y no al azar de Docker: así el contenedor conserva el puerto si se detiene y se vuelve a encender."""
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def _levanta() -> PostgresDePrueba:
    clave_admin = secrets.token_urlsafe(24)
    puerto = _puerto_libre()
    nombre = f"grafo-pg-prueba-{secrets.token_hex(4)}"
    with tempfile.NamedTemporaryFile("w", suffix=".env", delete=False) as f:
        os.chmod(f.name, 0o600)
        f.write(f"POSTGRES_PASSWORD={clave_admin}\nPOSTGRES_DB=grafo\n")
    try:
        subprocess.run(
            [
                "docker",
                "run",
                "-d",
                "--name",
                nombre,
                "--env-file",
                f.name,
                "-p",
                f"127.0.0.1:{puerto}:5432",
                IMAGEN_POSTGRES,
            ],
            capture_output=True,
            check=True,
        )
    finally:
        os.unlink(f.name)
    admin = make_conninfo(host="127.0.0.1", port=puerto, dbname="grafo", user="postgres", password=clave_admin)
    claves = {rol: secrets.token_urlsafe(24) for rol in migra.ROLES}
    pg = PostgresDePrueba(nombre, migra.Credenciales(admin, claves))
    _espera(admin)
    migra.crea_roles(pg.credenciales)
    migra.aplica(pg.credenciales, "01-schema.sql")
    migra.aplica_bitacora(pg.credenciales)
    migra.aplica(pg.credenciales, "02-seed.sql")
    return pg


def pytest_assertrepr_compare(op: str, left: object, right: object) -> list[str] | None:
    """Una comparación con un `Secreto` no se explica con un diff del texto: el diff lo mostraría en claro."""
    if isinstance(left, Secreto) or isinstance(right, Secreto):
        return [f"{left!r} {op} {right!r}", "un Secreto no se compara en claro: la explicación no lleva su valor"]
    return None


def pytest_configure(config: pytest.Config) -> None:
    config.addinivalue_line("markers", "pg: corre contra un Postgres real y efímero (Docker)")


@pytest.fixture(scope="session")
def pg() -> Iterator[PostgresDePrueba]:
    motivo = _sin_docker()
    if motivo:
        if os.environ.get("GRAFO_PG_OBLIGATORIO") == "1":
            pytest.fail(f"las pruebas contra Postgres son obligatorias aquí y {motivo}")
        pytest.skip(f"{motivo}: las pruebas contra Postgres real NO se corrieron (no medido)")
    instancia = _levanta()
    try:
        yield instancia
    finally:
        subprocess.run(["docker", "rm", "-f", instancia.contenedor], capture_output=True, check=False)
