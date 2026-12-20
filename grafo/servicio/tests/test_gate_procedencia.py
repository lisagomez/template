"""El gate de procedencia (gen_seed_sql.validar) y el SQL que genera.

Antes era la prueba del mecanismo de `_bajas` de Hermes: el upsert no borraba y `_bajas` emitía un DELETE. Al llevar
el grafo al contrato de la casa, `_bajas` deja de existir (RF-14): retirar una regla es cerrar su `vigente_hasta`, y
la fuente única la conserva para juzgar hechos anteriores. Lo que aquí se fija:
- el gate valida el VOCABULARIO DE CADA DIMENSIÓN (RF-1): acepta `escalar_al_experto` en soporte_sap y `bloquea` en
  estilo-guion, que el enum global de Hermes rechazaba, y rechaza `deducible` en regulatorio, que Hermes aceptaba;
- un `_bajas` no pasa;
- el SQL nunca borra reglas ni toca la bitácora, y entra en una sola transacción.
"""

import copy
import importlib.util
import json
from pathlib import Path

SEED_DIR = Path(__file__).resolve().parent.parent / "seed"

_spec = importlib.util.spec_from_file_location("gen_seed_sql", SEED_DIR / "gen_seed_sql.py")
gen = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(gen)

SEED = json.loads((SEED_DIR / "reglas.json").read_text(encoding="utf-8"))


def _seed_minimo(dimension="fiscal", vocabulario=("deducible", "no_deducible", "dudoso"), veredicto="dudoso", **extra):
    base = {
        "_meta": {"source_version": "v-test"},
        "version": "0.0.1",
        "procedencia": "prueba",
        "jurisdicciones": [{"codigo": "MX", "nombre": "Mexico"}],
        "dimensiones": [{"codigo": dimension, "nombre": "Dim", "vocabulario": list(vocabulario)}],
        "dominios": [
            {
                "clave": "mx-prueba",
                "nombre": "Prueba",
                "jurisdiccion": "MX",
                "dimension": dimension,
                "cita": "publica",
                "corte": "2026-01-01",
                "procedencia": "prueba",
                "categorias": ["C1"],
            }
        ],
        "categorias": [{"clave": "C1", "nombre": "Cat", "keywords": ["kw unica"]}],
        "reglas": [
            {
                "clave": "MX-TEST-1",
                "jurisdiccion": "MX",
                "dimension": dimension,
                "titulo": "t",
                "texto_resumen": "x",
                "fuente_cita": "Cita",
                "fuente_url": "https://example.org",
                "vigente_desde": "2020-01-01",
                "vigente_hasta": None,
                "impactos": [
                    {
                        "categoria": "C1",
                        "regimen": "GENERAL",
                        "veredicto_base": veredicto,
                        "requisitos": ["r"],
                        "banderas": [],
                        "parametros": {},
                    }
                ],
            }
        ],
    }
    base.update(extra)
    return base


# --- el gate -------------------------------------------------------------------------------------------------


def test_el_seed_generado_del_pin_pasa_el_gate():
    assert gen.validar(SEED) == []


def test_el_seed_minimo_pasa_el_gate():
    assert gen.validar(_seed_minimo()) == []


def test_vocabulario_propio_de_cada_dimension_pasa():
    """Lo que el enum global de Hermes rechazaba (medido: 6 impactos del pin de 19 dominios)."""
    sap = ("solucion_conocida", "escalar_al_experto")
    assert gen.validar(_seed_minimo("soporte_sap", sap, "escalar_al_experto")) == []
    assert gen.validar(_seed_minimo("estilo-guion", ("bloquea",), "bloquea")) == []


def test_un_veredicto_ajeno_a_su_dimension_no_pasa():
    """Contraprueba de RF-1: `deducible` en regulatorio pasaba el gate de Hermes."""
    errores = gen.validar(_seed_minimo("regulatorio", ("permitido", "no_permitido", "dudoso"), "deducible"))
    assert any(e.startswith("veredicto_fuera_de_vocabulario MX-TEST-1") for e in errores), errores


def test_dudoso_no_existe_en_soporte_sap():
    errores = gen.validar(_seed_minimo("soporte_sap", ("solucion_conocida", "escalar_al_experto"), "dudoso"))
    assert any(e.startswith("veredicto_fuera_de_vocabulario") for e in errores), errores


def test_bajas_no_pasan_el_gate():
    errores = gen.validar(_seed_minimo(_bajas=["MX-VIEJA"]))
    assert any(e.startswith("baja_por_borrado MX-VIEJA") for e in errores), errores


def test_sin_source_version_es_error():
    errores = gen.validar(_seed_minimo(_meta={}))
    assert any("source_version" in e for e in errores), errores


def test_vigente_hasta_antes_de_desde_es_error():
    seed = _seed_minimo()
    seed["reglas"][0]["vigente_hasta"] = "2019-01-01"
    assert any("vigente_hasta < vigente_desde" in e for e in gen.validar(seed))


def test_impacto_duplicado_es_error():
    seed = _seed_minimo()
    seed["reglas"][0]["impactos"].append(copy.deepcopy(seed["reglas"][0]["impactos"][0]))
    assert any("impacto duplicado" in e for e in gen.validar(seed))


def test_monto_sin_verificar_es_error():
    seed = _seed_minimo()
    seed["reglas"][0]["impactos"][0]["tope_monto"] = 1000
    assert any(e.startswith("monto_sin_verificar") for e in gen.validar(seed))


# --- el SQL --------------------------------------------------------------------------------------------------


def test_el_sql_es_una_sola_transaccion():
    sql = gen.generar_sql(SEED)
    lineas = [x for x in sql.splitlines() if x and not x.startswith("--")]
    assert (lineas[0], lineas[-1]) == ("begin;", "commit;")


def test_el_sql_nunca_borra_reglas_ni_toca_la_bitacora():
    sql = gen.generar_sql(SEED).lower()
    assert "delete from conocimiento.reglas" not in sql
    assert "bitacora." not in sql  # el esquema; la palabra sí sale en el conocimiento (residuos peligrosos)
    assert "truncate " not in sql and "drop table" not in sql and "drop schema" not in sql


def test_el_sql_lleva_la_identidad_en_cada_regla():
    sql = gen.generar_sql(SEED)
    assert sql.count(SEED["_meta"]["source_version"]) >= len(SEED["reglas"])
