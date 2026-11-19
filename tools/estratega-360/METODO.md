# El método de los tres relojes (marca blanca)

Fuentes: `docs/goals/estratega-360-fuentes/ingreso-contratado-formula.md` y `cash-inflow-outflow-formula.md`, tomadas
en marca blanca el 2026-11-19. Cada línea de aquí es una función de `src/metodo/puentes.ts` o una regla del motor, con su
prueba en `pruebas/`.

## Los tres relojes

| Reloj | Evento | Métrica | Fecha |
|---|---|---|---|
| Producción | lo que se entregó, a precio de lista | `produccion_bruta` | mes del servicio |
| Devengo | el derecho de cobro a tarifa contratada | `ingreso_contratado` (IC) = producción bruta − ajustes contractuales | mes del servicio |
| Caja | el dinero en banco | `cash_inflow`, `cash_outflow` | fecha valor |

El ajuste contractual (lista → tarifa de convenio, o el descuento de un privado) es contra-ingreso (NIF D-1), no gasto.
En una suscripción, el backlog contratado (CARR/RPO) se reporta aparte del IC.

## Modalidades, a tarifa contratada

Tabulador (lista × (1 − ajuste)), cápita (miembros × PMPM, con o sin uso), privado (lista × (1 − descuento)),
suscripción (cuota por cliente activo), setup (por única vez), proyecto (anticipo al firmar, devengo a la entrega o por
avance). Un contrato de única vez puede llevar anticipo: entra a caja al firmar como pasivo y se aplica al devengar; lo no
anticipado va a CxC y se cobra con la curva de su pagador.

## Puentes (identidades, no estimaciones)

```
cobros operativos      = IC − castigos − ΔCxC + ΔAnticipos
cobros aplicados       = IC − castigos − ΔCxC                (base de una regalía: sin IVA ni anticipos no aplicados)
pagos operativos       = costos devengados − ΔCxP + ΔInventario + ΔPrepagos + impuestos pagados
EBITDA devengado       = IC − castigos − costo de atención − opex      (el margen divide entre IC)
ΔCT                    = ΔCxC + ΔInventario + ΔPrepagos − ΔCxP − ΔAnticipos  (y los pasivos devengados: bono, retenciones, ingreso diferido)
FCO                    = EBITDA devengado − ΔCT − impuestos pagados = Σ movimientos de operación (directo = indirecto)
FCL del inversionista  = FCO − CapEx de mantenimiento − servicio de deuda (intereses y amortización pactada)
COC                    = Σ 12 meses de FCL ÷ efectivo invertido (capital inicial + aportaciones de sus dueños)
CCC                    = DSO + DIO − DPO
cobranza esperada(t)   = Σ_k IC(t−k) × (1 − castigo) × p(k),  Σ p(k) = 1
```

Barrer la línea revolvente con caja sobrante es una decisión de financiamiento, no servicio de deuda: no entra al FCL.
La versión del COC sobre EBITDA se conserva aparte como proxy (`cashOnCashEbitda`).

## Caja en centavos

Cada flujo se asienta en el libro de movimientos redondeado al centavo, y la caja de cada libro ES la suma de sus
movimientos (saldo con tolerancia cero). Lo devengado no se redondea: el residuo de cada mes (menor de 1 peso, medido en
menos de 50 centavos) se lleva a resultados en la columna `redondeo`, y el balance cierra en 0.00. Un residuo mayor no se
absorbe: queda como descuadre.

## Intercompañía y consolidación

```
CI_red = CI_unidades + CI_HQ − intercompañía        CO_red = CO_unidades + CO_HQ − intercompañía
saldo del fondo = Σ recaudado − Σ gastado ≥ 0        (efectivo restringido)
```

Regalía, fee, fondo, licencia y cuota inicial son outflow de quien paga e inflow de quien cobra en el mismo mes. La
cuota inicial entra completa a caja de quien la cobra y se difiere en su devengo durante el contrato; en quien la paga es
inversión (intangible que se amortiza). El fondo de marketing se reconoce como ingreso restringido del principal y su
gasto en medios como gasto suyo; su saldo es efectivo restringido y **no es distribuible**: aunque quede en el capital del
principal, no entra a la base de dividendos de los socios (el reparto sale de la caja no restringida). El FCO de la red se calcula desde los movimientos de
operación sin intercompañía.

## Vistas

La renta es operación en la vista gerencial y financiamiento en la vista NIF B-2 (pagos de arrendamiento, NIF D-5).

## Meses registrados

Un mes con cierre registrado usa sus hechos (producción, ajustes, castigos, ΔCxC, anticipos, costos variables, ΔCxP,
ΔInventario, impuestos, capex, intereses y amortización) en lugar de la simulación del libro, y los términos (honorarios,
regalía, fondo, fee) se aplican igual. Lo cobrado liquida primero lo que ya se debía (lo más viejo primero), con su mes de
servicio. Lo recibido como anticipo abre contratos con el calendario de su monetización; lo aplicado sale del saldo previo.
La ΔCxP del cierre incluye las retenciones por enterar.

## Simplificaciones declaradas

ISR anual sin pagos provisionales ni deducción de la PTU, y PTU sobre la utilidad del año: **no son cifras fiscales**, son
las del modelo. IVA fuera del flujo por omisión, como el ejemplo de la fuente; con `politica.ivaEnFlujo = 1`, lo que una
entidad exenta paga a una que traslada lleva 16 % no acreditable (costo o inversión de quien paga) y quien cobra lo entera
al SAT el mes siguiente. Si el caso tiene esa exposición y no lo incluye, el estratega cuantifica el IVA con los términos
iniciales y con los de su propuesta, y evalúa la propuesta también con el IVA dentro (sensibilidad);
propiedad intelectual aportada fuera de balance; valor de salida por múltiplo. Nada de esto sustituye el dictamen de
abogado y contador.
