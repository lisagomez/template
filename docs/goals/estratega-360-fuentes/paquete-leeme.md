# Estratega 360

Agente estratega de negocios que negocia términos equilibrados entre **socios internos**, **aliados
verticales y transversales** y la **holding**: entrevista a cada parte (plan de vida, ingreso objetivo hoy
y a tres años, dedicación, tareas, aportaciones), mide lo que el negocio necesita y propone
participación, retribución mensual, anual y de largo plazo, estructura con alcances y límites de
responsabilidad, modelo NOVA (Nicho, Oferta, Vehículo, Atención), plan financiero, presupuesto y lista de
cumplimiento.

Todo corre sobre un caso de laboratorio: **Grupo Ceiba 360, empresa ficticia con personas ficticias y
cifras dummy**. Real hasta septiembre de 2026, plan hasta diciembre de 2031.

## Qué hay

| Carpeta | Qué es | Dónde va en el template |
|---|---|---|
| `motor/` | `supuestos.js` (el caso), `motor.js` (simulación mensual, participación, equilibrio, plan de vida) y `genera-seeds.js` | `tools/estratega-360/src/` (núcleo sin React, Next ni Supabase) |
| `dbt/estratega_360/` | Proyecto dbt (DuckDB local, Postgres/Supabase en producción): 20 staging, 4 intermediate, 23 marts, 26 pruebas, 14 modelos semánticos y 51 métricas | `tools/estratega-360/semantica/` |
| `tableros/` | Tres tableros en `estudio.dashboard/1` (ejecutivo, socios, NOVA) | `tools/estratega-360/laboratorio/tableros/` |
| `capa/` | `enchufe.json`, `composicion.json` y el manifiesto `producto.json` (plantilla 4) | `src/features/estratega-360/enchufe.json`, `productos/composiciones/estratega-360.json`, `productos/estratega-360.json` |
| `spec/spec.md` | Spec con requisitos en EARS, C3, C4 y fuera de alcance | `.claude/specs/016-estratega-360/spec.md` |
| `web/` | Prototipo de una sola página (`construye.sh` lo arma con el mismo motor) | pantallas del módulo en la capa |

## Cómo correrlo

```bash
node motor/genera-seeds.js                 # escribe los seeds (deterministas, semilla 360) y sus huellas
cd dbt/estratega_360
pip install "dbt-metricflow[dbt-duckdb]"   # probado con dbt-core 1.12.6, dbt-duckdb 1.11.1, dbt-metricflow 0.15.0, metricflow 0.213.0
export DBT_PROFILES_DIR=.
dbt build                                  # 93 nodos: seeds, modelos y pruebas
mf validate-configs                        # capa semántica contra el almacén
mf query --metrics ingresos,ebitda,margen_ebitda_pct --group-by metric_time__year \
  --where "{{ Dimension('finanzas_mes__terminos') }} = 'propuesta' and {{ Dimension('finanzas_mes__escenario') }} = 'base'"
cd ../../web && ./construye.sh             # arma estratega-360.html
```

Cada consulta lleva dos dimensiones de corrida: `terminos` (`inicial` o `propuesta`) y `escenario`
(`base`, `conservador`, `agresivo`).

## Qué se verificó (2026-10-28)

- `dbt build`: 93 de 93 en verde. Pruebas propias: el balance cuadra cada mes de cada corrida; la
  participación y el índice de equilibrio en SQL coinciden con el motor; no hay dividendo con pérdidas sin
  absorber y la reserva legal no pasa de 1/5 del capital (LGSM 19 y 20); los meses reales no cambian con
  los términos negociados; la suma por nicho cuadra con el grupo; la propuesta deja a las 10 partes en la
  banda 0.85 a 1.15.
- `mf validate-configs`: semántica, dimensiones, entidades, medidas y métricas validadas contra DuckDB.
- `enchufe.json` pasa `validaEnchufe` y la composición pasa `compone` de `tools/capa` (zod 4.6.1).
- Las 45 métricas del tablero del prototipo existen con el mismo nombre en `sem_metricas.yml`.
- El prototipo carga todas sus vistas sin errores en Chromium a 1360 px (claro) y 390 px (oscuro).
- Lo que no se midió: la ruta con Claude del tablero y del chat (solo corre dentro del visor de claude.ai).

## Resultado del caso (escenario base)

| | Términos iniciales | Propuesta del agente |
|---|---|---|
| Partes en la banda de equilibrio | 4 de 10 | 10 de 10 |
| Financiamiento puente máximo | $9.8 M | $9.8 M |
| Equilibrio operativo | nov 2027 | nov 2027 |
| ARR a dic 2031 | $107 M | $107 M |

La propuesta mueve cinco palancas: multiplicador del efectivo de 2.0 a 1.2 (la ronda pone precio al
capital); Salud de 8% a 5% de rev share y JV de 20% a 14%; Industria de 10% a 13%, JV de 35% y 40% del setup
por implementación; Faro con tope; participación virtual de Ortiz y Nube acotada.

## Supuestos y fuentes

Supuestos del caso en `motor/supuestos.js`, cada uno editable. Valores de referencia verificados el
2026-10-28: salario mínimo 2026 $315.04 diarios (frontera $440.87); UMA 2026 $117.31 diarios (INEGI, desde
el 1 de febrero de 2026); tasa objetivo de Banxico 6.50% (24 de septiembre de 2026); inflación general 3.42%
(primera quincena de septiembre de 2026); tope de la SAS 2026 $7,678,849.94 (conocimiento del template).
Reglas citadas: conocimiento del template (`tools/conocimiento`) y, por sembrar, LMV art. 13 (SAPI), LISR
art. 140 (10% sobre dividendos), LFT arts. 117 y 127 (PTU), LFPIORPI reformada DOF 16-07-2025 (beneficiario
controlador desde 25%) y LISR art. 94 (asimilados, cotejar vigencia).

Simplificaciones declaradas: ISR anual sin pagos provisionales ni ajuste inflacionario; PTU sobre la
utilidad del año; propiedad intelectual aportada fuera de balance; valor de salida a ARR × 3; WACC de 22%.
Nada de esto sustituye el dictamen de abogado y contador.
