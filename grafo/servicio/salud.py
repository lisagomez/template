"""La salud del conocimiento: un grafo desactualizado miente con certeza.

Es la de Hermes en e122f54 (`evaluador.salud_conocimiento`, el cron `revisar-vigencias.py`), no la de 97d9f9e. Al
leer el paquete, Hermes ya la había traducido:
- una regla cerrada NO es un error: la fuente única retira cerrando `vigente_hasta` y la conserva para juzgar hechos
  anteriores;
- el hueco real es `sin_reemplazo`: categorías de una regla cerrada que ninguna regla viva del mismo ámbito cubre hoy.
  Un hecho de hoy de esa categoría cae al fallo tipado. **Solo eso alerta.**

Lo que añade el contrato:
- **la fecha de corte de cada dominio** y cuántos días tiene. No alerta, porque nadie ha fijado todavía a partir
  de cuántos días un corte es viejo, y esa cifra no se inventa aquí;
- **la cita**: una regla de un ámbito interno no expone su `cita` en la salud.
"""

from __future__ import annotations

from datetime import date

from contrato import Conocimiento, Regla
from publica import cita_de_regla
from schemas import SaludConocimiento


def _vigente(r: Regla, dia: str) -> bool:
    return r.vigente_desde <= dia and (r.vigente_hasta is None or dia <= r.vigente_hasta)


def _cubiertas_hoy(c: Conocimiento, hoy: str) -> dict[tuple[str, str], set[str]]:
    cubiertas: dict[tuple[str, str], set[str]] = {}
    for r in c.reglas:
        if _vigente(r, hoy):
            cubiertas.setdefault((r.jurisdiccion, r.dimension), set()).update(
                i.categoria for i in r.impactos if i.categoria is not None
            )
    return cubiertas


def _vencidas(c: Conocimiento, hoy: str) -> list[dict[str, object]]:
    cubiertas = _cubiertas_hoy(c, hoy)
    vencidas: list[dict[str, object]] = []
    for r in c.reglas:
        if r.vigente_hasta is not None and r.vigente_hasta < hoy:
            propias = {i.categoria for i in r.impactos if i.categoria is not None}
            hueco = sorted(propias - cubiertas.get((r.jurisdiccion, r.dimension), set()))
            vencidas.append({"clave": r.clave, "vigente_hasta": r.vigente_hasta, "sin_reemplazo": hueco})
    return vencidas


def _pendientes(c: Conocimiento) -> list[dict[str, object]]:
    pendientes: list[dict[str, object]] = []
    for r in c.reglas:
        interna = cita_de_regla(c, r) == "interna"
        for i in r.impactos:
            if i.parametros.get("verificar") is True:
                pendientes.append(
                    {
                        "regla": r.clave,
                        "cita": None if interna else r.fuente_cita,
                        "categoria": i.categoria,
                        "parametros": {} if interna else {k: v for k, v in i.parametros.items() if k != "verificar"},
                    }
                )
    return pendientes


def salud_conocimiento(c: Conocimiento, source_versions: list[str], hoy: date) -> SaludConocimiento:
    dia = hoy.isoformat()
    vencidas = _vencidas(c, dia)
    pendientes = _pendientes(c)
    ambitos: dict[tuple[str, str], int] = {}
    for r in c.reglas:
        ambitos[(r.jurisdiccion, r.dimension)] = ambitos.get((r.jurisdiccion, r.dimension), 0) + 1
    huecos = [v for v in vencidas if v["sin_reemplazo"]]
    cortes = [
        {"dominio": d.clave, "corte": d.corte, "dias": (hoy - date.fromisoformat(d.corte)).days}
        for d in sorted(c.dominios, key=lambda d: (d.corte, d.clave))
    ]
    return SaludConocimiento.model_validate(
        {
            "generado": dia,
            "source_versions": sorted(set(source_versions)),
            "reglas_total": len(c.reglas),
            "reglas_vencidas": vencidas,
            "verificar_pendientes": pendientes,
            "ambitos": [{"jurisdiccion": j, "dimension": d, "reglas": n} for (j, d), n in sorted(ambitos.items())],
            "cortes": cortes,
            "alerta": bool(huecos),
            "advertencia": f"{len(pendientes)} montos/topes sin cotejo contra fuente oficial" if pendientes else None,
        }
    )
