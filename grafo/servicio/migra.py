"""migra.py: deja un Postgres propio listo para el grafo, en dos pasos que no comparten llave. Idempotentes.

1. `instala`, UNA vez y a mano (perfil `grafo-instala` del compose), con la llave maestra (el superusuario):
   - crea o actualiza los roles, todos sin SUPERUSER, sin BYPASSRLS, sin CREATEROLE ni CREATEDB: grafo_migrador
     (dueño del conocimiento), grafo_servicio (lo lee), grafo_negocio y grafo_clientes (su bitácora), y
     grafo_bitacora, el dueño sin login de la bitácora;
   - aplica 01-bitacora.sql como grafo_bitacora. Solo el superusuario puede ponerse ese rol, y por eso este paso
     necesita la llave maestra: nadie que se conecte, tampoco el migrador, puede desactivar su disparador ni borrarla.
   Las claves no viajan en claro: se manda el verificador SCRAM-SHA-256 calculado aquí, que es lo que Postgres guarda.
   Aunque se activara `log_statement`, en el log no habría ninguna clave.
2. `siembra`, en cada despliegue (`grafo-migra`), SOLO con la cuenta del migrador (GRAFO_PG_MIGRADOR): 01-schema.sql
   (el conocimiento) y 02-seed.sql, en una transacción que no borra reglas y no toca la bitácora. La llave maestra
   no está en el despliegue de rutina: el único rol que puede quitar el candado de la bitácora no anda por ahí.

Decisión del laboratorio del 2026-12-17 (en vez de aceptar el riesgo de que el job de rutina llevara la llave maestra).
Las contraseñas llegan por el entorno y no se imprimen nunca (GRAFO_PG_ADMIN, GRAFO_PG_CLAVE_*, GRAFO_PG_MIGRADOR).

Uso: python3 migra.py instala | siembra
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import os
import secrets
import sys
from dataclasses import dataclass
from pathlib import Path

import psycopg
from psycopg import sql
from psycopg.conninfo import conninfo_to_dict, make_conninfo
from secreto import Secreto

SEED = Path(__file__).resolve().parent / "seed"
ROLES = ("grafo_migrador", "grafo_servicio", "grafo_negocio", "grafo_clientes")
_VARIABLE = {
    "grafo_migrador": "GRAFO_PG_CLAVE_MIGRADOR",
    "grafo_servicio": "GRAFO_PG_CLAVE_SERVICIO",
    "grafo_negocio": "GRAFO_PG_CLAVE_NEGOCIO",
    "grafo_clientes": "GRAFO_PG_CLAVE_CLIENTES",
}


@dataclass(frozen=True)
class Credenciales:
    """Las credenciales de la migración. Cada valor se guarda como `Secreto`: ningún `repr` los muestra."""

    admin: str
    claves: dict[str, str]

    def __post_init__(self) -> None:
        object.__setattr__(self, "admin", Secreto(self.admin))
        object.__setattr__(self, "claves", {rol: Secreto(clave) for rol, clave in self.claves.items()})

    @classmethod
    def del_entorno(cls) -> Credenciales:
        faltan = [v for v in ("GRAFO_PG_ADMIN", *_VARIABLE.values()) if not os.environ.get(v)]
        if faltan:
            raise SystemExit(f"faltan variables de entorno: {', '.join(faltan)} (sus valores no se imprimen)")
        return cls(os.environ["GRAFO_PG_ADMIN"], {rol: os.environ[v] for rol, v in _VARIABLE.items()})

    def dsn_de(self, rol: str) -> str:
        return Secreto(make_conninfo(self.admin, user=rol, password=self.claves[rol]))


def dsn_migrador_del_entorno() -> str:
    """El DSN de la siembra de rutina: solo la cuenta del migrador, nunca la llave maestra."""
    dsn = os.environ.get("GRAFO_PG_MIGRADOR", "")
    if not dsn:
        raise SystemExit("falta GRAFO_PG_MIGRADOR (el DSN de grafo_migrador; su valor no se imprime)")
    return Secreto(dsn)


def verificador_scram(clave: str, iteraciones: int = 4096) -> str:
    """El verificador SCRAM-SHA-256 que guarda Postgres (RFC 5802/7677), calculado aquí: la clave no viaja."""
    if not clave.isascii():
        raise ValueError("la clave tiene que ser ASCII (el verificador se calcula sin SASLprep)")
    sal = secrets.token_bytes(16)
    salada = hashlib.pbkdf2_hmac("sha256", clave.encode(), sal, iteraciones)
    cliente = hmac.new(salada, b"Client Key", hashlib.sha256).digest()
    servidor = hmac.new(salada, b"Server Key", hashlib.sha256).digest()
    return f"SCRAM-SHA-256${iteraciones}:{_b64(sal)}${_b64(hashlib.sha256(cliente).digest())}:{_b64(servidor)}"


def _b64(datos: bytes) -> str:
    return base64.b64encode(datos).decode()


def sentencia_rol(rol: str, existe: bool, clave: str) -> sql.Composed:
    verbo = sql.SQL("alter") if existe else sql.SQL("create")
    return sql.SQL("{} role {} login nosuperuser nobypassrls nocreaterole nocreatedb noinherit password {}").format(
        verbo, sql.Identifier(rol), sql.Literal(verificador_scram(clave))
    )


def crea_roles(c: Credenciales) -> None:
    base = conninfo_to_dict(c.admin).get("dbname") or "postgres"
    with psycopg.connect(c.admin, autocommit=True) as con:
        for rol in ROLES:
            existe = con.execute("select 1 from pg_roles where rolname = %s", (rol,)).fetchone()
            con.execute(sentencia_rol(rol, existe is not None, c.claves[rol]))
        con.execute(sql.SQL("grant create, connect on database {} to grafo_migrador").format(sql.Identifier(str(base))))
        for rol in ROLES[1:]:
            con.execute(
                sql.SQL("grant connect on database {} to {}").format(sql.Identifier(str(base)), sql.Identifier(rol))
            )
        con.execute(sql.SQL("revoke create on schema public from public"))
        # El dueño de la bitácora no inicia sesión: solo el superusuario puede actuar como él (`set role`).
        if not con.execute("select 1 from pg_roles where rolname = 'grafo_bitacora'").fetchone():
            con.execute("create role grafo_bitacora nologin nosuperuser nobypassrls nocreaterole nocreatedb")
        con.execute(sql.SQL("grant create on database {} to grafo_bitacora").format(sql.Identifier(str(base))))


def aplica_bitacora(c: Credenciales) -> None:
    """01-bitacora.sql como grafo_bitacora: el superusuario se pone su rol para que sea el dueño de todo."""
    with psycopg.connect(c.admin, autocommit=True) as con:
        con.execute("set role grafo_bitacora")
        con.execute((SEED / "01-bitacora.sql").read_text(encoding="utf-8"))


def aplica(dsn_migrador: str, archivo: str) -> None:
    with psycopg.connect(dsn_migrador, autocommit=True) as con:
        con.execute((SEED / archivo).read_text(encoding="utf-8"))


def instala(c: Credenciales) -> None:
    """Una vez, con la llave maestra: los roles, el conocimiento vacío y la bitácora con su dueño sin login."""
    crea_roles(c)
    aplica(c.dsn_de("grafo_migrador"), "01-schema.sql")
    aplica_bitacora(c)


def siembra(dsn_migrador: str) -> None:
    """En cada despliegue, solo como el migrador: el esquema del conocimiento y el seed. La bitácora no se toca."""
    try:
        aplica(dsn_migrador, "01-schema.sql")
    except psycopg.OperationalError as error:
        raise SystemExit(
            "la siembra no pudo entrar como grafo_migrador: ¿falta la instalación? Córrela una vez con "
            "`docker compose --profile grafo --profile grafo-instala run --rm grafo-instala`"
        ) from error
    aplica(dsn_migrador, "02-seed.sql")


def main(argv: list[str]) -> int:
    paso = argv[1] if len(argv) > 1 else ""
    if paso == "instala":
        instala(Credenciales.del_entorno())
        print("instala: roles sin SUPERUSER ni BYPASSRLS (claves por verificador SCRAM), conocimiento y bitácora")
    elif paso == "siembra":
        siembra(dsn_migrador_del_entorno())
        print("siembra: esquema del conocimiento y 02-seed.sql como grafo_migrador; la bitácora no se tocó")
    else:
        raise SystemExit("uso: python3 migra.py instala | siembra")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
