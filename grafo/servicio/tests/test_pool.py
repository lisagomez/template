"""El pool de conexiones (medido el 2026-12-17: abrir una por consulta era ~11 de ~14 ms por evaluación).

Reutiliza conexiones por rol, y si no da una a tiempo la consulta sigue por una conexión directa: nunca un 503 que
la base no causó.
"""

import pytest
from psycopg_pool import PoolTimeout

import db

pytestmark = pytest.mark.pg


def _pid(dsn: str) -> int:
    with db._conecta(dsn) as con:
        return con.info.backend_pid


def test_veinte_consultas_no_abren_veinte_conexiones(pg):
    dsn = pg.dsn("grafo_servicio")
    procesos = {_pid(dsn) for _ in range(20)}  # sin pool, cada consulta es un proceso de Postgres nuevo
    assert len(procesos) <= 3


def test_cada_rol_tiene_su_propio_pool(pg):
    negocio, clientes = pg.dsn("grafo_negocio"), pg.dsn("grafo_clientes")
    with db._conecta(negocio) as a, db._conecta(clientes) as b:
        usuarios = (a.execute("select current_user as u").fetchone(), b.execute("select current_user as u").fetchone())
    assert usuarios == ({"u": "grafo_negocio"}, {"u": "grafo_clientes"})


def test_si_el_pool_no_da_conexion_a_tiempo_la_consulta_sigue_por_una_directa(pg, monkeypatch):
    dsn = pg.dsn("grafo_servicio")
    pool = db._pool(dsn)

    def sin_conexion(timeout: float | None = None) -> None:
        raise PoolTimeout("el pool está reconectando")

    monkeypatch.setattr(pool, "getconn", sin_conexion)
    assert db.cuenta_reglas(dsn) > 0
