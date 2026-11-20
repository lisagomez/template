# Cash inflow y cash outflow: alineación y fórmulas

Red dental multiespecialidad con aseguradoras (Ocluma OS). Complementa `claude/ingreso-contratado-formula.md`. Definiciones gobernadas en la capa semántica (MetricFlow).

## 1. Principio de alineación: tres relojes, un hilo

| Reloj | Evento | Métrica | Fecha que agrega |
|---|---|---|---|
| Producción | Procedimiento realizado | Producción bruta | `fecha_servicio` |
| Devengo | Derecho de cobro a tarifa contratada | Ingreso contratado (IC) | `fecha_servicio` |
| Caja | Dinero en banco | Cash inflow / outflow | `fecha_valor` (estado de cuenta) |

Regla: todo movimiento de caja se liga a su origen devengado (cobro → reclamación/procedimiento; pago → CFDI del proveedor o gasto). Así cada cifra se lee de dos formas:
- **Por periodo de caja** (`fecha_valor`): cuánto entró o salió en el mes. Es la que manda para liquidez.
- **Por cohorte de servicio** (`fecha_servicio` del origen): cuánto se ha cobrado de lo producido en el mes M. Es la que mide la calidad de cobranza.

Convención de signo: inflow y outflow se reportan como magnitudes positivas; `flujo_neto = inflow − outflow`. En el fct se guarda `monto_firmado_mxn` (+ entrada, − salida).

## 2. Cash inflow (unidad)

```
CI_t = C_aseg + C_cap + C_pac + C_fin + C_otros
```
- **C_aseg**: remesas de aseguradoras aplicadas a reclamaciones (parte aseguradora de la tarifa de convenio).
- **C_cap**: Σ contratos capitados (Miembros × PMPM ± ajustes de padrón). Se cobra con o sin uso, por adelantado o mes vencido según contrato.
- **C_pac**: copagos, coaseguro y deducibles (parte paciente de la tarifa de convenio) + privados (precio de lista × (1 − d)) + anticipos de planes (ortodoncia, implantes).
- **C_fin**: financiamiento al paciente, en bruto; la comisión de la financiera va como outflow.
- Intereses cobrados → inversión. Créditos y aportaciones → financiamiento.

En PPO/tabulador: `Tarifa_convenio = Parte aseguradora + Responsabilidad del paciente`. La parte paciente entra el día del servicio; la de aseguradora, a DSO de cada pagador.

### Puente IC → cobros (identidad de cuentas por cobrar)
```
Cobros operativos_t = IC_t − Castigos_t − ΔCxC_t + ΔAnticipos_t
Cobros aplicados a servicios_t = IC_t − Castigos_t − ΔCxC_t      (= cobros − ΔAnticipos)
```
- Castigos = denegaciones definitivas + incobrables de pacientes. El ajuste contractual (lista → tarifa) nunca toca caja porque ya se excluyó del IC.
- ΔAnticipos = cambio en el pasivo por anticipos (cobros antes de prestar el servicio).

### Proyección (Agente Finanzas, 13 semanas)
```
C_aseg esperado_t = Σ_a Σ_k IC_aseg(a, t−k) × (1 − den_a) × p(a, k)      con Σ_k p(a, k) = 1
DSO_a = CxC_a ÷ (IC_aseg_a ÷ días del periodo)
```
p(a, k) es la curva de cobranza de cada aseguradora (fracción cobrada k meses después del servicio).

## 3. Cash outflow (unidad)

```
CO_t = CO_operación + CO_inversión + CO_financiamiento
```
**Operación**
- Honorarios a especialistas (en el prototipo, sobre lo cobrado). Si el especialista es persona física, la clínica retiene ISR (10 % en actividades profesionales, 1.25 % en RESICO) y lo entera al SAT el mes siguiente: dos salidas en fechas distintas.
- Laboratorio dental e insumos: se paga la compra, no el consumo (`Compras = Consumo + ΔInventario`).
- Nómina y cargas (IMSS, INFONAVIT, ISN), marketing local, comisiones de terminal y financiera.
- Regalías (6 % del cobrado), fondo de marketing (% del cobrado) y fee tecnológico ($9,500 al mes).
- Impuestos: pagos provisionales de ISR, retenciones enteradas, PTU e IVA neto si aplica.
- Renta: en la vista gerencial (four-wall) es operación; en el estado NIF B-2 los pagos de arrendamiento van a financiamiento (NIF D-5).

**Inversión**: equipo (sillones, rayos X, escáner), obra y remodelación, cuota inicial de franquicia ($380,000 en t0).
**Financiamiento**: amortización e intereses de créditos, pagos de arrendamiento (vista NIF), distribuciones al socio.

### Puente costos devengados → pagos
```
Pagos operativos_t = (Costo de atención + Opex)_devengado_t − ΔCxP_t + ΔInventario_t + ΔPrepagos_t + Impuestos pagados_t
```
Se excluyen partidas sin efectivo: depreciación, amortización de la cuota inicial, provisiones.

### IVA
Un cirujano dentista con título, como persona física o sociedad civil, presta servicios exentos (art. 15 fr. XIV LIVA, art. 41 RLIVA): no hay IVA en el inflow y el IVA de laboratorio e insumos no se acredita, se vuelve costo. Una clínica constituida como S.A. de C.V. traslada 16 %: el IVA entra con el cobro y sale en la declaración mensual; es flujo de paso y no forma parte del IC. Confirmar la figura de cada unidad con el contador.

## 4. Neto, EBITDA y cash-on-cash

```
EBITDA_devengado = IC − Castigos − Costo de atención − Opex
FCO   = CI_operación − CO_operación
      = EBITDA_devengado − ΔCT − Impuestos pagados
ΔCT   = ΔCxC + ΔInventario + ΔPrepagos − ΔCxP − ΔAnticipos
FCL_inversionista = FCO − CapEx de mantenimiento − Servicio de deuda
COC   = Σ 12 meses FCL_inversionista ÷ Efectivo invertido
Efectivo invertido = Cuota inicial + Obra + Equipo + Capital de trabajo inicial
Capital de trabajo inicial ≈ IC diario × DSO ponderado + Insumos diarios × DIO − Pagos diarios × DPO + Opex fijo de la rampa
CCC = DSO + DIO − DPO
```

## 5. Alineación entre niveles (unidad → HQ → red)

| Flujo | Unidad | HQ | Red consolidada |
|---|---|---|---|
| Regalías 6 % del cobrado | Outflow | Inflow | Se elimina |
| Fee tecnológico $9,500/mes | Outflow | Inflow | Se elimina |
| Cuota inicial $380,000 | Outflow (inversión) | Inflow | Se elimina |
| Fondo de marketing | Outflow | Inflow restringido | Solo cuenta el gasto en medios (outflow externo) |
| Gasto del fondo en medios | — | Outflow | Outflow |

```
CI_red = CI_unidades + CI_HQ − Intercompañía
CO_red = CO_unidades + CO_HQ − Intercompañía
Saldo del fondo = Σ recaudado − Σ gastado   (≥ 0, efectivo restringido)
```
La cuota inicial entra completa en caja al firmar; en devengo normalmente se difiere durante la vigencia del contrato. Las unidades corporativas se consolidan; no son intercompañía.

## 6. Ajustes al prototipo
1. **EBITDA de unidad** hoy es `cobrado − costo_atencion − opex`: ingreso en caja y costos en devengo. Separar en `ebitda` (devengado, sobre IC) y `flujo_operativo` (caja). `margen_ebitda` pasa a dividir entre IC.
2. **Cash-on-cash** hoy usa EBITDA anualizado. Alinear al FCL del inversionista y conservar la versión actual como `coc_ebitda` (proxy).
3. **Base de regalías**: definir "cobrado" como cobros aplicados a servicios, sin IVA y sin anticipos no aplicados (`= IC − Castigos − ΔCxC`). Así no se cobra regalía sobre un anticipo que después se reembolsa.
4. **Cuotas iniciales** en el P&L de HQ se reconocen en el año de firma; en caja es correcto, en devengo hay que diferirlas.
5. **Renta**: agregar la dimensión `vista` (gerencial / NIF) para mover los pagos de arrendamiento a financiamiento en el estado NIF B-2.

## 7. MetricFlow
```yaml
semantic_models:
  - name: movimientos_efectivo
    model: ref('fct_movimientos_efectivo')
    defaults:
      agg_time_dimension: fecha_valor
    entities:
      - {name: movimiento, type: primary, expr: movimiento_aplicado_id}
      - {name: clinica, type: foreign}
      - {name: aseguradora, type: foreign}
      - {name: procedimiento, type: foreign}   # nulo en pagos sin origen clínico
    dimensions:
      - {name: fecha_valor, type: time, type_params: {time_granularity: day}}
      - {name: fecha_servicio_origen, type: time, type_params: {time_granularity: day}}
      - {name: direccion, type: categorical}        # entrada | salida
      - {name: actividad, type: categorical}        # operacion | inversion | financiamiento
      - {name: categoria, type: categorical}        # cobro_aseguradora, cobro_capita, cobro_paciente, honorarios, laboratorio, regalia, ...
      - {name: contraparte_tipo, type: categorical} # aseguradora, paciente, especialista, proveedor, franquiciante, banco, sat
      - {name: es_intercompania, type: categorical}
      - {name: vista, type: categorical}            # gerencial | nif
    measures:
      - {name: cash_inflow,  agg: sum, expr: "case when direccion = 'entrada' then monto_mxn end"}
      - {name: cash_outflow, agg: sum, expr: "case when direccion = 'salida' then monto_mxn end"}
      - name: cobrado_por_cohorte
        agg: sum
        expr: "case when categoria in ('cobro_aseguradora','cobro_capita','cobro_paciente') and es_anticipo_no_aplicado = false then monto_mxn end"
        agg_time_dimension: fecha_servicio_origen   # mismo dinero, agregado por mes de servicio

metrics:
  - {name: cash_inflow,  type: simple, type_params: {measure: cash_inflow}}
  - {name: cash_outflow, type: simple, type_params: {measure: cash_outflow}}
  - name: flujo_neto
    type: derived
    type_params:
      expr: cash_inflow - cash_outflow
      metrics: [cash_inflow, cash_outflow]
  - name: flujo_operativo
    type: derived
    type_params:
      expr: ci_op - co_op
      metrics:
        - {name: cash_inflow,  alias: ci_op, filter: "{{ Dimension('movimiento__actividad') }} = 'operacion'"}
        - {name: cash_outflow, alias: co_op, filter: "{{ Dimension('movimiento__actividad') }} = 'operacion'"}
  - name: tasa_cobranza_neta          # por cohorte; meta ≥ 98 % a 120 días
    type: ratio
    type_params: {numerator: cobrado_por_cohorte, denominator: ingreso_contratado}
  - name: conversion_a_caja           # por periodo; puede superar 100 %
    type: ratio
    type_params:
      numerator: {name: cash_inflow, filter: "{{ Dimension('movimiento__actividad') }} = 'operacion'"}
      denominator: ingreso_contratado
```

## 8. dbt (arquitectura por dominio)
| Capa | Modelo | Dominio dueño |
|---|---|---|
| Staging | `stg_bancos__movimientos`, `stg_aseguradoras__eob` (remesas), `stg_cfdi__complementos_pago`, `stg_pos__cobros`, `stg_erp__pagos_proveedores` | Finanzas / RCM |
| Intermedio | `int_cobranza_conciliada` (banco ↔ remesa ↔ reclamación ↔ procedimiento), `int_pagos_clasificados` (categoría, actividad, vista) | RCM / Finanzas |
| Marts | `fct_movimientos_efectivo` (público, con contrato), `fct_puente_devengo_caja` (clínica-mes) | Finanzas |
| Intercompañía | `fct_flujos_red` (regalías, fondo, fee, cuotas; marca `es_intercompania`) | Franquicia |

El complemento de pago (REP) del CFDI liga cada depósito con la factura PPD de la aseguradora; es la llave natural del devengo a la caja.

**Pruebas**
- Saldo: efectivo inicial + CI − CO = saldo bancario conciliado (por cuenta y día, tolerancia 0).
- Puente de cobro: |IC − castigos − ΔCxC + ΔAnticipos − cobros operativos| ≤ 0.5 % del IC (clínica-mes).
- Puente de pago: |costos devengados − ΔCxP + ΔInventario + impuestos − pagos operativos| ≤ 1 %.
- Regalía pagada = 6 % × cobros aplicados a servicios (unidad-mes).
- Intercompañía: Σ regalías pagadas por unidades = Σ regalías cobradas por HQ, tránsito ≤ 3 días hábiles.
- `cobrado_por_cohorte ≤ IC × 1.02` (ya existente).
- Cápita cobrada = miembros × PMPM ± ajustes de padrón.
- 100 % de movimientos con `categoria` y `actividad`; sin conciliar más de 5 días hábiles → alerta al Agente Finanzas.
- Saldo del fondo de marketing ≥ 0.

## 9. Ejemplo (Zapopan, octubre 2026)
IC $866,162 sale del prototipo. Lo demás son supuestos ilustrativos (fondo 2 %, honorarios 28 % del cobrado).

| Concepto | MXN |
|---|---|
| IC | 866,162 |
| − Castigos (1.2 %) | 10,394 |
| − ΔCxC aseguradoras | 41,500 |
| + ΔAnticipos de ortodoncia | 18,000 |
| **= Cash inflow operativo** | **832,268** (96.1 % del IC) |
| Base de regalías (sin anticipos) | 814,268 |
| Costo de atención (honorarios 227,995 + lab 60,600 + insumos 43,300) | 331,895 |
| Opex (renta 85,000 + nómina 150,000 + mkt 30,000 + regalía 48,856 + fondo 16,285 + fee 9,500 + otros 35,000) | 374,641 |
| **EBITDA devengado** | **149,232** (17.2 % del IC) |
| − ΔCxC + ΔAnticipos + ΔCxP (12,000) − ΔInventario (6,000) − ISR (15,000) | −32,500 |
| **= FCO** (igual por método directo: 832,268 − 715,536) | **116,732** |
| − CapEx de mantenimiento − servicio de deuda | −35,000 |
| **= FCL del inversionista** | **81,732** |

Con la fórmula actual del prototipo (cobrado − costo − opex) el EBITDA quedaría en $125,732: mezcla un anticipo de $18,000 como si fuera ingreso y deja fuera $41,500 que siguen en cuentas por cobrar.
