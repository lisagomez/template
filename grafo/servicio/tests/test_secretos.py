"""Ningún DSN ni token sale en un `repr` ni en la explicación de una aserción que falla.

El 2026-12-16 una contraprueba corrida con `--tb=line` imprimió las contraseñas del Postgres de prueba: la introspección
de pytest mostró `dsn("grafo_clientes")` y `Credenciales(...)` con sus valores. Estas pruebas lo cierran, y cada una
tiene su contraprueba: sin `Secreto.__repr__`, caen.
"""

import pytest
from psycopg.conninfo import conninfo_to_dict

from ajustes import Ajustes
from migra import Credenciales

CLAVE_ADMIN = "clave-admin-que-no-debe-salir-0123456789"
CLAVE_ROL = "clave-de-rol-que-no-debe-salir-9876543210"
TOKEN = "token-de-vertical-que-no-debe-salir-abcdef"


def _credenciales() -> Credenciales:
    admin = f"host=127.0.0.1 dbname=grafo user=postgres password={CLAVE_ADMIN}"
    return Credenciales(admin, {"grafo_servicio": CLAVE_ROL})


def _ajustes() -> Ajustes:
    dsn = f"host=127.0.0.1 dbname=grafo user=grafo_negocio password={CLAVE_ROL}"
    return Ajustes(dsn, {"negocio": dsn, "clientes": dsn}, {"negocio": TOKEN, "clientes": TOKEN + "-otro"})


def test_el_repr_de_las_credenciales_y_los_ajustes_no_lleva_ningun_valor():
    for texto in (repr(_credenciales()), repr(_ajustes()), repr(_credenciales().dsn_de("grafo_servicio"))):
        assert CLAVE_ADMIN not in texto and CLAVE_ROL not in texto and TOKEN not in texto
        assert "<secreto de" in texto


def test_una_asercion_que_cae_no_imprime_el_dsn():
    c = _credenciales()
    with pytest.raises(AssertionError) as caida:
        assert c.dsn_de("grafo_servicio") == "otro dsn"  # la introspección de pytest explica esta línea
    assert CLAVE_ROL not in str(caida.value) and CLAVE_ADMIN not in str(caida.value)


def test_una_asercion_que_cae_no_imprime_los_ajustes():
    a = _ajustes()
    with pytest.raises(AssertionError) as caida:
        assert a.tokens["negocio"] == "otro token"
    assert TOKEN not in str(caida.value)


def test_el_valor_sigue_funcionando_donde_se_usa():
    dsn = _credenciales().dsn_de("grafo_servicio")
    assert conninfo_to_dict(dsn)["password"] == CLAVE_ROL  # psycopg lo lee entero
    assert _ajustes().vertical_de(f"Bearer {TOKEN}") == "negocio"  # y hmac compara el token
