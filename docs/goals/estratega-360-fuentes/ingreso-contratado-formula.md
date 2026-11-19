# Ingreso contratado (contracted revenue): definición y fórmula

Red dental multiespecialidad en red con aseguradoras (Ocluma OS). Definición gobernada en la capa semántica (MetricFlow).

## Definición
Lo que la clínica tiene derecho a cobrar por lo que produjo, valorizado con el contrato de cada pagador. Se reconoce a tarifa contratada; la diferencia contra el precio de lista es un contra-ingreso (NIF D-1 / IFRS 15 / ASC 606), no un gasto.

## Fórmula
IC = Σ_aseg Σ_proc (Q × Tarifa_convenio)      ← PPO / tabulador
   + Σ_contratos capitados (Miembros × PMPM)  ← cápita, se cobra con o sin uso
   + Σ_proc privados (Q × Precio_lista × (1 − d))  ← pago directo, d = descuento

Equivalente: IC = Producción bruta − Ajustes contractuales

## Métricas derivadas
- Tasa de ajuste = Ajustes ÷ Producción bruta
- Cobranza neta = Cobrado ÷ IC (meta ≥ 98 %, leer por aseguradora)
- Backlog contratado (RPO) = Σ planes aceptados no ejecutados × tarifa contratada + Σ Miembros × PMPM × meses restantes de contrato
- Costo de atención % = (Honorarios + laboratorio + insumos) ÷ IC

## MetricFlow
```yaml
- name: ingreso_contratado
  type: simple
  type_params:
    measure: ingreso_contratado   # sum(ingreso_contratado_mxn) en fct_produccion_contratada
- name: tasa_cobranza_neta
  type: ratio
  type_params:
    numerator: cobrado
    denominator: ingreso_contratado
```

## En dbt
`fct_produccion_contratada.ingreso_contratado_mxn` = case modalidad
- capitado → cápita asignada a prorrata del precio de lista (int_capitacion_asignada)
- tabulador → tarifa_convenio_mxn
- privado → precio_lista_mxn × (1 − descuento_pct)

Pruebas: tabulador ≤ precio de lista; cobrado ≤ IC × 1.02; Σ cápita asignada = miembros × PMPM por clínica-aseguradora-mes.

## Ejemplo (datos ficticios del prototipo)
Zapopan, octubre 2026: producción bruta $1,113,828 − ajustes $247,666 = IC $866,162 (ajuste 22.2 %).

Nota: en SaaS, "contracted revenue" suele referirse a CARR (ARR vigente + contratos firmados aún no activos). Aquí se usa en el sentido de ingreso por servicios valorizado a tarifa contractual.
