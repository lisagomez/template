/**
 * Convierte los supuestos del paquete del 28/10 (`pruebas/paquete-2026-10-28/supuestos.js`, código) en el caso
 * `laboratorio/casos/ceiba.json` (datos). Se corre una vez; el JSON es lo que el motor lee.
 *   node tools/estratega-360/laboratorio/convierte-ceiba.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'

const AQUI = dirname(fileURLToPath(import.meta.url))
// el servicio de cada aliado transversal, para el rango de su fee; el contable lleva las tres empresas del grupo
// (Holding, Fábrica y Comercial). Fee partido por servicio: decidido por el laboratorio el 2026-11-22 (TAR-11)
const SERVICIO = { P08: { servicio: 'marketing' }, P09: { servicio: 'contable', empresas: 3 }, P10: { servicio: 'ti' } }
const g = {}
runInNewContext(readFileSync(join(AQUI, '..', 'pruebas', 'paquete-2026-10-28', 'supuestos.js'), 'utf8'), { globalThis: g })
// la ortografía del texto que lee una persona, con el mismo corrector del paquete (solo texto con espacios; ids y cifras no se tocan)
runInNewContext(readFileSync(join(AQUI, '..', 'pruebas', 'paquete-2026-10-28', 'acentos.js'), 'utf8'), { globalThis: g })
const acentua = (x) => (typeof x === 'string' && x.includes(' ') ? g.Acentos.texto(x) : Array.isArray(x) ? x.map(acentua) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, acentua(v)])) : x)
const S = g.SUPUESTOS
const P = S.politica

const figura = { holding: 'sapi', opco: 'sa', vertical: 'unidad_de_negocio' }
const caso = {
  caso: 1, id: 'ceiba', nombre: 'Grupo Ceiba 360', ficticio: true, moneda: 'MXN',
  descripcion: 'Empresa ficticia con personas ficticias y cifras dummy: un grupo de software por verticales con suscripción, setup, aliados con rev share y conversión a JV. Real (simulado con ruido) hasta septiembre de 2026, plan hasta diciembre de 2031.',
  giro: 'software-consultoria',
  semilla: S.semilla, inicio: S.inicio, corte: S.corte, fin: S.fin,
  politica: {
    isr: P.isr, ptu: P.ptu, isrDividendo: P.isrDividendo, reservaPct: P.reservaPct, reservaTopePct: P.reservaTopePct,
    payout: P.payout, cajaMinMeses: P.cajaMinMeses, dpo: P.dpo, inflPrecio: P.inflPrecio, inflCostos: P.inflCostos,
    tasaDeuda: P.tasaDeuda, wacc: P.wacc, cargaSocios: P.cargaSocios, cargaEquipo: P.cargaEquipo,
    comisionOrigenAliado: P.comisionOrigenAliado, comisionCRO: P.comisionCRO, ventanaComisionMeses: 12,
    bonoPctEbitda: P.bonoPctEbitda, bonoUmbralMargen: P.bonoUmbralMargen, jvUmbralMrr: P.jvUmbralMrr,
    jvMesesSostenidos: P.jvMesesSostenidos, jvTramos: P.jvTramos, ventanaRiesgoMeses: P.ventanaRiesgoMeses, pool: P.pool,
    multiplicadores: P.multiplicadores, banda: { min: 0.85, max: 1.15 },
    calendario: { pagoIsr: 3, pagoPtu: 5, pagoBono: 2, asamblea: 4, vidaActivoMeses: 60 },
    cajaMinOperativa: S.cajaMinOperativa,
  },
  escenarios: S.escenarios, fases: S.fases,
  entidades: (S.entidades).map((e) => ({ ...e, figura: figura[e.tipo], iva: 'traslada' })),
  libros: [{
    id: 'grupo', nombre: 'Grupo consolidado (un libro, como el prototipo)', entidad: 'COM', principal: true, accionistas: [],
    reservaLegal: true, salida: { base: 'arr', multiplo: P.multiploArr },
  }],
  segmentos: (S.verticales).map((v) => ({ id: v.id, nombre: v.nombre, libro: 'grupo', entidad: v.id, aliado: v.aliado, revShare: v.revShare, jvFactor: 1 })),
  pagadores: [{ id: 'clientes', nombre: 'Cuentas PyME (cobro a 30 días)', tipo: 'cliente', curva: [0, 1], castigoPct: 0 }],
  lineas: (S.nichos).map((n) => ({
    id: n.id, segmento: n.vertical, nombre: n.nombre, lanz: n.lanz, activos0: n.activos0, leads0: n.leads0, crec: n.crec,
    conv: n.conv, mercado: n.mercado, churn: n.churn, cac: n.cac, shareAliado: n.shareAliado,
    monetizacion: [
      { id: 'cuota', nombre: 'Suscripción mensual', modalidad: 'suscripcion', recurrencia: 'mensual', precio: n.ticket, pagador: 'clientes', costoVarPct: n.costoVar },
      ...(n.setup > 0 ? [{ id: 'setup', nombre: 'Implementación', modalidad: 'setup', recurrencia: 'unica', precio: n.setup, pagador: 'clientes', costoVarPct: 0.35, implementacion: n.setup >= 5000 }] : []),
    ],
  })),
  partes: (S.participantes).map((p) => ({
    // la A de NOVA es Adquisición (decisión del laboratorio del 2026-11-19); el paquete del 28/10 decía «Atencion»
    id: p.id, nombre: p.nombre, tipo: p.tipo, rol: p.rol.replace(/^Atencion:/, 'Adquisición:'), libro: 'grupo', ...(p.vertical ? { segmento: p.vertical } : {}),
    horasMes: p.horasMes, tarifa: p.tarifa, efectivo: p.efectivo ?? 0, ip: p.ip ?? 0, red: p.red ?? 0,
    arriesgaCapital: p.tipo !== 'aliado_transversal',
    ...(p.retrib ? { retrib: p.retrib, pesoBono: p.pesoBono } : {}), comisionCRO: !!p.comisionCRO,
    fee: p.fee ?? 0, pct: p.pct ?? 0, ...(p.desde ? { desde: p.desde } : {}), phantom: p.phantom ?? 0, ...(SERVICIO[p.id] ?? {}),
  })),
  planVida: S.planVida, areas: S.areas, asignaciones: S.asignaciones,
  gastos: [
    ...Object.entries(S.gastosGenerales).map(([k, v]) => ({ id: k, concepto: k, libro: 'grupo', monto: v, categoria: 'general' })),
    { id: 'auditoria', concepto: 'Auditoría PLD, cumplimiento y dictámenes', libro: 'grupo', monto: S.auditoriaAnual, mes: 4, categoria: 'general' },
  ],
  equipo: [
    { id: 'soporte', libro: 'grupo', entidad: 'FAB', costo: S.equipo.soporte.costo, metrica: 'activos', cada: S.equipo.soporte.cada, redondeo: 'techo' },
    { id: 'desarrollo', libro: 'grupo', entidad: 'FAB', costo: S.equipo.desarrollo.costo, metrica: 'activos', cada: S.equipo.desarrollo.cada, base: S.equipo.desarrollo.base, redondeo: 'piso' },
    { id: 'ventas', libro: 'grupo', costo: S.equipo.ventas.costo, metrica: 'nuevos', cada: S.equipo.ventas.cadaNuevos, redondeo: 'techo', minimo: 1, adquisicion: true },
    { id: 'implementacion', libro: 'grupo', costo: S.equipo.implementacion.costo, metrica: 'implementaciones', cada: S.equipo.implementacion.cadaSetups, redondeo: 'techo', umbral: 0.5, adquisicion: true },
    { id: 'gerencias', libro: 'grupo', costo: S.equipo.gerencias.costo, metrica: 'fijo', porFase: S.equipo.gerencias.porFase },
  ],
  capex: Object.entries(S.capex).map(([mes, monto]) => ({ mes, libro: 'grupo', monto, concepto: 'Plataforma, integraciones y equipo', mantenimiento: false })),
  aportaciones: (S.aportaciones).flatMap((a) => Object.entries(a).filter(([k]) => k !== 'mes').map(([parte, monto]) => ({ mes: a.mes, libro: 'grupo', parte, monto }))),
  ronda: { mes: S.ronda.mes, monto: S.ronda.monto, pct: S.ronda.pct, nombre: S.ronda.nombre },
  intercompania: (S.verticales).map((v) => ({ id: `licencia-${v.id}`, concepto: 'licencia_ip', de: v.id, a: 'FAB', base: 'ingresos', pct: P.regaliaIP })),
  registros: [],
  nova: { ofertas: S.ofertas, vehiculos: S.vehiculos, canales: S.canales, lineaOferta: S.nichoOferta, lineaCanal: S.nichoCanal },
  propuestaReferencia: {
    origen: 'Propuesta del paquete del laboratorio, verificada el 2026-10-28 (motor 0.1.0)',
    ajustes: {
      multiplicadores: S.propuesta.multiplicadores,
      segmentos: S.propuesta.verticales,
      partes: Object.fromEntries(Object.entries(S.propuesta.participantes).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([c, x]) => [c === 'pctSetup' ? 'honorarioPct' : c, x]))])),
    },
    razones: S.propuesta.razones,
  },
}
writeFileSync(join(AQUI, 'casos', 'ceiba.json'), JSON.stringify(acentua(caso), null, 1) + '\n')
console.log('casos/ceiba.json escrito')
