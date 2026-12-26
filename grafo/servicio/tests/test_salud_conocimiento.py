"""La salud del conocimiento (salud.py): la de Hermes en e122f54, sobre el contrato.

Dos caminos que tienen que contar lo mismo sobre el mismo recorte: `salud_conocimiento` (los modelos del contrato) y
un conteo independiente escrito aquí sobre el JSON crudo, sin importar nada del servicio. Solo un hueco real
(`sin_reemplazo`) alerta; una regla cerrada con reemplazo no.
"""

import json
from datetime import date
from pathlib import Path

from apoyo import CONOCIMIENTO, conocimiento_con

from salud import salud_conocimiento

RECORTE = json.loads(
    (Path(__file__).resolve().parent.parent / "seed" / "paquete" / "recorte.json").read_text(encoding="utf-8")
)
HOY = date(2026, 12, 16)


def _regla(clave, desde="2014-01-01", hasta=None, verificar=False, jur="MX", dim="fiscal", cat=None):
    return {
        "clave": clave,
        "jurisdiccion": jur,
        "dimension": dim,
        "titulo": "t",
        "texto_resumen": "x",
        "fuente_cita": f"Cita {clave}",
        "fuente_url": "https://example.org",
        "vigente_desde": desde,
        "vigente_hasta": hasta,
        "impactos": [
            {
                "categoria": cat,
                "regimen": "GENERAL",
                "veredicto_base": None if cat is None else "deducible",
                "requisitos": ["r"],
                "banderas": [],
                "parametros": {"tope": 100, "verificar": True} if verificar else {},
            }
        ],
    }


def _conteo_independiente(recorte, hoy):
    """El segundo camino: sobre el JSON crudo, con comparaciones de texto y sin el servicio."""
    dia = hoy.isoformat()
    viva = lambda r: r["vigente_desde"] <= dia and (r["vigente_hasta"] is None or dia <= r["vigente_hasta"])  # noqa: E731
    cubiertas = {}
    for r in recorte["reglas"]:
        if viva(r):
            cubiertas.setdefault((r["jurisdiccion"], r["dimension"]), set()).update(
                i["categoria"] for i in r["impactos"] if i["categoria"]
            )
    cerradas, huecos = 0, 0
    for r in recorte["reglas"]:
        if r["vigente_hasta"] is not None and r["vigente_hasta"] < dia:
            cerradas += 1
            propias = {i["categoria"] for i in r["impactos"] if i["categoria"]}
            huecos += bool(propias - cubiertas.get((r["jurisdiccion"], r["dimension"]), set()))
    sin_cotejar = sum(1 for r in recorte["reglas"] for i in r["impactos"] if i["parametros"].get("verificar") is True)
    return {
        "reglas": len(recorte["reglas"]),
        "cerradas": cerradas,
        "huecos": huecos,
        "sin_cotejar": sin_cotejar,
        "dominios": len(recorte["dominios"]),
        "corte_mas_viejo": min(d["corte"] for d in recorte["dominios"]),
    }


def test_dos_caminos_cuentan_lo_mismo_sobre_el_pin():
    s = salud_conocimiento(CONOCIMIENTO, ["v"], HOY).model_dump()
    otro = _conteo_independiente(RECORTE, HOY)
    assert s["reglas_total"] == otro["reglas"] == 104
    assert len(s["reglas_vencidas"]) == otro["cerradas"]
    assert sum(bool(v["sin_reemplazo"]) for v in s["reglas_vencidas"]) == otro["huecos"]
    assert len(s["verificar_pendientes"]) == otro["sin_cotejar"]
    assert len(s["cortes"]) == otro["dominios"] == 19
    assert s["cortes"][0]["corte"] == otro["corte_mas_viejo"]
    assert s["alerta"] is (otro["huecos"] > 0)


def test_detecta_vencidas_y_pendientes():
    c = conocimiento_con(
        [
            _regla("R-VIVA"),
            _regla("R-VENCIDA", hasta="2020-12-31"),
            _regla("R-PENDIENTE", verificar=True),
            _regla("R-CO", jur="CO"),
        ]
    )
    s = salud_conocimiento(c, ["v-test"], date(2026, 7, 2)).model_dump()
    assert [v["clave"] for v in s["reglas_vencidas"]] == ["R-VENCIDA"]
    assert [p["regla"] for p in s["verificar_pendientes"]] == ["R-PENDIENTE"]
    assert "verificar" not in s["verificar_pendientes"][0]["parametros"]
    assert {"jurisdiccion": "CO", "dimension": "fiscal", "reglas": 1} in s["ambitos"]
    assert s["advertencia"]


def test_vencida_con_reemplazo_no_alerta_y_sin_reemplazo_si():
    """Solo añadir: cerrar una regla no es error si otra viva cubre su categoría hoy."""
    con = conocimiento_con(
        [_regla("R-2010", hasta="2025-03-20", cat="VIATICOS"), _regla("R-2025", desde="2025-03-21", cat="VIATICOS")]
    )
    sin = conocimiento_con([_regla("R-2010", hasta="2025-03-20", cat="VIATICOS")])
    s_con, s_sin = salud_conocimiento(con, ["v"], HOY).model_dump(), salud_conocimiento(sin, ["v"], HOY).model_dump()
    assert s_con["reglas_vencidas"][0]["sin_reemplazo"] == [] and s_con["alerta"] is False
    assert s_sin["reglas_vencidas"][0]["sin_reemplazo"] == ["VIATICOS"] and s_sin["alerta"] is True


def test_un_ambito_interno_no_expone_su_cita_en_la_salud():
    regla = _regla("SAP-X", dim="soporte_sap", verificar=True, cat="SAP_DUMP_MESSAGE_TYPE_UNKNOWN")
    regla["impactos"][0]["veredicto_base"] = "escalar_al_experto"
    s = salud_conocimiento(conocimiento_con([regla]), ["v"], HOY).model_dump()
    assert s["verificar_pendientes"][0]["cita"] is None


def test_la_identidad_mixta_se_ve_en_la_salud():
    assert salud_conocimiento(CONOCIMIENTO, ["b", "a", "a"], HOY).source_versions == ["a", "b"]
