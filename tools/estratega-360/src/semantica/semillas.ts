/**
 * Las semillas de la capa semántica, para cualquier caso: catálogos del caso y salidas del motor por corrida
 * (términos × escenario), con `caso_id` como dimensión. Puro: devuelve tablas; quien escribe CSV es el guion.
 * El libro de movimientos de efectivo va completo: es la fuente de las métricas de caja.
 */
import type { Ajustes, Caso } from '../caso.js'
import { simula } from '../motor/simula.js'
import { lecturaPartes } from '../terminos/lectura.js'
import { conAjustes } from '../motor/terminos.js'
import type { Simulacion } from '../motor/tipos.js'

export type Valor = string | number | boolean | null
export type Tabla = Record<string, Valor>[]

export interface CorridaSemilla { terminos: string; escenario: string; ajustes?: Ajustes }

const fecha = (mes: string) => `${mes}-01`
const dso = (curva: readonly number[]) => curva.reduce((a, p, k) => a + p * k * 30, 0)

/** Las corridas estándar de un caso: términos iniciales, la referencia del laboratorio (si hay) y lo que propone el estratega. */
export function corridasDe(c: Caso, estratega?: Ajustes): CorridaSemilla[] {
  const terminos: { terminos: string; ajustes?: Ajustes }[] = [{ terminos: 'inicial' }]
  if (c.propuestaReferencia) terminos.push({ terminos: 'referencia', ajustes: c.propuestaReferencia.ajustes })
  if (estratega) terminos.push({ terminos: 'estratega', ajustes: estratega })
  return terminos.flatMap((t) => Object.keys(c.escenarios).map((escenario) => ({ ...t, escenario })))
}

function catalogos(c: Caso): Record<string, Tabla> {
  const k = { caso_id: c.id }
  return {
    casos: [{ caso_id: c.id, nombre: c.nombre, ficticio: c.ficticio, inicio: fecha(c.inicio), corte: fecha(c.corte), fin: fecha(c.fin), moneda: c.moneda }],
    entidades: c.entidades.map((e) => ({ ...k, entidad_id: e.id, nombre: e.nombre, tipo: e.tipo, padre_id: e.padre ?? null, pct_padre: e.pct ?? null, figura: e.figura, iva: e.iva, rol: e.rol, responsabilidad: e.responsabilidad })),
    libros: c.libros.map((l) => {
      const s = l.saldosIniciales
      return { ...k, libro_id: l.id, nombre: l.nombre, entidad_id: l.entidad, principal: l.principal, reserva_legal: l.reservaLegal, caja_inicial: s.caja, cxc_inicial: s.cxc, cxp_inicial: s.cxp, deuda_inicial: s.deuda, anticipos_inicial: s.anticipos, inventario_inicial: s.inventario, activo_fijo_inicial: s.activoFijo, intangible_inicial: s.intangible, ingreso_diferido_inicial: s.ingresoDiferido, fondo_inicial: s.fondoRestringido, capital_social_inicial: s.capitalSocial, salida_base: l.salida.base, salida_multiplo: l.salida.multiplo, desde: l.desde ? fecha(l.desde) : null }
    }),
    segmentos: c.segmentos.map((s) => ({ ...k, segmento_id: s.id, nombre: s.nombre, libro_id: s.libro, entidad_id: s.entidad, aliado_id: s.aliado })),
    pagadores: c.pagadores.map((p) => ({ ...k, pagador_id: p.id, nombre: p.nombre, tipo: p.tipo, castigo_pct: p.castigoPct, dso_dias: dso(p.curva), curva: p.curva.join('|') })),
    lineas: c.lineas.map((l) => ({ ...k, linea_id: l.id, segmento_id: l.segmento, nombre: l.nombre, lanzamiento: fecha(l.lanz), activos0: l.activos0, leads0: l.leads0, crec: l.crec, conv: l.conv, mercado: l.mercado, churn: l.churn, cac: l.cac, share_aliado: l.shareAliado })),
    monetizaciones: c.lineas.flatMap((l) => l.monetizacion.map((m) => ({ ...k, linea_id: l.id, monetizacion_id: m.id, nombre: m.nombre, modalidad: m.modalidad, recurrencia: m.recurrencia, precio: m.precio, ajuste_pct: m.ajustePct, descuento_pct: m.descuentoPct, pagador_id: m.pagador, costo_var_pct: m.costoVarPct + m.costosExtra.reduce((a, e) => a + e.pct, 0), anticipo_pct: m.anticipoPct, devengo_tipo: m.devengo.tipo, devengo_meses: m.devengo.meses }))),
    plan_vida: c.planVida.map((x) => ({ ...k, participante_id: x.id, objetivo_mensual_hoy: x.objetivoHoy, objetivo_mensual_3a: x.objetivo3a, patrimonio_objetivo_10a: x.patrimonio10a, horizonte_salida_anios: x.salidaAnios, tolerancia_riesgo: x.riesgo, prioridad: x.prioridad, dedicacion: x.dedicacion, nota: x.nota })),
    areas: c.areas.map((a) => ({ ...k, area_id: a.id, nombre: a.nombre, horas_base: a.base, horas_por_100_clientes: a.por100Clientes, horas_por_10_nuevos: a.por10Nuevos })),
    asignaciones: c.asignaciones.map(([p, a, h, raci]) => ({ ...k, participante_id: p, area_id: a, horas_mes: h, raci })),
    politica: [...Object.entries(c.politica).filter(([, v]) => typeof v === 'number').map(([clave, valor]) => ({ ...k, clave, valor: valor as number })),
      { ...k, clave: 'banda_min', valor: c.politica.banda.min }, { ...k, clave: 'banda_max', valor: c.politica.banda.max }],
    partes: c.partes.map((p) => ({
      ...k, participante_id: p.id, nombre: p.nombre, tipo: p.tipo, rol: p.rol, libro_id: p.libro ?? c.libros.find((l) => l.principal)!.id, segmento_id: p.segmento ?? null,
      horas_mes: p.horasMes, tarifa_mercado_mensual: p.tarifa, efectivo: p.efectivo, ip: p.ip, red: p.red, arriesga_capital: p.arriesgaCapital,
      retrib_f0: p.retrib?.[0] ?? 0, retrib_f1: p.retrib?.[1] ?? p.retrib?.[0] ?? 0, retrib_f2: p.retrib?.[2] ?? p.retrib?.[1] ?? p.retrib?.[0] ?? 0, retrib_f3: p.retrib?.[3] ?? p.retrib?.at(-1) ?? 0,
      peso_bono: p.pesoBono, comision_cro: p.comisionCRO, desde: p.desde ? fecha(p.desde) : null,
    })),
    intercompania: c.intercompania.map((i) => ({ ...k, intercompania_id: i.id, concepto: i.concepto, de_id: i.de, a_id: i.a, base: i.base, pct: i.pct, monto: i.monto, restringido: i.restringido, devengo_meses: i.devengoMeses ?? null, mes: i.mes ? fecha(i.mes) : null, desde: i.desde ? fecha(i.desde) : null })),
    ofertas: c.nova.ofertas.map((o) => ({ ...k, oferta_id: o.id, nombre: o.nombre, tipo: o.tipo, modulos: o.modulos, reuso: o.reuso })),
    vehiculos: c.nova.vehiculos.map((v) => ({ ...k, vehiculo_id: v.id, nombre: v.nombre, comision_canal: v.comisionCanal })),
    canales_adquisicion: c.nova.canales.map((x) => ({ ...k, canal_id: x.id, nombre: x.nombre })),
    linea_oferta: c.nova.lineaOferta.map(([l, o, w, v]) => ({ ...k, linea_id: l, oferta_id: o, peso_ingreso: w, vehiculo_id: v })),
    linea_canal: Object.entries(c.nova.lineaCanal).flatMap(([l, mix]) => Object.entries(mix).map(([canal, w]) => ({ ...k, linea_id: l, canal_id: canal, peso_nuevos: w }))),
  }
}

/** Los términos de cada parte en una corrida (lo que la palanca movió, legible por persona). */
function terminos(c: Caso, nombre: string, aj: Ajustes | undefined): Tabla {
  const x = conAjustes(c, aj)
  const m = { ...x.politica.multiplicadores, ...(aj?.multiplicadores ?? {}) }
  return x.partes.map((p) => {
    const seg = p.segmento ? x.segmentos.find((s) => s.id === p.segmento) : undefined
    const regalia = x.intercompania.filter((i) => i.de === p.libro && i.concepto === 'regalia').reduce((a, i) => a + i.pct, 0)
    return {
      caso_id: c.id, terminos: nombre, participante_id: p.id, rev_share: seg?.aliado === p.id ? seg.revShare : 0, jv_factor: seg?.aliado === p.id ? seg.jvFactor : 0,
      honorario_pct: p.honorarioPct, honorario_base: p.honorarioBase, fee_mensual: p.fee, pct_ingresos: p.pct, tope_mensual: p.topeMensual, phantom: p.phantom,
      sueldo: p.sueldo, retrib_f0: p.retrib?.[0] ?? 0, regalia_que_paga_su_libro: regalia, mult_efectivo: m.efectivo, mult_ip: m.ip, mult_tiempo: m.tiempo, mult_red: m.red,
    }
  })
}

/** La fila del motor con `libro` renombrado a `libro_id` y el mes como fecha. */
function conLibroId(k: Record<string, Valor>, f: { libro: string; mes: string }): Record<string, Valor> {
  const r: Record<string, Valor> = { ...k }
  for (const [c, v] of Object.entries(f)) r[c === 'libro' ? 'libro_id' : c] = c === 'mes' ? fecha(String(v)) : (v as Valor)
  return r
}

function salidas(c: Caso, cs: CorridaSemilla, sim: Simulacion): Record<string, Tabla> {
  const k = { caso_id: c.id, terminos: cs.terminos, escenario: cs.escenario }
  const libroDe = (ent: string) => c.libros.find((l) => l.entidad === ent)?.id ?? c.segmentos.find((s) => s.entidad === ent)?.libro ?? c.libros.find((l) => l.principal)!.id
  return {
    motor_finanzas_mensual: sim.finanzas.map((f) => conLibroId(k, f)),
    motor_lineas_mensual: sim.lineas.map((f) => conLibroId(k, f)),
    motor_pagos_mensual: sim.pagos.map((p) => ({ ...k, mes: fecha(p.mes), libro_id: p.libro, participante_id: p.participante, concepto: p.concepto, monto: p.monto })),
    motor_eventos: sim.eventos.map((e) => ({ ...k, mes: fecha(e.mes), tipo: e.tipo, ref: e.ref, valor: e.valor, texto: e.texto })),
    motor_valor_terminal: Object.entries(sim.terminal.porParticipante).map(([pid, v]) => ({ ...k, participante_id: pid, valor_terminal: v })),
    motor_movimientos: sim.movimientos.map((m, i) => ({
      ...k, movimiento_id: `${c.id}-${cs.terminos}-${cs.escenario}-${i + 1}`, fecha_valor: fecha(m.mes), mes_servicio: m.mesServicio ? fecha(m.mesServicio) : null,
      libro_id: libroDe(m.entidad), entidad_id: m.entidad, direccion: m.direccion, actividad: m.actividad, actividad_nif: m.actividadNif, categoria: m.categoria,
      contraparte: m.contraparte, contraparte_tipo: m.contraparteTipo, es_intercompania: m.esIntercompania, es_anticipo_no_aplicado: m.esAnticipoNoAplicado,
      restringido: m.restringido, monto_mxn: m.monto, monto_firmado_mxn: m.direccion === 'entrada' ? m.monto : -m.monto,
    })),
  }
}

/** Todas las tablas de un caso. `razones` son las palancas que el estratega propone (o la referencia del laboratorio). */
export function semillasDeCaso(c: Caso, estratega?: { ajustes: Ajustes; razones: { palanca: string; quien: string[]; porque: string }[] }): Record<string, Tabla> {
  const out: Record<string, Tabla> = catalogos(c)
  const agrega = (t: Record<string, Tabla>) => { for (const [n, filas] of Object.entries(t)) (out[n] ??= []).push(...filas) }
  for (const cs of corridasDe(c, estratega?.ajustes)) {
    const sim = simula(c, { escenario: cs.escenario, ajustes: cs.ajustes })
    agrega(salidas(c, cs, sim))
    if (cs.escenario !== 'base') continue
    agrega({ terminos: terminos(c, cs.terminos, cs.ajustes) })
    agrega({ terminos_intercompania: conAjustes(c, cs.ajustes).intercompania.map((i) => ({ caso_id: c.id, terminos: cs.terminos, intercompania_id: i.id, concepto: i.concepto, base: i.base, pct: i.pct, monto: i.monto })) })
    agrega({ motor_cap_table: sim.capTable.filas.map((f) => ({ caso_id: c.id, terminos: cs.terminos, participante_id: f.id, valor_ajustado: f.valorTotal, pct_pre_ronda: +f.pct.toFixed(8), pct_post_ronda: +(f.pct * sim.dilucion).toFixed(8) })) })
    agrega({ motor_equilibrio: lecturaPartes(sim).partes.map((p) => ({ caso_id: c.id, terminos: cs.terminos, participante_id: p.id, vp_recibe: p.vpRecibe, vp_aporta: p.vpAporta, equilibrio: +p.equilibrio.toFixed(6), banda: p.banda, cobertura_hoy: p.coberturaHoy === null ? null : +p.coberturaHoy.toFixed(6), cobertura_3a: p.cobertura3a === null ? null : +p.cobertura3a.toFixed(6) })) })
  }
  const razones = [
    ...(c.propuestaReferencia?.razones ?? []).map((r, i) => ({ caso_id: c.id, terminos: 'referencia', orden: i + 1, palanca: r.palanca, participantes: r.quien.join(' '), porque: r.porque })),
    ...(estratega?.razones ?? []).map((r, i) => ({ caso_id: c.id, terminos: 'estratega', orden: i + 1, palanca: r.palanca, participantes: r.quien.join(' '), porque: r.porque })),
  ]
  agrega({ razones_propuesta: razones })
  return out
}

/** CSV determinista: columnas en el orden de la primera fila, comillas solo si hacen falta. */
export function aCsv(filas: Tabla): string {
  if (!filas.length) return ''
  const cols = Object.keys(filas[0]!)
  const esc = (v: Valor | undefined) => { if (v === null || v === undefined) return ''; const t = String(v); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
  return [cols.join(','), ...filas.map((f) => cols.map((c) => esc(f[c])).join(','))].join('\n') + '\n'
}
