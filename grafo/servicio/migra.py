"""migra.py: deja un Postgres propio listo para el grafo. Idempotente: se puede correr dos veces.

Tres pasos, en orden:
1. `roles`: con el DSN de administración (el superusuario del contenedor local), crea o actualiza los cuatro roles
   con sus contraseñas, todos sin SUPERUSER, sin BYPASSRLS, sin CREATEROLE ni CREATEDB:
   - grafo_migrador (dueño de los esquemas, solo para migrar y sembrar);
   - grafo_servicio (lee el conocimiento);
   - grafo_negocio y grafo_clientes (su bitácora).
2. `esquema`: 01-schema.sql (el conocimiento) como grafo_migrador, y 01-bitacora.sql como su dueño sin login,
   grafo_bitacora: nadie que se conecte, tampoco el migrador, puede desactivar su disparador ni borrarla.
3. `siembra`: 02-seed.sql como grafo_migrador. Es una transacción, no borra reglas y no toca la bitácora: resembrar
   no es recrear el volumen.

Las contraseñas llegan por el entorno y no se imprimen nunca (GRAFO_PG_ADMIN, GRAFO_PG_CLAVE_MIGRADOR,
GRAFO_PG_CLAVE_SERVICIO, GRAFO_PG_CLAVE_NEGOCIO, GRAFO_PG_CLAVE_CLIENTES). `dsn_de` arma el DSN de cada rol a
partir del de administración.

Uso: python3 migra.py [roles|esquema|siembra|todo]   (por defecto, todo)
"""

from __future__ import annotations

import os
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


def crea_roles(c: Credenciales) -> None:
    base = conninfo_to_dict(c.admin).get("dbname") or "postgres"
    with psycopg.connect(c.admin, autocommit=True) as con:
        for rol in ROLES:
            existe = con.execute("select 1 from pg_roles where rolname = %s", (rol,)).fetchone()
            verbo = sql.SQL("alter") if existe else sql.SQL("create")
            con.execute(
                sql.SQL(
                    "{} role {} login nosuperuser nobypassrls nocreaterole nocreatedb noinherit password {}"
                ).format(verbo, sql.Identifier(rol), sql.Literal(c.claves[rol]))
            )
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


def aplica(c: Credenciales, archivo: str) -> None:
    with psycopg.connect(c.dsn_de("grafo_migrador"), autocommit=True) as con:
        con.execute((SEED / archivo).read_text(encoding="utf-8"))


def main(argv: list[str]) -> int:
    paso = argv[1] if len(argv) > 1 else "todo"
    c = Credenciales.del_entorno()
    if paso in ("roles", "todo"):
        crea_roles(c)
        print("roles: grafo_migrador, grafo_servicio, grafo_negocio, grafo_clientes (sin BYPASSRLS ni SUPERUSER)")
    if paso in ("esquema", "todo"):
        aplica(c, "01-schema.sql")
        aplica_bitacora(c)
        print("esquema: conocimiento (dueño grafo_migrador) y bitacora (dueño grafo_bitacora, sin login)")
    if paso in ("siembra", "todo"):
        aplica(c, "02-seed.sql")
        print("siembra: 02-seed.sql aplicado en una transacción; la bitácora no se tocó")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
