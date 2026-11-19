/**
 * Arma `taller-cocinas.json`: un TALLER DE COCINAS A LA MEDIDA, ficticio, que el núcleo no conoce. Otra forma de
 * ingreso (proyectos con anticipo y entrega, lotes para constructoras con avance de obra, pólizas de mantenimiento)
 * y otra estructura (una sola sociedad, SAS, con un despacho de interiorismo que origina clientes). Personas
 * ficticias, cifras dummy. Real (simulado con ruido) hasta septiembre de 2026, plan hasta diciembre de 2031.
 *   node tools/estratega-360/laboratorio/casos/arma-taller-cocinas.mjs
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const AQUI = dirname(fileURLToPath(import.meta.url))
const mat = (pct, dias) => [{ categoria: 'materiales', pct, inventarioDias: dias }]
const proyecto = (id, nombre, x, m) => ({ id, nombre, activos0: 0, churn: 1, ...x, monetizacion: [{ id: 'proyecto', modalidad: 'proyecto', recurrencia: 'unica', implementacion: true, ...m }] })

const caso = {
  caso: 1, id: 'taller-cocinas', nombre: 'Taller de cocinas a la medida (ficticio)', ficticio: true, moneda: 'MXN',
  descripcion: 'Taller FICTICIO de cocinas y closets a la medida: proyectos residenciales con 50 % de anticipo y entrega a dos meses, lotes para constructoras con avance de obra y cobro a 60-90 días, inventario de tableros y herrajes, y pólizas de mantenimiento. Una sola sociedad (SAS) y un despacho de interiorismo que origina clientes.',
  semilla: 777, inicio: '2026-01', corte: '2026-09', fin: '2031-12',
  politica: {
    isr: 0.3, ptu: 0.1, isrDividendo: 0.1, reservaPct: 0.05, reservaTopePct: 0.2, payout: 0.35, cajaMinMeses: 2, dpo: 25, inflPrecio: 0.045, inflCostos: 0.045,
    tasaDeuda: 0.17, wacc: 0.2, cargaSocios: 1.1, cargaEquipo: 1.35, comisionOrigenAliado: 0.08, comisionCRO: 0, ventanaComisionMeses: 12,
    bonoPctEbitda: 0.08, bonoUmbralMargen: 0.12, jvUmbralMrr: 99999999, jvMesesSostenidos: 6, jvTramos: [{ mrr: 99999999, pct: 0.1 }], ventanaRiesgoMeses: 24, pool: 0,
    multiplicadores: { efectivo: 1.5, ip: 1.5, tiempo: 2, red: 1 }, banda: { min: 0.85, max: 1.15 },
    calendario: { pagoIsr: 3, pagoPtu: 5, pagoBono: 2, asamblea: 4, vidaActivoMeses: 60 }, cajaMinOperativa: 200000,
  },
  escenarios: { base: { crec: 1, churn: 1, precio: 1, conv: 1 }, conservador: { crec: 0.7, churn: 1, precio: 0.96, conv: 0.8 }, agresivo: { crec: 1.25, churn: 1, precio: 1.04, conv: 1.1 } },
  fases: [{ id: 'F0', nombre: 'Taller', umbralMrr: 0 }],
  entidades: [{ id: 'TAL', nombre: 'Cocinas del Valle, S.A.S. (ficticia)', tipo: 'taller', rol: 'Diseña, fabrica, instala y cobra', responsabilidad: 'Responde ante el cliente por la obra y su garantía; ante la constructora, por el contrato de suministro.', figura: 'sas', iva: 'traslada' }],
  libros: [{ id: 'taller', nombre: 'Taller', entidad: 'TAL', principal: true, accionistas: [], reservaLegal: true, salida: { base: 'ebitda12', multiplo: 5 } }],
  segmentos: [
    { id: 'RES', nombre: 'Residencial', libro: 'taller', entidad: 'TAL', aliado: 'A1', revShare: 0 },
    { id: 'CON', nombre: 'Constructoras', libro: 'taller', entidad: 'TAL', aliado: null },
  ],
  pagadores: [
    { id: 'particulares', nombre: 'Particulares (saldo contra entrega)', tipo: 'cliente', curva: [0.85, 0.15], castigoPct: 0.01 },
    { id: 'constructoras', nombre: 'Constructoras (estimaciones a 60-90 días)', tipo: 'constructora', curva: [0, 0.15, 0.45, 0.3, 0.1], castigoPct: 0.015 },
  ],
  lineas: [
    proyecto('cocinas-res', 'Cocinas integrales para casa', { segmento: 'RES', lanz: '2026-01', leads0: 22, crec: 0.008, conv: 0.12, mercado: 3000, cac: 3500, shareAliado: 0.35 },
      { nombre: 'Cocina integral', precio: 165000, pagador: 'particulares', anticipoPct: 0.5, devengo: { tipo: 'entrega', meses: 2 }, costosExtra: mat(0.42, 45) }),
    proyecto('closets-res', 'Closets y vestidores', { segmento: 'RES', lanz: '2026-01', leads0: 30, crec: 0.006, conv: 0.1, mercado: 5000, cac: 1500, shareAliado: 0.25 },
      { nombre: 'Closet a la medida', precio: 48000, pagador: 'particulares', anticipoPct: 0.6, devengo: { tipo: 'entrega', meses: 1 }, costosExtra: mat(0.38, 30) }),
    proyecto('cocinas-con', 'Lotes de cocinas para vivienda en serie', { segmento: 'CON', lanz: '2026-04', leads0: 1.2, crec: 0.012, conv: 0.25, mercado: 300, cac: 18000, shareAliado: 0 },
      { nombre: 'Lote de 20 cocinas', precio: 1150000, pagador: 'constructoras', anticipoPct: 0.2, devengo: { tipo: 'lineal', meses: 4 }, costosExtra: mat(0.41, 60) }),
    { id: 'polizas', segmento: 'RES', nombre: 'Pólizas de mantenimiento', lanz: '2026-01', activos0: 20, leads0: 15, crec: 0.005, conv: 0.2, mercado: 2500, churn: 0.02, cac: 300, shareAliado: 0,
      monetizacion: [{ id: 'poliza', nombre: 'Póliza mensual de ajuste y garantía extendida', modalidad: 'suscripcion', recurrencia: 'mensual', precio: 650, pagador: 'particulares', costoVarPct: 0.2 }] },
  ],
  partes: [
    { id: 'C1', nombre: 'Maestro Rogelio Durán (ficticio)', tipo: 'socio_interno', rol: 'Diseño, fabricación y control de obra', libro: 'taller', horasMes: 200, tarifa: 85000, efectivo: 150000, ip: 450000, red: 50000, arriesgaCapital: true, retrib: [38000], pesoBono: 0.4 },
    { id: 'C2', nombre: 'Lic. Marisol Peña (ficticia)', tipo: 'socio_interno', rol: 'Ventas, constructoras y cobranza', libro: 'taller', horasMes: 160, tarifa: 75000, efectivo: 100000, red: 350000, arriesgaCapital: true, retrib: [32000], pesoBono: 0.35 },
    { id: 'C3', nombre: 'Ing. Javier Soto (ficticio)', tipo: 'socio_interno', rol: 'Socio capitalista: finanzas y compras', libro: 'taller', horasMes: 20, tarifa: 90000, efectivo: 1500000, arriesgaCapital: true, retrib: [0], pesoBono: 0.25 },
    { id: 'A1', nombre: 'Estudio Nogal Interiorismo (ficticio)', tipo: 'aliado_vertical', rol: 'Despacho que origina y diseña proyectos residenciales', libro: 'taller', segmento: 'RES', horasMes: 16, tarifa: 70000, red: 600000, arriesgaCapital: true },
    { id: 'AT1', nombre: 'Contadores Asociados (ficticio)', tipo: 'aliado_transversal', rol: 'Contabilidad, nómina y fiscal', libro: 'taller', horasMes: 24, tarifa: 60000, arriesgaCapital: false, fee: 12000 },
  ],
  planVida: [
    { id: 'C1', objetivoHoy: 60000, objetivo3a: 110000, patrimonio10a: 8000000, salidaAnios: 15, riesgo: 'medio', prioridad: 'equilibrio', dedicacion: 'completa', nota: 'Quiere un taller que no dependa de sus manos' },
    { id: 'C2', objetivoHoy: 55000, objetivo3a: 95000, patrimonio10a: 6000000, salidaAnios: 10, riesgo: 'medio', prioridad: 'liquidez', dedicacion: 'completa', nota: 'Sus comisiones de antes pagaban mejor que su fijo' },
    { id: 'C3', objetivoHoy: 0, objetivo3a: 40000, patrimonio10a: 9000000, salidaAnios: 7, riesgo: 'alto', prioridad: 'patrimonio', dedicacion: 'parcial', nota: 'Puso la máquina CNC; espera dividendos' },
    { id: 'A1', objetivoHoy: 25000, objetivo3a: 50000, patrimonio10a: 0, salidaAnios: 5, riesgo: 'bajo', prioridad: 'liquidez', dedicacion: 'parcial', nota: 'Refiere clientes y quiere su parte del proyecto' },
    { id: 'AT1', objetivoHoy: 12000, objetivo3a: 15000, patrimonio10a: 0, salidaAnios: 5, riesgo: 'bajo', prioridad: 'liquidez', dedicacion: 'parcial', nota: 'Fee fijo' },
  ],
  areas: [
    { id: 'fabricacion', nombre: 'Fabricación e instalación', base: 300, por100Clientes: 0, por10Nuevos: 60 },
    { id: 'ventas', nombre: 'Ventas y constructoras', base: 120, por100Clientes: 0, por10Nuevos: 8 },
    { id: 'finanzas', nombre: 'Compras, cobranza y finanzas', base: 40, por100Clientes: 0, por10Nuevos: 2 },
  ],
  asignaciones: [['C1', 'fabricacion', 180, 'A'], ['C1', 'ventas', 20, 'C'], ['C2', 'ventas', 140, 'A'], ['C2', 'finanzas', 20, 'R'], ['C3', 'finanzas', 20, 'A'], ['A1', 'ventas', 16, 'R'], ['AT1', 'finanzas', 24, 'R']],
  gastos: [
    { id: 'renta', concepto: 'Renta de la nave', libro: 'taller', monto: 58000, categoria: 'renta' },
    { id: 'energia', concepto: 'Energía, agua y servicios', libro: 'taller', monto: 16000, categoria: 'general' },
    { id: 'vehiculos', concepto: 'Camionetas de instalación', libro: 'taller', monto: 14000, categoria: 'otros' },
    { id: 'marketing', concepto: 'Showroom digital y redes', libro: 'taller', monto: 18000, categoria: 'marketing' },
    { id: 'software', concepto: 'Diseño 3D y corte', libro: 'taller', monto: 6000, categoria: 'general' },
    { id: 'seguros', concepto: 'Seguros y fianzas de obra', libro: 'taller', monto: 5000, categoria: 'general' },
  ],
  equipo: [
    { id: 'base', libro: 'taller', costo: 21000, metrica: 'fijo', base: 4 },
    { id: 'instaladores', libro: 'taller', costo: 20000, metrica: 'implementaciones', cada: 1.6, redondeo: 'techo', umbral: 0.3 },
    { id: 'ventas', libro: 'taller', costo: 24000, metrica: 'nuevos', cada: 25, redondeo: 'techo', minimo: 1, adquisicion: true },
    { id: 'diseno', libro: 'taller', costo: 32000, metrica: 'fijo', base: 1 },
  ],
  capex: [
    { mes: '2026-01', libro: 'taller', monto: 600000, concepto: 'Herramienta, sierra escuadradora y enchapadora', mantenimiento: false },
    { mes: '2027-03', libro: 'taller', monto: 1400000, concepto: 'Router CNC', mantenimiento: false },
    { mes: '2029-02', libro: 'taller', monto: 900000, concepto: 'Equipamiento de la segunda nave', mantenimiento: false },
    ...[2027, 2028, 2029, 2030, 2031].map((a) => ({ mes: `${a}-01`, libro: 'taller', monto: 90000, concepto: 'Mantenimiento de maquinaria', mantenimiento: true })),
  ],
  aportaciones: [{ mes: '2026-01', libro: 'taller', parte: 'C3', monto: 1500000 }, { mes: '2026-01', libro: 'taller', parte: 'C1', monto: 150000 }, { mes: '2026-01', libro: 'taller', parte: 'C2', monto: 100000 }],
  ronda: null,
  intercompania: [],
  registros: [],
  nova: {
    ofertas: [
      { id: 'K1', nombre: 'Cocina integral', tipo: 'producto', modulos: 'diseño, fabricación, instalación', reuso: 0.6 },
      { id: 'K2', nombre: 'Closets y vestidores', tipo: 'producto', modulos: 'diseño, fabricación, instalación', reuso: 0.7 },
      { id: 'K3', nombre: 'Cocinas en serie', tipo: 'producto', modulos: 'ingeniería de lote, fabricación, instalación por etapa', reuso: 0.85 },
      { id: 'K4', nombre: 'Póliza de mantenimiento', tipo: 'servicio', modulos: 'ajustes, herrajes, garantía extendida', reuso: 0.9 },
    ],
    vehiculos: [{ id: 'VK1', nombre: 'Venta directa con anticipo', comisionCanal: 0 }, { id: 'VK2', nombre: 'Vía despacho de interiorismo', comisionCanal: 0.08 }, { id: 'VK3', nombre: 'Contrato con constructora', comisionCanal: 0 }],
    canales: [{ id: 'AK1', nombre: 'Showroom y redes' }, { id: 'AK2', nombre: 'Referidos del despacho' }, { id: 'AK3', nombre: 'Licitaciones de constructoras' }],
    lineaOferta: [['cocinas-res', 'K1', 1, 'VK1'], ['closets-res', 'K2', 1, 'VK1'], ['cocinas-con', 'K3', 1, 'VK3'], ['polizas', 'K4', 1, 'VK1']],
    lineaCanal: { 'cocinas-res': { AK1: 0.65, AK2: 0.35 }, 'closets-res': { AK1: 0.75, AK2: 0.25 }, 'cocinas-con': { AK3: 1 }, polizas: { AK1: 1 } },
  },
  propuestaReferencia: null,
}

writeFileSync(join(AQUI, 'taller-cocinas.json'), JSON.stringify(caso, null, 1) + '\n')
console.log('casos/taller-cocinas.json escrito')
