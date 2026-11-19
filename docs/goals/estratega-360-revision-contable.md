# Estratega 360: revisión contable independiente

> Nota del ejecutor (2026-11-19): la rama local se reescribió después de esta revisión para que las huellas de las semillas
> usen el formato `sha256:<hex>` del repo (`audita:secretos` las confundía con tokens). Los commits revisados conservan su
> contenido salvo ese archivo; sus SHA nuevos se citan abajo (73b11fd → 2fbf01e, c70e62e → 5cae1bb).

> Revisor contable independiente, 2026-11-19. Rama `estratega_360`, commit `68f30d9`. No escribí el motor y no
> edité nada bajo `tools/`. Cada cifra de «mi cifra» sale de un script propio en Python escrito desde el JSON del caso y
> las fuentes (`cash-inflow-outflow-formula.md`, `ingreso-contratado-formula.md`). Al motor solo lo uso para comparar.

**Resultado de la primera pasada: 11 discrepancias abiertas** (6 de código y 5 de método) **y 4 observaciones de
presentación.** Ninguna toca las cifras que la fuente fija al peso: Zapopan, octubre de 2026, reproduce la §9 partida
por partida. Las dos graves eran D1 (la Unidad Norte paga sueldo antes de abrir y tiene caja negativa) y D2 (el FCO y
el FCL consolidados de la red salen 380,000 arriba en 2027).

**Estado tras la re-verificación del 2026-11-19** (sección «Re-verificación»):

- 9 cerradas con evidencia: D1, D2, D3, D5, D6, M3, M5, P2 y P4;
- 2 aceptadas como declaradas: M4 y P1;
- **siguen abiertas 4**: D4 parcial, M1, M2 y P3;
- **1 nueva**: N1.

**Estado final tras la segunda re-verificación (commit `2fbf01e`; sección al final): quedan 4 abiertas, todas menores
o de lectura.**

- P3 sigue abierta (residuo en el taller).
- Tres nuevas: N2 (la sensibilidad de IVA no mide lo que el IVA mueve), N3 (la reserva legal se separa con pérdidas
  sin absorber al cierre) y N4 (la capa semántica resume como «consolidado» una suma por libro).
- Se cierran D4, M1, M2 y N1.
- Ninguna de las 4 mueve la caja de un libro ni las cifras de la §9, que siguen al peso.

**Estado final tras la tercera re-verificación (commit `5cae1bb`; sección al final): 0 discrepancias abiertas.**

- Se cierran P3, N2, N3 y N4 con evidencia, y lo cerrado antes sigue cerrado.
- M4 y P1 quedan aceptadas como simplificaciones declaradas.
- Queda una nota de lectura que no es discrepancia: la tasa de cobranza de 2031 sale baja porque el horizonte corta
  las cohortes de fin de año.

## Qué revisé y cómo

| Revisión | Caso | Libros | Meses | Cómo |
|---|---|---|---|---|
| 1 | `red-dental` | `u-zapopan` | 2026-10 (registrado) | La cascada de la §9 recalculada a mano desde el registro y los términos. Contrastada con la fila y con los 20 movimientos del mes |
| 1b | `red-dental` | `u-zapopan` | 2028-06 (plan) | 13 partidas recalculadas desde los términos (honorarios y retención, regalía, fondo, fee, gastos con inflación, sueldo, inventario, CxP) |
| 2 | `ceiba` | `grupo` | 2026-03, 2026-10, 2029-12 (y los 84 meses) | Réplica independiente del embudo (mulberry32 propio) y del P&L. Identidades de caja, FCO y balance. Comparación contra el motor 0.1.0 del 28/10, cargado con `vm.runInNewContext` |
| 3 | `red-dental` | los 4 | 2028-06, 2027-06, horizonte | Regalías, fondo restringido, fee, cuota inicial, CI/CO de la red y eliminación por actividad |
| 4 | `taller-cocinas` | `taller` | cohorte firmada en 2027-03 (y los 72 meses) | Réplica independiente de anticipos, calendario de entrega, curva de cobro, castigos e inventario |
| 5 | los 3 | todos | sumas anuales | `corre.mjs` apareció a media revisión y la capa dbt se sigue escribiendo: **no la corrí**. Comparé por SQL (sqlite propio) una copia de las semillas, con sus huellas sha256 verificadas, contra el motor |

El motor lo compilé por mi cuenta en el scratchpad (`tsc --outDir`). Ese JS es idéntico al `dist/` del repo, sin contar
los comentarios de sourcemap. Corrí `simula(caso, {})` (términos `inicial`, escenario `base`, ruido en meses reales,
como indica el encargo).

**Tolerancia aplicada**: cero, salvo el redondeo al centavo de un movimiento y la presentación al peso de la fuente.

**Cambios ajenos durante la revisión**: a las 08:39 otra sesión editó `laboratorio/casos/ceiba.json` y
`convierte-ceiba.mjs`. El diff solo cambia textos (acentos en `rol`, `nombre` y `responsabilidad`). Volví a correr
Ceiba con el archivo nuevo y finanzas, movimientos y pagos son idénticos a los revisados.

---

## Revisión 1: Zapopan, octubre de 2026 (mes registrado)

Los hechos del registro: producción 1,113,828; ajustes 247,666; castigos 10,394; ΔCxC 41,500; anticipos recibidos
25,000 y aplicados 7,000; laboratorio 60,600; insumos 43,300; ΔCxP 12,000; ΔInventario 6,000; ISR 15,000; capex
15,000; intereses 6,000; amortización 14,000. Los términos: honorarios de E-ZAP al 28 % de los cobros aplicados,
regalía del 6 %, fondo del 2 %, fee de 9,500, gastos del libro (85,000 + 105,000 + 30,000 + 35,000) y sueldo de F1
(45,000). En 2026 fCosto = 1.

| Partida | Fuente (al peso) | Mi cifra | Motor | Δ motor − mía | Veredicto |
|---|---:|---:|---:|---:|---|
| IC = producción − ajustes | 866,162 | 866,162.00 | 866,162.00 | 0 | ✓ |
| − Castigos | 10,394 | 10,394.00 | 10,394.00 | 0 | ✓ |
| − ΔCxC | 41,500 | 41,500.00 | 41,500.00 (561,500 − 520,000) | 0 | ✓ |
| + ΔAnticipos | 18,000 | 18,000.00 | 18,000.00 | 0 | ✓ |
| = Cash inflow operativo | 832,268 (96.1 %) | 832,268.00 (96.09 %) | fila 832,268.00 · Σ movs 832,267.99 | −0.01 en movs | redondeo al centavo: el cobro se reparte entre 4 pagadores |
| Base de regalías = IC − castigos − ΔCxC | 814,268 | 814,268.00 | 814,268.00 | 0 | ✓ |
| Honorarios (28 %) | 227,995 | 227,995.04 | 227,995.04 (mov `honorarios`) | 0 | ✓ al peso |
| Costo de atención (+ lab + insumos) | 331,895 | 331,895.04 | 331,895.04 | 0 | ✓ al peso |
| Regalía (6 %) | 48,856 | 48,856.08 | 48,856.08 (mov) | 0 | ✓ al peso |
| Fondo (2 %) | 16,285 | 16,285.36 | 16,285.36 (mov) | 0 | ✓ al peso |
| Fee tecnológico | 9,500 | 9,500.00 | 9,500.00 (mov) | 0 | ✓ |
| Nómina (105,000 + sueldo de F1 45,000) | 150,000 | 150,000.00 | 105,000 + 45,000 (movs) | 0 | ✓ |
| Opex | 374,641 | 374,641.44 | 374,641.44 | 0 | ✓ al peso |
| **EBITDA devengado** | **149,232** (17.2 %) | **149,231.52** (17.23 %) | 149,231.52 | 0 | ✓ al peso |
| ΔCT = ΔCxC + ΔInv − ΔCxP − ΔAnt | (−32,500 con el ISR) | 17,500.00; ISR 15,000 | — | — | ✓ (−17,500 − 15,000 = −32,500) |
| FCO indirecto | 116,732 | 116,731.52 | — | — | ✓ al peso |
| Cash outflow operativo | 715,536 | 715,536.48 | 715,536.48 (fila y Σ movs) | 0 | ✓ al peso |
| FCO directo | 116,732 | 116,731.52 | 116,731.51 | −0.01 | redondeo al centavo (el mismo del inflow) |
| − CapEx mant. − servicio de deuda | −35,000 | 15,000 + 6,000 + 14,000 | 15,000 + 20,000 | 0 | ✓ |
| **FCL del inversionista** | **81,732** | **81,731.52** | 81,731.51 | −0.01 | redondeo al centavo |
| Fórmula vieja (cobrado − costo − opex) | 125,732 | 125,731.52 | 125,731.52 (desde la fila) | 0 | ✓ al peso (= 149,232 − 41,500 + 18,000) |
| Caja final = 450,000 + Σ movs | — | 531,731.51 | 531,731.51 | 0 | ✓ |
| Activo = pasivo + capital | — | 3,231,231.51 = 996,000 + 2,235,231.52 − 0.01 | descuadre −0.01 | — | redondeo al centavo |

**Al peso coinciden todas** las cifras de la §9. La aritmética de la fuente también cierra con sus propias cifras
redondeadas (149,232 − 32,500 = 116,732; 832,268 − 715,536 = 116,732; 116,732 − 35,000 = 81,732). Las diferencias son
dos y vienen de redondear al centavo:

1. Cada pagador recibe su parte del cobro redondeada al centavo, y la suma da 832,267.99. Por eso el FCO y el FCL del
   motor llevan un centavo menos que la cuenta exacta.
2. La fila trae `cobros_operativos` 832,268.00 y sus propios movimientos suman 832,267.99: dentro de la misma fila hay
   un centavo de diferencia.

El motor reparte el pago a proveedores en proporción a lo devengado: laboratorio 57,100.48 e insumos 40,799.52, que
suman 103,900 − 12,000 + 6,000 = 97,900 ✓.

**1b. Un mes simulado, Zapopan 2028-06** (fCosto = 1.045² = 1.092025). Mi cifra y la del motor coinciden en las 13
partidas con Δ 0.00:

- honorarios devengados 274,312.34, pagados 246,881.11 (90 %);
- retención enterada 27,436.16 (la del mes anterior), retención por enterar 27,431.23;
- regalía 58,781.22, fondo 19,593.74, fee 9,500;
- gastos 278,466.37, sueldo de F1 49,141.12;
- costo directo 120,109.28, inventario 49,596.01, CxP 94,371.24, opex 436,930.03;
- EBITDA 146,930.46.

---

## Revisión 2: Ceiba (libro `grupo`)

Primero escribí una **réplica independiente** del embudo y del P&L desde el JSON: mulberry32 propio, saturación, bajas,
cohortes de 12 meses para las comisiones, conversión a JV, fases, plantilla por FTE, transversales, gastos con
inflación, bono, depreciación, ISR con pérdidas por amortizar y PTU. En **17 partidas × 84 meses el peor Δ es 0.00**,
salvo `comisiones`, que da 0.01 porque sale de sumar dos campos ya redondeados. Las conversiones a JV coinciden:
V1 2026-05, V2 2026-12 y V3 2027-08.

| Mes | Comprobación | Mi cifra | Motor | Δ | Veredicto |
|---|---|---:|---:|---:|---|
| **2026-03** (real) | EBITDA = ingresos − directo − atención − comisiones − gasto fijo − bono | −411,951.27 | −411,951.27 | 0.00 | ✓ |
| | caja = caja ant. + Σ movs no restringidos | 150,000.00 | 150,000.00 | 0.00 | ✓ (en el mínimo, con disposición de 824,065.81) |
| | FCO directo (Σ movs de operación) = EBITDA − ΔCT − impuestos | −455,363.99 | −455,363.99 | 0.00 | ✓ (ΔCxC 48,914.17; ΔCxP 5,501.45) |
| | activo = pasivo + capital | 1,754,521.20 | 6,375,194.76 − 4,620,673.56 | 0.00 | ✓ |
| | contra el motor 0.1.0 | — | todas las partidas | 0.00 | ✓ |
| **2026-10** (1.º de plan) | EBITDA (desde los campos de la fila) | −460,015.16 | −460,015.18 | 0.02 | presentación; mi réplica da −460,015.18 exacto ✓ |
| | caja | 150,000.00 | 150,000.00 | 0.00 | ✓ |
| | FCO directo frente a indirecto | −520,923.10 / −520,923.09 | −520,923.10 | 0.01 | presentación ✓ |
| | activo = pasivo + capital | — | descuadre −0.01 | −0.01 | redondeo |
| | contra el motor 0.1.0 | — | deuda +0.01; descuadre −0.01 (el viejo da 0.00) | | redondeo (ver D5) |
| **2029-12** (diciembre con ISR, PTU y bono) | bono = 10 % × EBITDA antes de bono (margen 19.9 % ≥ 15 %) | 1,169,228.13 | 1,169,228.13 | 0.00 | ✓ |
| | EBITDA | 150,897.58 | 150,897.58 | 0.00 | ✓ |
| | ISR = 30 % × (UAI 9,526,688.26 − pérdidas 9,474,126.19) | 15,768.62 | 15,768.62 | 0.00 | ✓ |
| | PTU = 10 % × UAI | 952,668.83 | 952,668.83 | 0.00 | ✓ |
| | caja | 8,799,548.21 | 8,799,548.21 | 0.00 | ✓ |
| | FCO directo = EBITDA − ΔCT (con ΔBonoPP +1,169,228.13) − impuestos | 1,216,147.61 | 1,216,147.63 | 0.02 | presentación ✓ |
| | activo = pasivo + capital | — | descuadre **+0.10** | +0.10 | ✗ **D5** |
| | contra el motor 0.1.0 | — | caja +0.12; amortización −0.10; descuadre 0.10 (el viejo da 0.00) | | redondeo propagado (D5) |

El ejemplo propuesto, 2028-12, no tiene bono (margen 8.6 %) ni ISR (amortiza 2,704,192.04 de pérdidas). Solo tiene PTU
por 270,419.20, que coincide. Por eso tomé 2029-12.

En los 84 meses también cuadran:

- con diferencia 0.00 exacto: CxC = IC del mes (curva [0, 1]), cobro(t) = IC(t−1), ISR pagado en marzo = el por pagar
  de febrero, PTU en mayo, bono en febrero, licencia: lo que sale = lo que entra;
- con diferencia de 0.01 o menos: deuda = deuda anterior + disposición − amortización, licencia = 12 % de los
  ingresos, CxP = (directo + atención + comisiones) × 20/30, resultados acumulados.

**Contra el 0.1.0, en los 84 meses**: ingresos, costos, EBITDA, ISR y PTU coinciden al centavo. Hay 13 eventos iguales y
1,151 pagos con las mismas claves, con un peor Δ de monto de 0.04. Las diferencias de estado son de redondeo: caja
+0.16 (2030-03), dividendo +0.16 (2030-04, porque depende de la caja), deuda −0.10. El 0.1.0 cierra el balance en
0.00 todos los meses; el nuevo no (D5).

---

## Revisión 3: red dental, consolidación

**2028-06**

| Comprobación | Mi cifra | Motor | Δ | Veredicto |
|---|---:|---:|---:|---|
| Regalía de Zapopan = 6 % × 979,686.93 | 58,781.22 | 58,781.22 | 0 | ✓ |
| Regalía de Centro = 6 % × 781,409.61 | 46,884.58 | 46,884.58 | 0 | ✓ |
| Regalía de Norte = 6 % × 571,925.84 | 34,315.55 | 34,315.55 | 0 | ✓ |
| Σ regalías que pagan las unidades = Σ que cobra el HQ | 139,981.35 | 139,981.35 | 0 | ✓ |
| Fondo de las unidades (2 %) → HQ, como efectivo restringido | 46,660.45 | 46,660.45 (todo restringido) | 0 | ✓ |
| Gasto en medios = fondo recaudado el mes anterior, sale del restringido | 46,616.87 | 46,616.87 (restringido) | 0 | ✓ |
| Saldo del fondo = anterior + recaudado − gastado (≥ 0) | 46,660.46 | 46,660.46 | 0 | ✓ |
| Σ fees = HQ | 28,500.00 | 28,500.00 | 0 | ✓ |
| CI_red = Σ CI − intercompañía | 2,617,141.91 − 215,141.80 = 2,402,000.11 | 2,402,000.11 | 0 | ✓ |
| CO_red = Σ CO − intercompañía | 2,315,487.48 − 215,141.80 = 2,100,345.68 | 2,100,345.68 | 0 | ✓ |
| Intercompañía que entra = que sale, por actividad | 0 en operación, inversión y financiamiento | igual | 0 | ✓ |

En todo el horizonte el fondo se mantiene: Σ recaudado − Σ gastado = 56,614.69 = caja restringida, y nunca es
negativo.

**Cuota inicial de la Unidad Norte (2027-06)**

| Comprobación | Mi cifra | Motor | Veredicto |
|---|---:|---:|---|
| Norte paga 380,000 como inversión e intercompañía | 380,000 | 380,000 (`inversion`) | ✓ |
| El HQ recibe completa la cuota en caja no restringida | 380,000 | 380,000 (`operacion`, no restringida) | ✓ |
| Diferido del HQ: +380,000 − devengo (8,333.33 del saldo inicial + 3,166.67 de la cuota) | +368,500.00 | +368,500.00 | ✓ |
| Devengo mensual de la cuota en el HQ = 380,000 / 120 | 3,166.67 desde 2027-06 | 3,166.67 desde 2027-06 | ✓ (ver O2) |
| En Norte: intangible 380,000 amortizado en 120 meses | 3,166.67 desde 2027-07 | 3,166.67 desde 2027-07 | ✓ (ver O2) |
| Intercompañía por actividad en 2027-06 | debe sumar 0 | operación **+380,000**, inversión **−380,000** | ✗ **D2** |

---

## Revisión 4: taller de cocinas

Escribí una réplica independiente desde el JSON: embudo con ruido, anticipo al firmar, calendario de entrega o lineal
por tramo, aplicación del anticipo en cada tramo, cobranza por curva con castigo sobre lo no anticipado, e inventario
igual a consumo × días/30. En los 72 meses coinciden **con Δ 0.00**: IC, castigos, CxC, anticipos recibidos y
aplicados, saldo de anticipos, cobros operativos, cobros aplicados e inventario.

**Cohorte de cocinas residenciales firmada en 2027-03** (2.948680 contratos × 165,000 × 1.045 = 508,426.20; anticipo
del 50 %, entrega a 2 meses)

| Mes | Evento de la cohorte | Mi cifra | Motor | Veredicto |
|---|---|---:|---:|---|
| 2027-03 | El anticipo entra al firmar | 254,213.10 | dentro de `anticipo_cliente` 434,447.13 = mi total de anticipos del mes, 434,447.13 | ✓ |
| 2027-05 | Se devenga la entrega (IC de la línea) | 508,426.20 | 508,426.20 (fila de la línea) | ✓ |
| 2027-05 | Se aplica el anticipo | 254,213.10 | 254,213.10 | ✓ |
| 2027-05 | Castigo del 1 % sobre lo por cobrar | 2,542.13 | (dentro de 8,555.95) | ✓ |
| 2027-05/06 | Cobro del saldo: 85 % y 15 % de 0.99 × 254,213.10 | 213,920.32 y 37,750.65 | (dentro de los cobros con `mesServicio` 2027-05) | ✓ |

Identidad del libro: cobros = IC − castigos − ΔCxC + ΔAnticipos.

| Mes | IC | Castigos | ΔCxC | ΔAnticipos | Identidad (mía) | Cobros del motor | Veredicto |
|---|---:|---:|---:|---:|---:|---:|---|
| 2027-03 | 1,099,113.94 | 8,312.11 | 20,421.24 | 6,900.67 | 1,077,281.26 | 1,077,281.26 | ✓ |
| 2027-04 | 1,114,595.01 | 8,459.28 | 17,881.80 | 6,100.51 | 1,094,354.45 | 1,094,354.45 | ✓ |
| 2027-05 | 1,125,887.28 | 8,555.95 | 14,048.69 | 6,153.89 | 1,109,436.53 | 1,109,436.53 | ✓ |
| 2027-06 | 1,137,257.42 | 8,653.32 | 11,319.73 | 6,207.76 | 1,123,492.13 | 1,123,492.13 | ✓ |

Inventario = consumo × días/30, con materiales a 45, 30 y 60 días según la línea:

| Mes | Inventario (mío) | Motor | Compras = consumo + ΔInv |
|---|---:|---:|---:|
| 2027-03 | 704,285.78 | 704,285.78 | 459,277.29 |
| 2027-04 | 714,637.96 | 714,637.96 | 451,701.29 |
| 2027-05 | 721,562.44 | 721,562.44 | 452,345.41 |
| 2027-06 | 728,557.48 | 728,557.48 | 456,527.54 |

En los 72 meses, pagos a proveedores = (directo + atención + comisiones) − ΔCxP + ΔInv, con un peor Δ de 0.02. La CxP,
sin embargo, se dimensiona sobre el consumo (ver M5).

---

## Revisión 5: capa semántica (dbt)

**No está lista**. Al empezar no existía `tools/estratega-360/semantica/corre.mjs`. Apareció a las 08:47:02, durante
la revisión, mientras modelos, `target/` y `logs/` seguían cambiando: está a medias, y no la toqué ni la corrí. Lo que
sí hice, en solo lectura:

- copié `motor_finanzas_mensual.csv` y `motor_movimientos.csv` a mi scratchpad (sus sha256 coinciden con
  `_huellas.json`);
- comparé por SQL (sqlite) las sumas anuales del corte `terminos = 'inicial'`, `escenario = 'base'` contra mi corrida
  del motor.

| Caso | Años | Ingresos SQL − motor | EBITDA SQL − motor | FCO SQL − motor | FCO por movimientos (SQL) − motor |
|---|---|---:|---:|---:|---:|
| ceiba | 2025–2031 | 0.00 | 0.00 | 0.00 | 0.00 |
| red-dental | 2026–2031 | 0.00 | 0.00 | 0.00 | 0.00 |
| taller-cocinas | 2026–2031 | 0.00 | 0.00 | 0.00 | 0.00 |

Las semillas son fieles al motor. Una advertencia para quien las consuma: en `red-dental` la suma por caso de libros
**no elimina la intercompañía**. Ingresos +2,171,133.82 (2027) y +2,710,932.48 (2028); EBITDA +122,166.67 y +137,999.99;
FCO +380,000 en 2027 (D2). Hay que repetir esta comparación con `corre.mjs` cuando exista.

---

## Discrepancias

### De código

**D1. La Unidad Norte paga sueldo antes de abrir y su caja queda negativa** (grave)
- **Dónde**: `red-dental` · `u-norte` · 2026-10 a 2027-04 · `sueldo_operador` de F3.
- **Magnitud**: 3 × 45,000 + 4 × 47,025 = 323,100 en EBITDA y en caja. La caja llega a −323,100 en 2027-04, sin deuda
  y sin línea, y el capital contable a −323,100. Son pérdidas fiscales que no existen.
- **Diagnóstico**: el libro declara `desde: 2027-05`, y el contrato (`caso.ts`) dice «antes no opera ni dispone de la
  línea revolvente». El motor corre el libro todos los meses y solo apaga la revolvente (`caja.ts:102`). Además,
  `parte.desde` solo lo leen los transversales (`partes.ts:61`); sueldos, honorarios y socios lo ignoran. Mayo y junio
  de 2027 (94,050 de sueldo antes de la primera línea) sí son defendibles como gasto preoperativo.

**D2. El FCO y el FCL consolidados de la red no eliminan la intercompañía** (grave)
- **Dónde**: `red-dental` · consolidado · 2027-06 (año 2027) · FCO y FCL.
- **Magnitud**: Σ FCO de los libros en 2027 = 2,041,732.43, contra 1,661,732.43 del FCO de la red sin intercompañía:
  **+380,000**. El FCL sale igual de inflado y la inversión consolidada 380,000 por debajo.
- **Diagnóstico**: la cuota inicial sale de Norte como `inversion` y entra al HQ como `operacion`. `consolidado()`
  (`terminos/lectura.ts:69-77`) elimina la intercompañía en ingresos y EBITDA, pero suma `fco` y `fcl` tal cual. Lo
  consumen `determina.plan().porAnio` (el plan del estratega) y cualquier suma por caso de las semillas. La eliminación
  tiene que hacerse por movimiento (`esIntercompania`), no por fila.

**D3. Lectura por cohorte en el mes registrado: 158 % del IC**
- **Dónde**: `red-dental` · `u-zapopan` · cohorte 2026-10 · `cobrado_por_cohorte`.
- **Magnitud**: 1,368,767.99 contra un IC de 866,162. El máximo posible es IC − castigos − anticipo aplicado =
  848,768. Sobran **519,999.99**, que son la CxC inicial: servicios de septiembre o antes etiquetados como octubre.
  Rompe la prueba de la fuente (§8) `cobrado_por_cohorte ≤ IC × 1.02`. Centro, sin registro, etiqueta bien su saldo
  inicial (cohorte 2026-09, 410,000.01).
- **Diagnóstico**: `cobraRegistrado` marca con `mesServicio = mes` todos los cobros y todos los saldos que vuelve a
  sembrar.

**D4. Las filas de línea del mes registrado no reflejan el cierre**
- **Dónde**: `red-dental` · `u-zapopan` · 2026-10 · `lineas` (fuente de `motor_lineas_mensual` y `fct_linea_mensual`).
- **Magnitud**, Σ de líneas contra la fila del libro:

  | Partida | Σ líneas | Fila del libro | Δ |
  |---|---:|---:|---:|
  | IC | 866,292.97 | 866,162 | +130.97 |
  | Producción | 1,076,262.31 | 1,113,828 | −37,565.69 |
  | Ajustes | 209,969.32 | 247,666 | −37,696.68 |
  | Costo directo | 100,958.03 | 103,900 | −2,941.97 |

  La tasa de ajuste por línea da 19.5 %; la fuente dice 22.2 %.
- **Diagnóstico**: `aplicaRegistro` escala el total del libro, pero las filas de línea ya se emitieron con lo
  simulado.

**D5. El balance no cierra: deriva de redondeo sin contrapartida**
- **Dónde**: los 3 casos. En 330 de 408 filas, |activo − pasivo − capital| > 0.01.
- **Magnitud**: máximo 0.46 (`red-dental`/`u-zapopan`, 2029-02), 0.25 (`ceiba`, 2031-07) y 0.20 (`taller`, 2031-10).
  No regresa a cero: Zapopan arrastra 0.41 desde 2028. El motor 0.1.0 cerraba en 0.00 todos los meses.
- **Diagnóstico**: la caja suma movimientos redondeados al centavo y resultados acumula el P&L sin redondear. El
  residuo de cada mes no se asienta en ninguna cuenta. Las pruebas no lo ven porque toleran 1 peso de descuadre y 2
  pesos entre FCO directo e indirecto (`pruebas/invariantes.ts`). Salida posible: asentar el residuo como «redondeo»
  o devengar con los mismos montos al centavo.

**D6. Anticipos de ortodoncia en el mes registrado**
- **Dónde**: `red-dental` · `u-zapopan` · 2026-10 → 2027-10 · IC y aplicación de anticipos.
- **Magnitud**: el neto registrado (18,000) se aplica en **12** meses (1,500 al mes). El término del caso es devengo
  lineal en **18** meses (1,000 al mes). Además, se quitan de la cola los planes simulados de octubre y no se repone la
  parte no anticipada de los planes del registro. Si los 25,000 recibidos son el 40 % de planes firmados en octubre,
  esos planes valen 62,500 y nunca se devengan 44,500. Los 7,000 aplicados en octubre suponen planes previos sin saldo
  inicial de anticipos.
- **Diagnóstico**: código (el 12 está fijo en `anticipoRegistrado`) y método (el registro no trae lo necesario para
  reconstruir los planes).

### De método (frente a la fuente o la NIF)

**M1. IVA no acreditable sobre los cargos del HQ a las unidades**
- **Dónde**: `red-dental` · unidades · todo el horizonte.
- **Magnitud**: el HQ (S.A.P.I., traslada) cobra regalía, fondo, fee y cuota a unidades S.C. exentas. Ese 16 % no se
  acredita y es costo de la unidad. En Zapopan, octubre de 2026, son 11,942.63 (8 % de su EBITDA). En las unidades:
  327,834.74 en 2027 y 411,669.20 en 2028, ≈ 12 % de su EBITDA. A la cuota se suman 60,800.
- **Diagnóstico**: el campo `iva` de la entidad no lo usa el motor. El estratega lo alerta (`estructura.ts`, «ese IVA
  no se acredita y es costo de la unidad») pero no lo cuantifica. La §9 de la fuente tampoco lo incluye.

**M2. Retención de ISR a especialistas en el mes registrado**
- **Dónde**: `u-zapopan` · 2026-10 · honorarios.
- **Magnitud**: se pagan completos los 227,995.04. El término del caso (retención del 10 %) pide retener 22,799.50 y
  enterarlos en noviembre: el FCO de octubre subiría en 22,799.50 y el de noviembre bajaría lo mismo.
- **Diagnóstico**: el motor sigue la §9, que contradice la §3 de la misma fuente («dos salidas en fechas distintas»).
  Lo tiene que decidir el laboratorio.

**M3. El FCL cuenta el barrido de la revolvente como servicio de deuda**
- **Dónde**: todos los casos.
- **Magnitud**: amortizaciones voluntarias dentro del FCL: Ceiba 10,235,504.94; taller 2,073,374.36; Zapopan
  886,000.00; Centro 699,999.99; Norte 124,984.58.
- **Diagnóstico**: la fuente define FCL = FCO − CapEx de mantenimiento − servicio de deuda. Un barrido discrecional no
  es servicio contractual, y con él el FCL depende de la política de caja. El COC de `determina.ts` usa además
  «capital social inicial + aportaciones» como efectivo invertido, no la definición de la fuente (cuota + obra + equipo
  + capital de trabajo inicial). En los últimos 12 meses no hay barrido, así que el COC final no cambia.

**M4. Impuestos simplificados**
- **Dónde**: todos los casos.
- **Magnitud**:
  - en los meses simulados no hay pagos provisionales de ISR: se paga el anual en marzo;
  - la PTU pagada no se deduce de la base del ISR. En Ceiba 2029 deducir los 270,419.20 de PTU 2028 llevaría el ISR
    de 15,768.62 a 0;
  - el ISR 2026 de Zapopan (111,827.10) se calcula solo sobre octubre a diciembre (UAI 372,757.01) y le acredita los
    15,000 provisionales, que corresponden a meses fuera del horizonte.
- **Diagnóstico**: simplificación no declarada en ningún documento del método.

**M5. La CxP se dimensiona sobre el consumo, no sobre las compras**
- **Dónde**: `taller-cocinas` (y todo libro con inventario).
- **Magnitud**: 2027-03: CxP 403,163.52 sobre consumo, contra 422,921.33 sobre compras (consumo + ΔInv). Δ 19,757.81.
- **Diagnóstico**: el proveedor factura la compra. El puente de pago está bien; la base de los días de pago (DPO) no.

### Observaciones de presentación (no cambian la caja)

- **O1. El fondo de marketing en el HQ** entra como ingreso y su saldo restringido (56,614.69 al cierre) queda en el
  capital del franquiciante. Existe el campo `fondo_por_aplicar`, pero no entra a `pasivo_total`. Hay que decidir si es
  ingreso o pasivo por aplicar.
- **O2. La cuota inicial** la devenga el HQ desde el mes de firma (`t ≥ firma`) y la amortiza la unidad desde el mes
  siguiente (`t > firma`). Hay un mes de desfase, de 3,166.67, al eliminar en el P&L. Además, la amortización
  intragrupo sigue en la D&A consolidada.
- **O3. Taxonomía frente a la §7**:
  - los anticipos de pacientes y constructoras van como `anticipo_cliente` con contraparte `clientes`;
  - los especialistas van como `parte`;
  - el HQ va como `intercompania` (la fuente dice paciente, especialista y franquiciante).
- **O4. Documentos inexistentes**: `METODO.md` y `README.md` se citan en `src/metodo/puentes.ts` y en `files` de
  `package.json`, pero no existen.

### Lo que cuadra y no es discrepancia

Los redondeos al centavo:

- el FCO y el FCL de Zapopan, octubre de 2026 (−0.01);
- FCO directo frente a indirecto (≤ 0.05 en todos los libros, por sumar ocho campos redondeados);
- la identidad de EBITDA con los campos de la fila (≤ 0.02);
- la caja y el dividendo contra el 0.1.0 (≤ 0.16). Esto viene de redondear cada movimiento al centavo y desaparece si
  se corrige D5.

Fuera de eso, no hay ninguna diferencia en la caja de ningún libro: caja = caja anterior + Σ movimientos, con
tolerancia cero en los 408 meses-libro.

---

## Re-verificación del 2026-11-19

El coordinador corrigió el motor (16 archivos de `src/`, `pruebas/` y del caso `red-dental`) y agregó `METODO.md` y
`README.md`. Recompilé en mi scratchpad con el mismo `tsc`; el JS es idéntico al `dist/` del repo. Corrí los tres
casos y repetí con **mis** scripts cada comprobación, más tres réplicas nuevas: la ortodoncia de Zapopan, el
`consolidado()` de la red y la alerta de IVA con términos iniciales y propuestos.

**Regresión**:

- **§9 al peso**: las 14 cifras siguen igual. El FCO ahora sale exacto, 116,731.52 (antes 116,731.51): los cobros
  suman 832,268.00 porque el saldo inicial se liquida por cubetas enteras.
- **Ceiba**: mi réplica sigue coincidiendo en 17 partidas × 84 meses (peor Δ 0.00).
- **Contra el 0.1.0**: sin cambios, salvo el descuadre, que ahora es 0.00 en los dos motores.
- **Taller**: la réplica coincide en IC, cobros, anticipos e inventario (Δ 0.00).
- **Consolidación 2028-06**: cuadra al centavo.
- **Identidades** (EBITDA, caja, FCO directo frente a indirecto, FCL, resultados con redondeo): en los 6 libros, todas
  con Δ ≤ 0.05 de presentación.
- **Semillas regeneradas** (08:54): coinciden con el motor corregido por SQL, con Δ 0.00 en 19 caso-años. La capa dbt
  se sigue escribiendo (archivos de las 08:58) y **no la corrí**.

### Estado final de cada punto

| Punto | Estado | Evidencia (mis cifras) |
|---|---|---|
| **D1** Norte antes de abrir | ✅ cerrada | 2026-10 a 2027-04: gasto fijo 0, caja 0, 0 movimientos, 0 pagos. La caja mínima de los 408 meses-libro es 0.00 (Norte antes de abrir); ninguna es negativa. Norte 2027-05: 3,200,000 − 47,025 = 3,152,975 ✓ |
| **D2** FCO y FCL consolidados | ✅ cerrada | `consolidado()` = mi FCO de la red desde los movimientos de operación sin intercompañía, Δ 0.00 en 2026–2031 (2027: **1,791,876.88**). FCL Δ 0.00 (2027: 1,378,981.74). `determina.porAnio` las hereda. Por libro, Σ FCO 2027 = 2,171,876.88 (380,000 más) sigue siendo correcto; quien sume por caso en la capa semántica tiene que leer los movimientos |
| **D3** cohorte del mes registrado | ✅ cerrada | Cohorte 2026-10 de Zapopan: **848,768.00** = IC − castigos − aplicados (97.99 % del IC). Los 520,000 del saldo inicial quedan como 2026-09. Ningún libro de los 3 casos rompe `cobrado ≤ 1.02 × IC` |
| **D4** líneas del mes registrado | ⚠️ **sigue abierta (parcial)** | IC (Δ −0.01), producción (−0.01) y ajustes (0.00) ya cuadran, con tasa de ajuste 22.24 % ✓. Pero Σ **costo directo** de las líneas = **0.00** contra 103,900 del libro: el arreglo pone el costo en 0 y lo empeora (antes −2,941.97). Y Σ **atención** de las líneas = **18,715.84** contra 0 del libro (ya pasaba en la corrida vieja; no lo vi en la primera pasada). Pide código: repartir el costo del registro (laboratorio + insumos) por línea según su costo simulado, y la atención registrada igual |
| **D5** balance | ✅ cerrada | Campo `descuadre` = 0 en las 408 filas. \|redondeo\| máximo 0.05 (la prueba exige ≤ 0.50). En **cada** mes el redondeo cabe en su cota física, medio centavo por movimiento, así que solo absorbe redondeo y no esconde errores. Σ en el horizonte: Ceiba 0.17, red 0.93, taller 0.10. Resultados = anterior + UN − dividendos + redondeo (Δ ≤ 0.01). Nota: el redondeo va directo a resultados sin pasar por la utilidad neta; lo acepto porque es una columna visible |
| **D6** ortodoncia del registro | ✅ cerrada | Réplica propia de `zap-orto` (azar de octubre, saldo inicial 126,000 en 18 meses, contratos del registro 25,000 / 40 % = 62,500 en 18 meses desde noviembre, planes simulados): IC de la línea, aplicados, recibidos y saldo de anticipos con **Δ 0.00 en los 63 meses**. Octubre: aplicados 7,000 = 126,000/18; saldo 144,000. Los contratos del registro devengan 3,472.22 al mes de noviembre de 2026 a abril de 2028, con 2,083.33 al mes a CxC. El saldo inicial de anticipos (126,000 y 90,000) es un supuesto nuevo del caso, declarado en la nota del registro |
| **M1** IVA no acreditable | ⚠️ **sigue abierta: no lo acepto solo como declarado** | La alerta da 503,807 (37 %). Mi cuenta da **503,807.10 / 37.1 %, pero con los términos de la propuesta del estratega** (regalía 10 / 10 / 3 %). Con los iniciales son **390,817.68 / 13.2 %**, y el texto no dice cuál de los dos. Dejar el mes registrado sin IVA, como la §9, es aceptable. Lo que no lo es: la propuesta sube la regalía y elige sus palancas con un P&L que omite un costo del 37 % del EBITDA de las unidades. Pide código: la alerta debe decir sobre qué términos calcula, y la evaluación de palancas debe cargar el IVA no acreditable, al menos como opción en los meses simulados |
| **M2** retención a especialistas | ⚠️ **sigue abierta (menor)**: acepto los totales, no el libro | Con la nota («la ΔCxP del cierre incluye las retenciones») el FCO de octubre queda igual y la §9 al peso ✓. Pero el especialista recibe **227,995.04 brutos** en octubre (le tocaban 205,195.54), y los **22,799.50** retenidos nunca salen como `retencion_isr` al SAT: en noviembre se pagan dentro de proveedores (laboratorio + insumos 136,180.62) al liquidar la CxP. Pide código menor: en el mes registrado pagar el honorario neto, llevar la retención a `retenciones_por_enterar` y restarla de la ΔCxP de proveedores. Los totales no cambian |
| **M3** FCL y COC | ✅ cerrada | Σ servicio de deuda = intereses + amortización registrada, Δ 0.00 en los 3 casos. El barrido ya no entra (Ceiba 10,235,504.94; red 1,585,999.99; taller 2,047,817.53). Acepto el efectivo invertido del COC (capital inicial + aportaciones) como definición declarada en `METODO.md`: difiere de la fuente, pero está escrita y se aplica igual en todos los libros |
| **M4** impuestos simplificados | ✅ aceptada como declarada | `METODO.md` («Simplificaciones declaradas») y spec 017 («Fuera de alcance: cálculo fiscal definitivo…»). Condición: no presentar ISR ni PTU como cifra fiscal. Ejemplo del alcance: en Ceiba 2029, deducir la PTU llevaría el ISR de 15,768.62 a 0 |
| **M5** CxP sobre compras | ✅ cerrada | CxP = (consumo + ΔInv + atención + comisiones) × DPO/30 en cada mes simulado de los 5 libros con costos (peor ±0.01). Taller 2027-03: **422,921.33** = mi cifra. Zapopan, octubre: laboratorio 53,983.08 e insumos 43,916.92; ahora la ΔInventario se carga a insumos |
| **P1** fondo como ingreso | ✅ aceptada como declarada | `METODO.md` §Intercompañía. El dividendo del HQ se decide con la caja no restringida, así que el fondo no se reparte. Sugerencia: que `METODO.md` diga expresamente que ese saldo no es distribuible |
| **P2** desfase de la cuota | ✅ cerrada | El HQ devenga la cuota desde 2027-07 (11,500 = 8,333.33 + 3,166.67), el mismo mes en que Norte empieza a amortizarla (D&A 39,833.33). El saldo inicial de 500,000 se devenga de octubre de 2026 a septiembre de 2031 |
| **P3** taxonomía | ⚠️ **sigue abierta (menor)** | Honorarios → `especialista` (180) y cargos de las unidades → `franquiciante` ✓. Faltan los **anticipos de ortodoncia de pacientes**, que siguen como `cliente` (180 movimientos): el pagador de la línea es de tipo paciente |
| **P4** documentos | ✅ cerrada | `METODO.md` (80 líneas) y `README.md` (47) existen |
| **N1** (nueva) anticipo en la lectura por cohorte | ⚠️ abierta (método, para la capa semántica) | `cobradoPorCohorte` y la medida de la §7 no cuentan el anticipo aplicado como cobro de su cohorte. Taller, cohorte 2026-10: 615,707.80 de 1,026,233.21 de IC (**60.0 %**), aunque no queda nada por cobrar: aplicados 402,808.26 + castigos 7,717.16 cierran la diferencia. La tasa de cobranza neta de un negocio con anticipos sale falsa contra la meta de ≥ 98 % |

**Respuesta a lo que se me preguntó**:

- **M4 y P1**: los acepto como declarados.
- **M1**: exige código. El número ya es correcto, pero dice «el plan no lo incluye» sin decir que es la propuesta, y
  la propuesta se elige con ese costo fuera.
- **M2**: exige código menor, porque el libro de movimientos paga mal por contraparte.

**Quedan 5 abiertas**: D4, M1, M2, P3 y N1. Ninguna mueve la caja total de un libro.

---

Los scripts de esta revisión están en
`/tmp/claude-1000/-home-gsore-code-template/5c4b4b9d-7be7-4bd0-8845-8bbf60b6b104/scratchpad/revisor/`:

- primera pasada: `ceiba_replica.py`, `taller_replica.py`, `zap_plan.py`, `red_consolida.py`, `red_cuota.py`,
  `cohortes.py`, `identidades_todas.py`, `ceiba_viejo.py`, `semillas_sql.py`, y `corre.mjs` / `viejo.mjs` para las
  corridas;
- re-verificación (`VER=v2`): `golden_v2.py`, `reverifica.py`, `reverifica_d.py`, `reverifica_d6.py`,
  `reverifica_m.py`, `consolidado.mjs` e `iva.mjs`;
- segunda re-verificación (`VER=v3`): `segunda.py`, `iva2.mjs`, `iva_mecanica.py`, `cohorte_motor.mjs`, `reales.mjs`,
  `corre_compat.mjs`, `taller_rep2.py`, `duck.py`, y la copia de la capa en `e360/` con su `e360.duckdb`.

---

## Segunda re-verificación (commit `2fbf01e`)

**Cómo**: recompilé el motor en mi scratchpad; el JS es idéntico al `dist/` del commit. Corrí los tres casos, más estas
corridas extra:

- red dental con `ivaEnFlujo = 1`, y la propuesta del estratega con y sin IVA;
- Ceiba en modo `compat010`;
- los tres casos con palancas de política agresivas.

Repetí con mis scripts los cinco puntos abiertos y la regresión completa.

**La capa dbt la corrí sin escribir en `tools/`**. `corre.mjs` no se queda en `~/.cache`: compila a `dist/`,
regenera `semillas/` y dbt deja `target/` y `logs/` junto a los modelos. Por eso usé una copia en el scratchpad (mi
`dist`, mis semillas y un DuckDB propio) con el venv del lock en `~/.cache`.

- Mis semillas regeneradas son idénticas a las del repo: 0 tablas distintas por sha256.
- `dbt build`: PASS 167 de 167 (58 modelos, 79 pruebas, 30 semillas). `mf validate-configs` sin errores. El cruce de
  flujo operativo contra FCO da 19 de 19.

**Regresión**:

- §9 al peso: 13 de 14 partidas por su campo. El honorario de la §9 (227,995) es el devengado, 227,995.04 ✓; lo que
  sale de caja en octubre ya es neto de retención (M2).
- Ceiba: mi réplica coincide en 17 partidas × 84 meses.
- Taller: la réplica coincide en IC, cobros, anticipos e inventario.
- Identidades en los 6 libros (y en la corrida con IVA): Δ ≤ 0.05; descuadre 0; |redondeo| ≤ 0.05; ninguna caja negativa.
- D1, D3, D6 siguen cerradas.
- Con palancas de política agresivas, los meses reales no cambian en ningún campo (0 de 34 filas reales).
- En modo `compat010` Ceiba reproduce al 0.1.0 (Δ ≤ 0.16, redondeo). En modo normal la única diferencia de fondo es
  el dividendo de 2030-04 (1,049,161.74), que LGSM 19 ahora bloquea porque el cierre de 2029 arrastra −1,645,575.15
  de pérdidas sin absorber. La corrección es buena.

### Los cinco puntos que estaban abiertos

| Punto | Estado | Evidencia (mis cifras) |
|---|---|---|
| **D4** líneas del mes registrado | ✅ cerrada | Σ líneas = libro en Zapopan 2026-10: IC Δ −0.01, producción −0.01, ajustes 0.00, **costo directo 103,900.00 = 103,900.00**, **atención 0.00 = 0.00**, comisiones 0 = 0. Cada línea recibe 103,900 × su peso de IC; las 5 coinciden con mi cuenta (orto 1,551.60 contra 1,551.61, redondeo) |
| **M1** IVA no acreditable | ✅ cerrada | La alerta dice **390,818 (13 %) con los términos iniciales y 503,807 (37 %) con los de la propuesta**: mis cifras (390,817.68 y 503,807.10). Con `ivaEnFlujo = 1`: cargos de las unidades × 1.16 (peor Δ 0.01); ΔEBITDA = −16 % de los cargos; cuota capitalizada en 440,800 con amortización extra de 506.67 al mes; el HQ cobra el 16 %, lo debe en `iva_por_pagar` y lo entera al mes siguiente (Δ ≤ 0.02); ingresos y EBITDA del HQ no cambian. El FCO de la red baja el IVA enterado menos el ISR y la PTU que ahorra: 2027: −378,662.72 + 23,492.69 = **−355,170.03**, y los 23,492.69 son exactamente 58,731.70 (IVA oct–dic 2026) × 40 %. `sensibilidadIva` = {3, 3, 1,586,000, 1,586,000}: la reproduzco, pero ver N2 |
| **M2** retención en el mes registrado | ✅ cerrada | Octubre: honorario pagado **205,195.54** (90 %), retención por enterar **22,799.50**, CxP propia **84,200.50** = 95,000 + 12,000 − 22,799.50, pago a proveedores 120,699.51 (mía 120,699.50). Noviembre: **22,799.50 al SAT** como `retencion_isr`. FCO de octubre 116,731.51 (el centavo sale del reparto) y §9 al peso |
| **P3** taxonomía | ⚠️ **sigue abierta (menor)** | Red dental cerrada: 180 anticipos como `anticipo_paciente` / `pacientes` / `paciente`. Pero el motor toma **la primera** monetización con anticipo del libro, y en el taller hay dos pagadores con anticipo: los **8,384,029.21** de anticipos de constructoras (20.4 % del total, en 69 meses) salen con contraparte `particulares`. El tipo coincide (`cliente`); la contraparte no. Arreglo: un asiento de anticipo por pagador |
| **N1** anticipo en la cohorte | ✅ cerrada | `cobradoPorCohorte(movs, aplicados)` = mi cuenta (Δ 0.00 en los 5 libros). Taller, cohorte 2026-10: **1,018,516.06 / 1,026,233.21 = 99.25 %** (antes 60.0 %). Zapopan: 855,768.00 = IC − castigos (98.80 %). Ninguna cohorte pasa de 1.02 × IC; la tasa mínima hasta 2031-06 es 98.5 % |

### Nuevas

| Punto | Estado | Evidencia |
|---|---|---|
| **N2** la sensibilidad de IVA no mide lo que el IVA mueve | ⚠️ abierta (menor, estratega) | `sensibilidadIva` compara partes en banda (3 → 3) y puente (1,586,000 → 1,586,000). El puente es la deuda máxima consolidada, y en este caso esa es la deuda **inicial** de Zapopan y Centro (886,000 + 700,000, de 2026-10 a 2027-01): no puede moverse. Mientras tanto, con la propuesta, el **EBITDA 2027 de las unidades cae de 1,356,625.49 a 913,618.40 (−443,007.09, −32.7 %)** = 503,807.10 − 60,800 de la cuota, que se capitaliza. Así como está, la sensibilidad se lee como «el IVA no cambia nada». Debe incluir el EBITDA o el FCL de las unidades expuestas (o la deuda nueva desde el corte) |
| **N3** reserva legal con pérdidas sin absorber | ⚠️ abierta (menor; criterio de contador o abogado) | El dividendo ya mira el acumulado al cierre (LGSM 19 ✓), pero la reserva se sigue separando con el saldo de abril (`L.resultados` del mes de la asamblea, que ya trae utilidades del año nuevo sin aprobar). Ceiba 2030-04 separa **404,948.51** con un cierre de 2029 de **−1,645,575.15**; el taller, en 2029-04, separa **50,247.65** con −91,423.51. LGSM 18 pide reintegrar la pérdida de capital «antes de hacerse repartición o **asignación** de utilidades». No mueve la caja ni el resultado (es una reclasificación dentro del capital), pero las bases son inconsistentes: abril para la reserva, diciembre para el dividendo |
| **N4** la capa semántica llama «consolidado» a una suma por libro | ⚠️ abierta (media; capa semántica) | Por SQL sobre el DuckDB: los datos están bien (IC, EBITDA por libro y consolidado, FCO por libro y FCO de la red sin intercompañía son iguales a mi cuenta y a `consolidado()`, con Δ 0.00 en los 19 caso-años). Pero el resumen de `corre.mjs`, bajo el título «caso consolidado: todos sus libros», imprime `ebitda` y `flujo_operativo` **con la intercompañía**. En la red dental 2027: EBITDA 2.22 M contra **2,099,114.34** consolidado (Δ 119,000.02 = devengo diferido del HQ); flujo operativo **2,171,876.88** contra **1,791,876.88** de la red (Δ **380,000**, la cuota: D2 vuelve a aparecer en la capa). El margen mezcla bases: 9.6 % contra 9.05 % consolidado. La capa tiene `ebitda_consolidado`, pero **no tiene un flujo operativo sin intercompañía**. Arreglo: una métrica `flujo_operativo_consolidado` (filtro `es_intercompania = false`) y que el resumen use las consolidadas |

**Nota de lectura (no la cuento)**: la tasa de cobranza de 2031 sale entre 90.4 % y 92.1 % por el corte del horizonte. El
IC de diciembre de 2031 se cobra en 2032 (Ceiba: 1/12 del año, ≈ 9.2 %). Conviene marcar las cohortes abiertas.

### Conteo final

| | Puntos |
|---|---|
| Cerradas con evidencia | D1, D2, D3, D4, D5, D6, M1, M2, M3, M5, N1, P2, P4 (13) |
| Aceptadas como declaradas | M4, P1 (2) |
| **Abiertas** | **P3, N2, N3, N4 (4)**: ninguna mueve la caja de un libro ni la §9. N4 es la de más peso, porque muestra en la capa un flujo operativo de la red 380,000 arriba en 2027 |

---

## Tercera re-verificación (commit `5cae1bb`)

**Cómo**: recompilé en mi scratchpad; el JS es idéntico al `dist/` del commit. Corrí los tres casos, la red dental con
`ivaEnFlujo = 1`, la propuesta con y sin IVA, y Ceiba en `compat010`. Corrí la capa en mi copia: semillas idénticas a
las del repo (0 tablas distintas), `dbt build` 167 de 167, MetricFlow validado, cruce por libro 19 de 19. Además
consulté con `mf query` las métricas consolidadas a precisión completa y las crucé con `consolidado()` del motor y con
mi cuenta. Scripts nuevos: `tercera.py`, `iva_mecanica_v4.py` y `mf4.csv`, en el mismo directorio.

### Los cuatro puntos que estaban abiertos

| Punto | Estado | Evidencia (mis cifras) |
|---|---|---|
| **P3** contraparte del anticipo | ✅ cerrada | Taller: cada anticipo sale a nombre de su pagador (`particulares` y `constructoras`, tipo `cliente`). Por mes y por pagador coincide con mi réplica por línea, peor Δ 0.00. Σ constructoras 8,384,029.19 contra mi 8,384,029.21 (centavos del reparto). Red dental: `anticipo_paciente` / `pacientes` / `paciente`. La caja del taller sigue siendo la suma de sus movimientos (Δ 0.00) |
| **N2** sensibilidad de IVA | ✅ cerrada | `sensibilidadIva` (2027) = {partes en banda 3 → 3; EBITDA de las unidades **1,356,625 → 913,618**; FCO de la red **976,276 → 506,596**}. Mis cifras: EBITDA 1,356,625.49 → 913,618.40 y FCO de la red 976,276.04 → 506,596.05. El Δ del FCO, −469,679.99, se concilia exacto: −IVA enterado 492,377.19 + ISR y PTU que se dejan de pagar 22,697.20. El puente, que no se podía mover, ya no forma parte de la sensibilidad |
| **N3** reserva legal | ✅ cerrada | La reserva solo se separa si el acumulado al cierre del año que aprueba la asamblea es positivo. **0 asambleas** de 31 separan reserva o reparten con un cierre ≤ 0. Ceiba 2030-04 (cierre −1,645,575.15) ya no separa los 404,948.51; el taller 2029-04 ya no separa los 50,247.65. Siguen las de Ceiba 2031-04 (490,731.21, cierre 8,169,049.12) y el taller 2030-04 y 2031-04 (65,747.90 y 104,632.34). El dividendo de Ceiba 2031-04 (3,729,557.16) no cambia. En `compat010` la regla vieja reproduce al 0.1.0 (Δ ≤ 0.16) |
| **N4** consolidado de la capa | ✅ cerrada | Nueva `flujo_operativo_red` y resumen con `ebitda_consolidado`, `margen_ebitda_consolidado_pct` y `flujo_operativo_red`. Red dental 2027 por MetricFlow: flujo operativo de la red **1,791,876.88** (mía 1,791,876.88), EBITDA consolidado **2,099,114.34** (mía igual), margen **9.0460 %** (mío igual). El `flujo_operativo` por libro sigue en 2,171,876.88 y el cruce por libro con el FCO da 19 de 19. En los 19 caso-años, `flujo_operativo_red`, `ebitda_consolidado`, su margen y el IC: MetricFlow = `consolidado()` = mi cuenta, **Δ 0.00** |

### Lo cerrado sigue cerrado

| Comprobación | Resultado |
|---|---|
| §9 al peso | 13 de 14 por su campo, y la 14.ª es el honorario devengado (227,995.04 ✓; la caja paga neto de retención por M2). FCO 116,731.51, centavo de reparto ✓ |
| Identidades en los 6 libros (y en la corrida con IVA) | EBITDA, caja, FCO directo frente a indirecto (con el IVA por pagar en el ΔCT), FCL y resultados con redondeo: Δ ≤ 0.05; descuadre 0; \|redondeo\| ≤ 0.05; sin cajas negativas |
| D1 / D3 / D4 / D6 | Norte en cero antes de abrir · cohorte 2026-10 de Zapopan 848,768.00, ninguna > 1.02 × IC · líneas del registro = libro (costo 103,900, atención 0) · ortodoncia: Δ 0.00 en IC, aplicados, recibidos y saldo |
| D2 / N4 | `consolidado()` = FCO de la red sin intercompañía (Δ 0.00) |
| M1 (`ivaEnFlujo = 1`) | Cargos × 1.16, ΔEBITDA = −16 %, cuota capitalizada en 440,800, el HQ entera al mes siguiente (Δ ≤ 0.02), ΔFCO de la red = −IVA enterado + ISR y PTU ahorrados (exacto). La alerta sigue diciendo 390,818 / 503,807 |
| M2 | Octubre: honorario neto 205,195.54, retención 22,799.50, CxP 84,200.50 · noviembre: 22,799.50 al SAT |
| N1 | `cobradoPorCohorte` = mi cuenta (Δ 0.00); taller 99.25 %, Zapopan 98.80 % |
| Réplicas | Ceiba: 17 partidas × 84 meses (solo `comisiones` −0.01, por presentación) · taller: IC, cobros, anticipos e inventario Δ 0.00 · `compat010` contra 0.1.0: Δ ≤ 0.16 |

### Conteo final

| | Puntos |
|---|---|
| Cerradas con evidencia | D1, D2, D3, D4, D5, D6, M1, M2, M3, M5, N1, N2, N3, N4, P2, P3, P4 (17) |
| Aceptadas como declaradas | M4 (impuestos simplificados: no es cifra fiscal), P1 (fondo como ingreso restringido, no distribuible) (2) |
| **Abiertas** | **0** |

**Nota de lectura (no es discrepancia)**: la tasa de cobranza de 2031 (90.4 % a 92.1 %) sale baja porque el horizonte
corta las cohortes de fin de año, que se cobran en 2032. Conviene marcar las cohortes abiertas en el tablero.
