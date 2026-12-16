"""db.py sin base: el ensamblado de filas a la forma del contrato, la identidad y que importar no conecta.

Lo que solo la base puede demostrar (lo cargado es el recorte, roles, RLS, solo añadir) está en test_postgres.py.
"""

import db
from contrato import Conocimiento

FILAS = {
    "paquete": [{"version": "0.0.1", "procedencia": "prueba"}],
    "jurisdicciones": [{"codigo": "MX", "nombre": "Mexico"}],
    "dimensiones": [{"codigo": "fiscal", "nombre": "Fiscal", "vocabulario": ["deducible", "dudoso"], "frases": None}],
    "dominios": [
        {
            "clave": "mx-p",
            "nombre": "P",
            "jurisdiccion": "MX",
            "dimension": "fiscal",
            "cita": "publica",
            "corte": "2026-01-01",
            "procedencia": "p",
            "categorias": ["VIATICOS"],
        }
    ],
    "categorias": [
        {"clave": "VIATICOS", "nombre": "Viaticos", "descripcion": None, "keywords": ["hotel"], "exclusiones": []}
    ],
    "reglas": [
        {
            "clave": "R1",
            "jurisdiccion": "MX",
            "dimension": "fiscal",
            "titulo": "t",
            "texto_resumen": "x",
            "fuente_cita": "c",
            "fuente_url": "https://e.org",
            "source_version": "v1",
            "vigente_desde": "2014-01-01",
            "vigente_hasta": None,
            "reemplaza": None,
        }
    ],
    "impactos": [
        {
            "regla": "R1",
            "categoria": "VIATICOS",
            "regimen": "GENERAL",
            "veredicto_base": "deducible",
            "tope_monto": None,
            "tope_pct": None,
            "requisitos": ["CFDI"],
            "banderas": [],
            "parametros": {},
        }
    ],
}


def test_ensamblado_da_un_conocimiento_del_contrato():
    cargado = db.ensambla(FILAS)
    c = Conocimiento.model_validate(cargado.conocimiento)
    assert c.reglas[0].impactos[0].veredicto_base == "deducible"
    assert "source_version" not in cargado.conocimiento["reglas"][0]
    assert cargado.source_versions == ["v1"]


def test_identidad_unica_mixta_o_ausente():
    assert db.identidad(["v1", "v1"]) == "v1"
    assert db.identidad(["v1", "v2"]) == "mixta"
    assert db.identidad([]) is None


def test_importar_db_no_conecta():
    """Gotcha PRP-002: importar db (vía app) jamás abre conexiones."""
    import importlib

    import app  # noqa: F401

    assert importlib.reload(db) is db
