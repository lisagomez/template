/**
 * Arma `red-dental.json`: una red dental multiespecialidad SINTÉTICA y sin marca, sacada de las fórmulas de ingreso
 * contratado y de cash inflow/outflow (docs/goals/estratega-360-fuentes/). Personas ficticias, cifras dummy.
 * Zapopan, octubre de 2026, es un mes REGISTRADO con los hechos del ejemplo de la fuente (§9): su golden.
 *   node tools/estratega-360/laboratorio/casos/arma-red-dental.mjs
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const AQUI = dirname(fileURLToPath(import.meta.url))

/** Las líneas de una unidad: dos aseguradoras con tabulador, un contrato de cápita, privados y ortodoncia con anticipo. */
function lineas(u, seg, escala, lanz) {
  const L = (id, nombre, x) => ({ id: `${u}-${id}`, segmento: seg, nombre, lanz, ...x })
  const lab = (pct) => [{ categoria: 'insumos', pct: 0.05, inventarioDias: 30 }, ...(pct ? [{ categoria: 'laboratorio', pct }] : [])]
  return [
    L('ppo-a', 'Asegurados del convenio A (tabulador)', { activos0: Math.round(700 * escala), leads0: Math.round(210 * escala), crec: 0.004, conv: 0.1, mercado: Math.round(5200 * escala), churn: 0.03, cac: 350, shareAliado: 0,
      monetizacion: [{ id: 'visitas', nombre: 'Producción mensual por asegurado activo', modalidad: 'tabulador', recurrencia: 'mensual', precio: 650, ajustePct: 0.25, pagador: 'aseg-a', costosExtra: lab(0.07) }] }),
    L('ppo-b', 'Asegurados del convenio B (tabulador)', { activos0: Math.round(400 * escala), leads0: Math.round(130 * escala), crec: 0.004, conv: 0.1, mercado: Math.round(3500 * escala), churn: 0.035, cac: 350, shareAliado: 0,
      monetizacion: [{ id: 'visitas', nombre: 'Producción mensual por asegurado activo', modalidad: 'tabulador', recurrencia: 'mensual', precio: 600, ajustePct: 0.3, pagador: 'aseg-b', costosExtra: lab(0.07) }] }),
    L('capita', 'Contrato de cápita de una empresa (miembros × PMPM)', { activos0: Math.round(3000 * escala), leads0: Math.round(90 * escala), crec: 0.002, conv: 1, mercado: Math.round(4200 * escala), churn: 0.02, cac: 0, shareAliado: 0,
      monetizacion: [{ id: 'pmpm', nombre: 'PMPM (se cobra con o sin uso)', modalidad: 'capita', recurrencia: 'mensual', precio: 45, pagador: 'cap-emp', costosExtra: lab(0.03) }] }),
    L('privado', 'Pacientes privados (lista con descuento)', { activos0: Math.round(350 * escala), leads0: Math.round(140 * escala), crec: 0.006, conv: 0.09, mercado: Math.round(3000 * escala), churn: 0.04, cac: 420, shareAliado: 0,
      monetizacion: [{ id: 'visitas', nombre: 'Producción mensual por paciente activo', modalidad: 'privado', recurrencia: 'mensual', precio: 700, descuentoPct: 0.1, pagador: 'pacientes', costosExtra: lab(0.08) }] }),
    L('orto', 'Planes de ortodoncia (anticipo y servicio en 18 meses)', { activos0: 0, leads0: Math.round(30 * escala), crec: 0.005, conv: 0.1, mercado: Math.round(2000 * escala), churn: 1, cac: 900, shareAliado: 0,
      monetizacion: [{ id: 'plan', nombre: 'Plan de ortodoncia', modalidad: 'privado', recurrencia: 'unica', precio: 38000, pagador: 'pacientes', anticipoPct: 0.4, devengo: { tipo: 'lineal', meses: 18 }, costosExtra: lab(0.1) }] }),
  ]
}

const unidad = (u, nombre) => ({ id: u, nombre, tipo: 'unidad', padre: 'HQ', rol: 'Clínica franquiciada: atiende, factura y cobra; paga regalía, fondo y fee al HQ', responsabilidad: 'Responde ante pacientes y aseguradoras por la atención y su expediente (NOM-004-SSA3); sus especialistas responden por su acto profesional.', figura: 'sc', iva: 'exento' })
const gastos = (libro, ent, f, desde) => [
  { id: `${libro}-renta`, concepto: 'Renta del local', libro, entidad: ent, monto: Math.round(85000 * f), categoria: 'renta', ...(desde ? { desde } : {}) },
  { id: `${libro}-nomina`, concepto: 'Nómina de recepción, asistentes y coordinación', libro, entidad: ent, monto: Math.round(105000 * f), categoria: 'nomina', ...(desde ? { desde } : {}) },
  { id: `${libro}-mkt`, concepto: 'Marketing local', libro, entidad: ent, monto: Math.round(30000 * f), categoria: 'marketing', ...(desde ? { desde } : {}) },
  { id: `${libro}-otros`, concepto: 'Servicios, mantenimiento menor y otros', libro, entidad: ent, monto: Math.round(35000 * f), categoria: 'otros', ...(desde ? { desde } : {}) },
]
const inter = (libro, desde) => [
  { id: `${libro}-regalia`, concepto: 'regalia', de: libro, a: 'hq', base: 'cobros_aplicados', pct: 0.06, ...(desde ? { desde } : {}) },
  { id: `${libro}-fondo`, concepto: 'fondo_marketing', de: libro, a: 'hq', base: 'cobros_aplicados', pct: 0.02, restringido: true, ...(desde ? { desde } : {}) },
  { id: `${libro}-fee`, concepto: 'fee_tecnologico', de: libro, a: 'hq', base: 'fijo', monto: 9500, ...(desde ? { desde } : {}) },
]
const libro = (id, nombre, entidad, dueno, saldos, extra = {}) => ({ id, nombre, entidad, principal: false, accionistas: [{ parte: dueno, pct: 1 }], reservaLegal: false, saldosIniciales: saldos, salida: { base: 'ebitda12', multiplo: 4 }, ...extra })
const especialista = (id, nombre, libroId, seg, horas) => ({ id, nombre, tipo: 'especialista', rol: 'Especialistas por honorario: ortodoncia, endodoncia, periodoncia, cirugía', libro: libroId, segmento: seg, horasMes: horas, tarifa: 60000, arriesgaCapital: false, honorarioPct: 0.28, honorarioBase: 'cobros_aplicados', honorarioCategoria: 'costo_atencion', retencionIsrPct: 0.1 })
const franquiciatario = (id, nombre, libroId, efectivo) => ({ id, nombre, tipo: 'franquiciatario', rol: 'Dueño y director de su unidad', libro: libroId, horasMes: 180, tarifa: 110000, efectivo, arriesgaCapital: true, sueldo: 45000 })
const anual = (libroId, inicio) => Array.from({ length: 6 }, (_, i) => 2026 + i).filter((a) => `${a}-01` >= inicio).map((a) => ({ mes: `${a}-01`, libro: libroId, monto: 120000, concepto: 'Mantenimiento de sillones, rayos X y escáner', mantenimiento: true }))

const caso = {
  caso: 1, id: 'red-dental', nombre: 'Red dental multiespecialidad (sintética)', ficticio: true, moneda: 'MXN',
  descripcion: 'Red dental SINTÉTICA y sin marca, construida desde las fórmulas de ingreso contratado y de flujo de efectivo: un HQ franquiciante y tres unidades con aseguradoras (tabulador y cápita), privados y ortodoncia con anticipo. Personas ficticias, cifras dummy. Zapopan oct-2026 es un mes registrado con el ejemplo de la fuente.',
  giro: 'dental',
  semilla: 606, inicio: '2026-10', corte: '2026-10', fin: '2031-12',
  politica: {
    isr: 0.3, ptu: 0.1, isrDividendo: 0.1, reservaPct: 0.05, reservaTopePct: 0.2, payout: 0.6, cajaMinMeses: 2, dpo: 20, inflPrecio: 0.04, inflCostos: 0.045,
    tasaDeuda: 0.16, wacc: 0.18, cargaSocios: 1.1, cargaEquipo: 1.35, comisionOrigenAliado: 0, comisionCRO: 0, ventanaComisionMeses: 12,
    bonoPctEbitda: 0, bonoUmbralMargen: 1, jvUmbralMrr: 0, jvMesesSostenidos: 1, jvTramos: [{ mrr: 0, pct: 0 }], ventanaRiesgoMeses: 24, pool: 0.05,
    multiplicadores: { efectivo: 1.5, ip: 1.5, tiempo: 2, red: 1 }, banda: { min: 0.85, max: 1.15 },
    calendario: { pagoIsr: 3, pagoPtu: 5, pagoBono: 2, asamblea: 4, vidaActivoMeses: 60 }, cajaMinOperativa: 150000,
  },
  escenarios: { base: { crec: 1, churn: 1, precio: 1, conv: 1 }, conservador: { crec: 0.7, churn: 1.2, precio: 0.97, conv: 0.85 }, agresivo: { crec: 1.3, churn: 0.9, precio: 1.03, conv: 1.1 } },
  fases: [{ id: 'F0', nombre: 'Red en operación', umbralMrr: 0 }],
  entidades: [
    { id: 'HQ', nombre: 'Red Dental HQ, S.A.P.I. de C.V. (ficticia)', tipo: 'franquiciante', rol: 'Franquiciante: marca, protocolos clínicos, plataforma, convenios con aseguradoras y fondo de marketing', responsabilidad: 'Responde por la marca, el manual y la plataforma; no presta servicios clínicos.', figura: 'sapi', iva: 'traslada' },
    unidad('U-ZAP', 'Unidad Zapopan, S.C. (ficticia)'), unidad('U-CEN', 'Unidad Centro, S.C. (ficticia)'), unidad('U-NOR', 'Unidad Norte, S.C. (ficticia, abre en 2027)'),
  ],
  libros: [
    { id: 'hq', nombre: 'HQ franquiciante', entidad: 'HQ', principal: true, accionistas: [], reservaLegal: true, saldosIniciales: { caja: 800000, activoFijo: 400000, ingresoDiferido: 500000, capitalSocial: 1400000 }, salida: { base: 'ebitda12', multiplo: 6 } },
    libro('u-zapopan', 'Unidad Zapopan', 'U-ZAP', 'F1', { caja: 450000, cxc: 520000, cxcPagadores: { 'aseg-a': 300000, 'aseg-b': 150000, pacientes: 70000 }, cxp: 95000, deuda: 900000, anticipos: 126000, inventario: 52000, activoFijo: 1800000, intangible: 300000, capitalSocial: 2800000 }),
    libro('u-centro', 'Unidad Centro', 'U-CEN', 'F2', { caja: 380000, cxc: 410000, cxcPagadores: { 'aseg-a': 240000, 'aseg-b': 110000, pacientes: 60000 }, cxp: 80000, deuda: 700000, anticipos: 90000, inventario: 42000, activoFijo: 1500000, intangible: 280000, capitalSocial: 2400000 }),
    libro('u-norte', 'Unidad Norte', 'U-NOR', 'F3', {}, { desde: '2027-05', cajaMinOperativa: 120000 }),
  ],
  segmentos: [
    { id: 'S-ZAP', nombre: 'Zapopan', libro: 'u-zapopan', entidad: 'U-ZAP', aliado: null }, { id: 'S-CEN', nombre: 'Centro', libro: 'u-centro', entidad: 'U-CEN', aliado: null },
    { id: 'S-NOR', nombre: 'Norte', libro: 'u-norte', entidad: 'U-NOR', aliado: null },
  ],
  pagadores: [
    { id: 'aseg-a', nombre: 'Aseguradora A (convenio con tabulador)', tipo: 'aseguradora', curva: [0.1, 0.45, 0.3, 0.1, 0.05], castigoPct: 0.02 },
    { id: 'aseg-b', nombre: 'Aseguradora B (convenio con tabulador)', tipo: 'aseguradora', curva: [0.05, 0.35, 0.35, 0.15, 0.1], castigoPct: 0.03 },
    { id: 'cap-emp', nombre: 'Empresa con contrato de cápita (mes vencido)', tipo: 'empresa', curva: [0, 1], castigoPct: 0 },
    { id: 'pacientes', nombre: 'Pacientes (copagos y privados)', tipo: 'paciente', curva: [0.92, 0.08], castigoPct: 0.005 },
  ],
  lineas: [...lineas('zap', 'S-ZAP', 1, '2026-10'), ...lineas('cen', 'S-CEN', 0.8, '2026-10'), ...lineas('nor', 'S-NOR', 0.6, '2027-07')],
  partes: [
    { id: 'S1', nombre: 'Dra. Lucía Herrera (ficticia)', tipo: 'socio_interno', rol: 'Dirección clínica de la red: protocolos, calidad y convenios', libro: 'hq', horasMes: 160, tarifa: 140000, efectivo: 1000000, ip: 1200000, red: 500000, arriesgaCapital: true, retrib: [45000], pesoBono: 0.5 },
    { id: 'S2', nombre: 'Ing. Tomás Rivas (ficticio)', tipo: 'socio_interno', rol: 'Operación de la red y plataforma', libro: 'hq', horasMes: 160, tarifa: 120000, efectivo: 400000, ip: 600000, red: 0, arriesgaCapital: true, retrib: [40000], pesoBono: 0.5 },
    franquiciatario('F1', 'Dr. Arturo Méndez (ficticio)', 'u-zapopan', 2800000), franquiciatario('F2', 'Dra. Sara Ibarra (ficticia)', 'u-centro', 2400000),
    franquiciatario('F3', 'Dr. Emilio Navarro (ficticio)', 'u-norte', 3200000),
    especialista('E-ZAP', 'Especialistas de Zapopan (ficticios)', 'u-zapopan', 'S-ZAP', 640), especialista('E-CEN', 'Especialistas de Centro (ficticios)', 'u-centro', 'S-CEN', 520),
    especialista('E-NOR', 'Especialistas de Norte (ficticios)', 'u-norte', 'S-NOR', 400),
    { id: 'AT1', nombre: 'Despacho contable de la red (ficticio)', tipo: 'aliado_transversal', rol: 'Contabilidad, nómina y fiscal del HQ y las unidades', libro: 'hq', horasMes: 60, tarifa: 90000, arriesgaCapital: false, fee: 22000, phantom: 0.003 },
  ],
  planVida: [
    { id: 'S1', objetivoHoy: 90000, objetivo3a: 160000, patrimonio10a: 20000000, salidaAnios: 10, riesgo: 'medio', prioridad: 'crecimiento', dedicacion: 'completa', nota: 'Quiere 10 unidades y convertir la red en referencia de calidad clínica' },
    { id: 'S2', objetivoHoy: 75000, objetivo3a: 130000, patrimonio10a: 12000000, salidaAnios: 8, riesgo: 'medio', prioridad: 'equilibrio', dedicacion: 'completa', nota: 'Construyó la plataforma; quiere que se reconozca como aportación' },
    { id: 'F1', objetivoHoy: 110000, objetivo3a: 150000, patrimonio10a: 9000000, salidaAnios: 12, riesgo: 'medio', prioridad: 'liquidez', dedicacion: 'completa', nota: 'Su unidad es su patrimonio; necesita flujo mensual' },
    { id: 'F2', objetivoHoy: 95000, objetivo3a: 130000, patrimonio10a: 7000000, salidaAnios: 10, riesgo: 'bajo', prioridad: 'liquidez', dedicacion: 'completa', nota: 'Teme que la regalía suba' },
    { id: 'F3', objetivoHoy: 80000, objetivo3a: 140000, patrimonio10a: 8000000, salidaAnios: 10, riesgo: 'alto', prioridad: 'crecimiento', dedicacion: 'completa', nota: 'Invierte todo en abrir Norte' },
    { id: 'E-ZAP', objetivoHoy: 220000, objetivo3a: 260000, patrimonio10a: 0, salidaAnios: 5, riesgo: 'bajo', prioridad: 'liquidez', dedicacion: 'parcial', nota: 'Cobran por lo que atienden; quieren agenda llena' },
    { id: 'AT1', objetivoHoy: 22000, objetivo3a: 30000, patrimonio10a: 0, salidaAnios: 5, riesgo: 'bajo', prioridad: 'liquidez', dedicacion: 'parcial', nota: 'Fee sin riesgo de capital' },
  ],
  areas: [
    { id: 'clinica', nombre: 'Calidad clínica y protocolos', base: 120, por100Clientes: 1, por10Nuevos: 0 },
    { id: 'convenios', nombre: 'Convenios y cobranza a aseguradoras', base: 80, por100Clientes: 1, por10Nuevos: 1 },
    { id: 'operacion', nombre: 'Operación de unidades', base: 160, por100Clientes: 2, por10Nuevos: 1 },
  ],
  asignaciones: [['S1', 'clinica', 100, 'A'], ['S1', 'convenios', 40, 'R'], ['S2', 'operacion', 120, 'A'], ['S2', 'convenios', 30, 'C'], ['F1', 'operacion', 160, 'R'], ['F2', 'operacion', 160, 'R'], ['AT1', 'convenios', 30, 'R']],
  gastos: [
    { id: 'hq-nomina', concepto: 'Nómina del HQ (supervisión clínica y soporte)', libro: 'hq', monto: 55000, categoria: 'nomina' },
    { id: 'hq-oficina', concepto: 'Oficina y servicios del HQ', libro: 'hq', monto: 18000, categoria: 'general' },
    { id: 'hq-plataforma', concepto: 'Plataforma tecnológica de la red', libro: 'hq', monto: 15000, categoria: 'general' },
    ...gastos('u-zapopan', 'U-ZAP', 1), ...gastos('u-centro', 'U-CEN', 0.8), ...gastos('u-norte', 'U-NOR', 0.7, '2027-07'),
  ],
  equipo: [],
  capex: [...anual('u-zapopan', '2027-01'), ...anual('u-centro', '2027-01'), ...anual('u-norte', '2028-01'), { mes: '2027-06', libro: 'u-norte', monto: 2200000, concepto: 'Obra, sillones, rayos X y escáner de Norte', mantenimiento: false }],
  aportaciones: [{ mes: '2027-05', libro: 'u-norte', parte: 'F3', monto: 3200000 }],
  ronda: null,
  intercompania: [...inter('u-zapopan'), ...inter('u-centro'), ...inter('u-norte', '2027-07'), { id: 'u-norte-cuota', concepto: 'cuota_inicial', de: 'u-norte', a: 'hq', base: 'unica', monto: 380000, mes: '2027-06', devengoMeses: 120 }],
  registros: [{
    mes: '2026-10', libro: 'u-zapopan', produccionBruta: 1113828, ajustesContractuales: 247666, castigos: 10394, dCxc: 41500, anticiposRecibidos: 25000, anticiposAplicados: 7000,
    costos: { laboratorio: 60600, insumos: 43300, adquisicion: 0 }, dCxp: 12000, dInventario: 6000, isrPagado: 15000, capex: 15000, intereses: 6000, amortizacion: 14000,
    nota: 'Cierre de octubre de 2026 de Zapopan: el ejemplo de la fuente (cash-inflow-outflow-formula.md §9). IC 866,162 sale del prototipo dental; lo demás son supuestos ilustrativos de la fuente. La ΔCxP del cierre incluye las retenciones por enterar; los 7,000 aplicados salen del saldo inicial de anticipos de ortodoncia (126,000, aplicado en 18 meses).',
  }],
  nova: {
    ofertas: [
      { id: 'OD1', nombre: 'Odontología general y preventiva', tipo: 'servicio', modulos: 'limpieza, resinas, revisión', reuso: 0.9 },
      { id: 'OD2', nombre: 'Ortodoncia', tipo: 'servicio', modulos: 'brackets, alineadores, retención', reuso: 0.6 },
      { id: 'OD3', nombre: 'Especialidades', tipo: 'servicio', modulos: 'endodoncia, periodoncia, cirugía', reuso: 0.5 },
    ],
    vehiculos: [
      { id: 'VD1', nombre: 'Convenio con aseguradora (tabulador)', comisionCanal: 0 }, { id: 'VD2', nombre: 'Contrato de cápita con empresa', comisionCanal: 0 },
      { id: 'VD3', nombre: 'Pago directo del paciente', comisionCanal: 0.02 }, { id: 'VD4', nombre: 'Plan con anticipo y financiamiento', comisionCanal: 0.035 },
    ],
    canales: [{ id: 'AD1', nombre: 'Directorio de la aseguradora' }, { id: 'AD2', nombre: 'Marketing local' }, { id: 'AD3', nombre: 'Referidos de pacientes' }, { id: 'AD4', nombre: 'Convenio con empresa' }],
    lineaOferta: ['zap', 'cen', 'nor'].flatMap((u) => [[`${u}-ppo-a`, 'OD1', 0.7, 'VD1'], [`${u}-ppo-a`, 'OD3', 0.3, 'VD1'], [`${u}-ppo-b`, 'OD1', 0.7, 'VD1'], [`${u}-ppo-b`, 'OD3', 0.3, 'VD1'], [`${u}-capita`, 'OD1', 1, 'VD2'], [`${u}-privado`, 'OD1', 0.5, 'VD3'], [`${u}-privado`, 'OD3', 0.5, 'VD3'], [`${u}-orto`, 'OD2', 1, 'VD4']]),
    lineaCanal: Object.fromEntries(['zap', 'cen', 'nor'].flatMap((u) => [[`${u}-ppo-a`, { AD1: 0.6, AD2: 0.2, AD3: 0.2 }], [`${u}-ppo-b`, { AD1: 0.6, AD2: 0.2, AD3: 0.2 }], [`${u}-capita`, { AD4: 1 }], [`${u}-privado`, { AD2: 0.5, AD3: 0.5 }], [`${u}-orto`, { AD2: 0.4, AD3: 0.6 }]])),
  },
  propuestaReferencia: null,
}

writeFileSync(join(AQUI, 'red-dental.json'), JSON.stringify(caso, null, 1) + '\n')
console.log('casos/red-dental.json escrito')
