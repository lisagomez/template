"""Tests del motor puro: clasificación, vigencia, rectora, topes, contradicción, agregación e invariante de fuente.
Sin base, sin red.

Llevadas al contrato de la casa al importar (cambios declarados en evaluador.py): donde Hermes decía
`estado: dudoso` por falta de regla, conflicto o tope, ahora hay `veredicto: None` y un `motivo`. El `dudoso` que
dicta una regla sigue siendo un veredicto: es parte del vocabulario fiscal.
"""

from apoyo import CATEGORIAS, conocimiento_con, evalua, fuentes

from evaluador import DISCLAIMER, RAZON_SIN_REGLA, clasificar

CTX_2026 = {"jurisdiccion": "MX", "dimension": "fiscal", "regimen": "PM_TITULO_II", "fecha": "2026-06-15"}


def ev(conceptos, **ctx):
    return evalua(conceptos, {**CTX_2026, **ctx})


# --- Clasificación determinista ------------------------------------------------------------------------------


def test_clasifica_por_keyword():
    assert clasificar("Hospedaje en hotel CDMX", CATEGORIAS) == "VIATICOS"
    assert clasificar("Honorarios contables del mes", CATEGORIAS) == "SERVICIOS_PROFESIONALES"
    assert clasificar("Laptop para desarrollo", CATEGORIAS) == "EQUIPO_DE_COMPUTO"


def test_clasifica_con_acentos():
    assert clasificar("Boleto de avión a Monterrey", CATEGORIAS) == "VIATICOS"
    assert clasificar("Crédito bancario, intereses", CATEGORIAS) == "INTERESES"


def test_frontera_de_palabra():
    # "interesante" NO debe casar la keyword "interes"
    assert clasificar("Platica interesante de ventas", CATEGORIAS) is None


def test_keyword_mas_larga_gana():
    assert clasificar("Renta de oficina en Polanco", CATEGORIAS) == "ARRENDAMIENTO"


def test_no_clasificable():
    assert clasificar("Ajuste contable interno XYZ", CATEGORIAS) is None


# --- Fail-safe: sin regla aplicable no hay veredicto -------------------------------------------------------


def test_sin_regla_aplicable_no_da_veredicto():
    c = ev([{"descripcion": "Ajuste contable interno XYZ"}])["conceptos"][0]
    assert (c["motivo"], c["veredicto"], c["fuente"]) == ("sin_regla", None, None)
    assert c["razon"] == RAZON_SIN_REGLA
    # los requisitos generales (CFDI etc.) siguen aplicando al checklist
    assert any("CFDI" in req for req in c["checklist"])


# --- Vigencia a fecha de operación ---------------------------------------------------------------------------


def test_vigencia_28_xxxii_no_aplica_antes_de_2020():
    antes = ev([{"descripcion": "Intereses del credito"}], fecha="2019-06-01")
    despues = ev([{"descripcion": "Intereses del credito"}], fecha="2021-06-01")
    assert "MX-LISR-28-XXXII" not in {f["clave"] for f in fuentes(antes)}
    assert "MX-LISR-28-XXXII" in {f["clave"] for f in fuentes(despues)}


def test_vigencia_criterio_sat_desde_2026():
    antes = ev([{"descripcion": "Viaticos: hotel en Guadalajara"}], fecha="2025-06-01")
    despues = ev([{"descripcion": "Viaticos: hotel en Guadalajara"}], fecha="2026-06-01")
    assert all(f["clave"] != "MX-SAT-CRIT-VIATICOS" for f in fuentes(antes))
    assert any(f["clave"] == "MX-SAT-CRIT-VIATICOS" for f in fuentes(despues))


# --- Veredictos con fuente citada ----------------------------------------------------------------------------


def test_honorarios_deducible_con_fuente():
    c = ev([{"descripcion": "Honorarios de consultoria fiscal"}])["conceptos"][0]
    assert (c["motivo"], c["veredicto"]) == ("regla", "deducible")
    assert c["fuente"]["clave"] == "MX-LISR-27-V"
    assert "27" in c["fuente"]["cita"]
    assert c["fuente"]["url"].startswith("https://")
    assert any("10%" in req or "retencion" in req.lower() for req in c["checklist"])


def test_equipo_computo_la_regla_dice_dudoso_con_bandera_depreciacion():
    c = ev([{"descripcion": "MacBook para la disenadora", "importe": 45000}])["conceptos"][0]
    assert (c["motivo"], c["veredicto"]) == ("regla", "dudoso")
    assert any("30%" in b for b in c["banderas"])
    assert c["fuente"]["clave"] == "MX-LISR-34-VII"


def test_combustible_la_regla_dice_dudoso_con_bandera_efectivo():
    c = ev([{"descripcion": "Carga de gasolina magna"}])["conceptos"][0]
    assert (c["motivo"], c["veredicto"]) == ("regla", "dudoso")
    assert any("efectivo" in b.lower() for b in c["banderas"])


# --- Regla rectora, contradicción y topes (fixtures sintéticos) ---------------------------------------------


def _regla(clave, desde, veredicto, categoria="VIATICOS", tope_monto=None, hasta=None):
    return {
        "clave": clave,
        "jurisdiccion": "MX",
        "dimension": "fiscal",
        "titulo": f"Regla {clave}",
        "texto_resumen": "x",
        "fuente_cita": f"Cita {clave}",
        "fuente_url": "https://example.org/ley",
        "vigente_desde": desde,
        "vigente_hasta": hasta,
        "impactos": [
            {
                "categoria": categoria,
                "regimen": "PM_TITULO_II",
                "veredicto_base": veredicto,
                "tope_monto": tope_monto,
                "requisitos": [f"req-{clave}"],
                "banderas": [],
                "parametros": {"verificar": True} if tope_monto is not None else {},
            }
        ],
    }


def _ev_con(reglas, conceptos):
    return evalua(conceptos, CTX_2026, conocimiento_con(reglas))["conceptos"][0]


def test_rectora_es_la_mas_reciente():
    c = _ev_con(
        [_regla("R-VIEJA", "2014-01-01", "dudoso"), _regla("R-NUEVA", "2020-01-01", "dudoso")],
        [{"descripcion": "hotel"}],
    )
    assert c["fuente"]["clave"] == "R-NUEVA"


def test_contradiccion_no_da_veredicto_y_lleva_bandera():
    c = _ev_con(
        [_regla("R-SI", "2014-01-01", "deducible"), _regla("R-NO", "2020-01-01", "no_deducible")],
        [{"descripcion": "hotel"}],
    )
    assert (c["motivo"], c["veredicto"]) == ("conflicto", None)
    assert c["fuente"]["clave"] == "R-NO"
    assert any("conflicto" in b for b in c["banderas"])


def test_regla_derogada_no_rige():
    c = _ev_con(
        [
            _regla("R-DEROGADA", "2020-01-01", "no_deducible", hasta="2023-12-31"),
            _regla("R-VIVA", "2014-01-01", "deducible"),
        ],
        [{"descripcion": "hotel"}],
    )
    assert (c["motivo"], c["veredicto"]) == ("regla", "deducible")
    assert c["fuente"]["clave"] == "R-VIVA"


def test_importe_sobre_tope_no_da_veredicto():
    c = _ev_con(
        [_regla("R-TOPE", "2014-01-01", "deducible", tope_monto=850)], [{"descripcion": "hotel", "importe": 2000}]
    )
    assert (c["motivo"], c["veredicto"]) == ("tope_excedido", None)
    assert any("tope" in b.lower() for b in c["banderas"])


def test_el_tope_acota_cualquier_veredicto_no_solo_deducible():
    """Cambio declarado frente a Hermes: allí el tope solo degradaba `deducible`."""
    c = _ev_con(
        [_regla("R-TOPE", "2014-01-01", "no_deducible", tope_monto=850)], [{"descripcion": "hotel", "importe": 2000}]
    )
    assert (c["motivo"], c["veredicto"]) == ("tope_excedido", None)


def test_importe_bajo_tope_sigue_deducible():
    c = _ev_con(
        [_regla("R-TOPE", "2014-01-01", "deducible", tope_monto=850)], [{"descripcion": "hotel", "importe": 500}]
    )
    assert (c["motivo"], c["veredicto"]) == ("regla", "deducible")


# --- Agregación de factura -----------------------------------------------------------------------------------


def test_agregacion_uniforme():
    r = ev([{"descripcion": "Honorarios de consultoria"}, {"descripcion": "Honorarios del notario"}])
    assert r["veredicto_global"] == "deducible"


def test_agregacion_mixta_no_da_veredicto_global():
    r = ev([{"descripcion": "Honorarios de consultoria"}, {"descripcion": "Carga de gasolina"}])
    assert r["veredicto_global"] is None


# --- Invariantes de la respuesta -----------------------------------------------------------------------------


def test_disclaimer_siempre():
    assert ev([{"descripcion": "Honorarios"}])["disclaimer"] == DISCLAIMER
    assert ev([{"descripcion": "zzz sin categoria"}])["disclaimer"] == DISCLAIMER


def test_invariante_fuente():
    """Cero afirmación sin fuente: todo veredicto lleva fuente citada; sin fuente no hay veredicto."""
    r = ev(
        [
            {"descripcion": "Honorarios de consultoria"},
            {"descripcion": "Carga de gasolina"},
            {"descripcion": "Ajuste interno XYZ"},
            {"descripcion": "Donativo a la Cruz Roja"},
        ]
    )
    for c in r["conceptos"]:
        if c["veredicto"] is not None:
            assert c["fuente"] is not None, c
        if c["fuente"] is not None:
            assert c["fuente"]["cita"] and c["fuente"]["url"] and c["fuente"]["vigencia"]["desde"]
        else:
            assert c["veredicto"] is None and c["razon"] == RAZON_SIN_REGLA


def test_fuentes_deduplicadas():
    r = ev([{"descripcion": "Honorarios A"}, {"descripcion": "Honorarios B"}])
    for c in r["conceptos"]:
        claves = [f["clave"] for f in c["fuentes"]]
        assert len(claves) == len(set(claves))


def test_la_fecha_que_falta_se_dice():
    """RF-13: un hecho sin fecha se juzga con la de la consulta, y la respuesta lo dice."""
    sin = {k: v for k, v in CTX_2026.items() if k != "fecha"}
    r = evalua([{"descripcion": "Honorarios"}], sin, hoy="2026-06-15")
    assert (r["contexto"]["fecha"], r["contexto"]["fecha_supuesta"]) == ("2026-06-15", True)
    assert ev([{"descripcion": "Honorarios"}])["contexto"]["fecha_supuesta"] is False
