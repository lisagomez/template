/**
 * Palancas: qué términos se pueden mover en ESTE caso (salen de su estructura, no de una lista por caso) y una
 * búsqueda determinista que mueve una palanca a la vez mientras baje el desequilibrio de TODAS las partes, sin dejar
 * que la necesidad de deuda puente crezca más de un 25 %. Cada evaluación es una corrida completa del motor.
 */
import type { Ajustes, Caso } from '../caso.js'
import { simula } from '../motor/simula.js'
import { lecturaPartes, maxDeuda as maxDeudaDe } from '../terminos/lectura.js'
import { clona } from '../motor/util.js'

export interface Palanca {
  id: string; objeto: 'multiplicador' | 'segmento' | 'parte' | 'intercompania' | 'red' | 'politica'; objetoId: string; campo: string
  min: number; max: number; actual: number; etiqueta: string; formato: 'pct' | 'factor' | 'pesos'; afecta: string[]
}

export interface Evaluacion { ajustes: Ajustes; eq: Record<string, number>; enBanda: number; fuera: string[]; score: number; maxDeuda: number }

const pctDe = (v: number) => `${(v * 100).toFixed(v < 0.1 ? 1 : 0)} %`
export const formatea = (p: Palanca, v: number): string => (p.formato === 'pct' ? pctDe(v) : p.formato === 'factor' ? v.toFixed(2) : Math.round(v).toLocaleString('es-MX'))

/** Las palancas que existen en este caso, deducidas de sus partes, segmentos e intercompañía. */
export function palancasDe(c: Caso): Palanca[] {
  const out: Palanca[] = []
  const socios = c.partes.filter((p) => p.tipo === 'socio_interno').map((p) => p.id)
  const m = c.politica.multiplicadores
  if (socios.length > 1) {
    out.push({ id: 'mult-efectivo', objeto: 'multiplicador', objetoId: 'efectivo', campo: 'efectivo', min: 1, max: 2.5, actual: m.efectivo, etiqueta: 'Multiplicador del efectivo en la cap table', formato: 'factor', afecta: socios })
    out.push({ id: 'mult-tiempo', objeto: 'multiplicador', objetoId: 'tiempo', campo: 'tiempo', min: 1.5, max: 3, actual: m.tiempo, etiqueta: 'Multiplicador del tiempo en riesgo', formato: 'factor', afecta: socios })
    if (c.partes.some((p) => p.ip > 0)) out.push({ id: 'mult-ip', objeto: 'multiplicador', objetoId: 'ip', campo: 'ip', min: 1, max: 2.5, actual: m.ip, etiqueta: 'Multiplicador de la propiedad intelectual', formato: 'factor', afecta: socios })
  }
  for (const s of c.segmentos.filter((x) => x.aliado)) {
    const a = s.aliado!
    if (s.revShare > 0) out.push({ id: `rs-${s.id}`, objeto: 'segmento', objetoId: s.id, campo: 'revShare', min: 0, max: 0.2, actual: s.revShare, etiqueta: `Rev share de ${s.nombre}`, formato: 'pct', afecta: [a, ...socios] })
    if (c.politica.jvTramos.some((t) => t.pct > 0) && c.politica.jvUmbralMrr < 1e7) out.push({ id: `jv-${s.id}`, objeto: 'segmento', objetoId: s.id, campo: 'jvFactor', min: 0.4, max: 2, actual: s.jvFactor, etiqueta: `Factor de JV de ${s.nombre}`, formato: 'factor', afecta: [a, ...socios] })
    const conSetup = c.lineas.some((l) => l.segmento === s.id && l.monetizacion.some((x) => x.implementacion && x.recurrencia === 'unica' && x.modalidad === 'setup'))
    if (conSetup) out.push({ id: `hs-${a}`, objeto: 'parte', objetoId: a, campo: 'honorarioPct', min: 0, max: 0.5, actual: c.partes.find((p) => p.id === a)!.honorarioPct, etiqueta: `Honorario de ${nombre(c, a)} sobre el setup que implementa`, formato: 'pct', afecta: [a, ...socios] })
  }
  if (c.segmentos.some((s) => s.aliado) && c.politica.comisionOrigenAliado > 0) out.push({ id: 'com-origen', objeto: 'politica', objetoId: 'comisionOrigenAliado', campo: 'comisionOrigenAliado', min: 0, max: 0.25, actual: c.politica.comisionOrigenAliado, etiqueta: 'Comisión de origen de los aliados', formato: 'pct', afecta: c.segmentos.filter((s) => s.aliado).map((s) => s.aliado!) })
  for (const p of c.partes) out.push(...palancasDeParte(c, p, socios))
  out.push(...palancasIntercompania(c))
  return out
}

const nombre = (c: Caso, id: string) => c.partes.find((p) => p.id === id)?.nombre.replace(/\s*\(fictici[ao]s?\)/, '') ?? id

function palancasDeParte(c: Caso, p: Caso['partes'][number], socios: string[]): Palanca[] {
  const out: Palanca[] = []
  const n = nombre(c, p.id)
  if (p.tipo === 'aliado_transversal') {
    if (p.pct > 0) out.push({ id: `pct-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'pct', min: 0, max: 0.02, actual: p.pct, etiqueta: `% de ingresos de ${n}`, formato: 'pct', afecta: [p.id] })
    if (p.pct > 0) out.push({ id: `tope-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'topeMensual', min: 5000, max: 60000, actual: p.topeMensual || 60000, etiqueta: `Tope mensual de ${n}`, formato: 'pesos', afecta: [p.id] })
    out.push({ id: `ph-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'phantom', min: 0, max: 0.01, actual: p.phantom, etiqueta: `Participación virtual de ${n}`, formato: 'pct', afecta: [p.id, ...socios] })
    if (p.fee > 0) out.push({ id: `fee-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'fee', min: Math.round(p.fee * 0.5), max: Math.round(p.fee * 1.6), actual: p.fee, etiqueta: `Fee mensual de ${n}`, formato: 'pesos', afecta: [p.id] })
  }
  if (p.tipo === 'especialista' && p.honorarioPct > 0) out.push({ id: `hon-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'honorarioPct', min: 0.18, max: 0.4, actual: p.honorarioPct, etiqueta: `Honorario de ${n} sobre lo cobrado`, formato: 'pct', afecta: [p.id] })
  if (p.tipo === 'franquiciatario' && p.sueldo > 0) out.push({ id: `sueldo-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'sueldo', min: Math.round(p.sueldo * 0.6), max: Math.round(p.sueldo * 1.8), actual: p.sueldo, etiqueta: `Sueldo de director de ${n}`, formato: 'pesos', afecta: [p.id] })
  return out
}

/** La regalía de la red (igual para todas las unidades) y la de cada unidad (p. ej. una regalía de arranque). */
function palancasIntercompania(c: Caso): Palanca[] {
  const regalias = c.intercompania.filter((i) => i.concepto === 'regalia')
  if (!regalias.length) return []
  const duenos = (ids: string[]) => c.libros.filter((l) => ids.includes(l.id)).flatMap((l) => l.accionistas.map((a) => a.parte))
  const socios = c.partes.filter((p) => p.tipo === 'socio_interno').map((p) => p.id)
  const red: Palanca = { id: 'regalia-red', objeto: 'red', objetoId: 'regalia', campo: 'pct', min: 0.04, max: 0.1, actual: regalias[0]!.pct, etiqueta: 'Regalía de la red sobre lo cobrado', formato: 'pct', afecta: [...duenos(regalias.map((r) => r.de)), ...socios] }
  const porUnidad = regalias.map((r): Palanca => ({ id: `regalia-${r.de}`, objeto: 'intercompania', objetoId: r.id, campo: 'pct', min: 0.03, max: 0.1, actual: r.pct, etiqueta: `Regalía de ${c.libros.find((l) => l.id === r.de)?.nombre ?? r.de} (arranque o ajuste propio)`, formato: 'pct', afecta: [...duenos([r.de]), ...socios] }))
  return [red, ...porUnidad]
}

/** Pone el valor de una palanca en unos ajustes (copia). */
export function conPalanca(c: Caso, aj: Ajustes, p: Palanca, v: number): Ajustes {
  const a = clona(aj)
  const set = (k: 'segmentos' | 'partes' | 'intercompania', id: string) => { const r = ((a[k] ??= {}) as Record<string, Record<string, number>>); r[id] = { ...(r[id] ?? {}), [p.campo]: v } }
  if (p.objeto === 'multiplicador') a.multiplicadores = { ...(a.multiplicadores ?? {}), [p.campo]: v }
  else if (p.objeto === 'segmento') set('segmentos', p.objetoId)
  else if (p.objeto === 'parte') set('partes', p.objetoId)
  else if (p.objeto === 'intercompania') set('intercompania', p.objetoId)
  else if (p.objeto === 'politica') a.politica = { ...(a.politica ?? {}), [p.campo]: v }
  else for (const r of c.intercompania.filter((i) => i.concepto === 'regalia')) { const x = ((a.intercompania ??= {}) as Record<string, Record<string, number>>); x[r.id] = { ...(x[r.id] ?? {}), pct: v } }
  return a
}

/** Valor vigente de una palanca dados unos ajustes. */
export function valorDe(p: Palanca, aj: Ajustes): number {
  const g = (k: 'segmentos' | 'partes' | 'intercompania', id: string) => (aj[k] as Record<string, Record<string, number>> | undefined)?.[id]?.[p.campo]
  const v = p.objeto === 'multiplicador' ? aj.multiplicadores?.[p.campo] : p.objeto === 'segmento' ? g('segmentos', p.objetoId) : p.objeto === 'parte' ? g('partes', p.objetoId)
    : p.objeto === 'intercompania' ? g('intercompania', p.objetoId) : p.objeto === 'politica' ? aj.politica?.[p.campo] : undefined
  return typeof v === 'number' ? v : p.actual
}

export function evalua(c: Caso, aj: Ajustes, deudaBase: number | null): Evaluacion {
  const sim = simula(c, { ajustes: aj })
  const L = lecturaPartes(sim)
  const { min, max } = c.politica.banda
  const eq: Record<string, number> = {}
  let dist = 0, centro = 0
  const fuera: string[] = []
  for (const p of L.partes) {
    eq[p.id] = p.equilibrio
    const d = p.equilibrio < min ? min - p.equilibrio : p.equilibrio > max ? p.equilibrio - max : 0
    if (d > 0) fuera.push(p.id)
    dist += d * d; centro += (p.equilibrio - 1) ** 2
  }
  const maxDeuda = maxDeudaDe(sim)
  const exceso = deudaBase && deudaBase > 0 ? Math.max(0, maxDeuda / deudaBase - 1.25) : 0
  // la distancia a la banda pesa más que el conteo: meter a una parte en banda pasándole el exceso a otra no cuenta como mejora
  return { ajustes: aj, eq, enBanda: L.partes.length - fuera.length, fuera, score: 10 * fuera.length + 100 * dist + 0.5 * centro + 50 * exceso, maxDeuda }
}

const rejilla = (p: Palanca, n = 7) => Array.from({ length: n }, (_, i) => p.min + (p.max - p.min) * i / (n - 1)).map((v) => (p.formato === 'pesos' ? Math.round(v / 500) * 500 : Math.round(v * 10000) / 10000))

/** Nadie paga la mejora de otro: quien ya estaba fuera de banda no se aleja más, y quien estaba en banda no sale. */
function nadieEmpeora(c: Caso, antes: Evaluacion, despues: Evaluacion): boolean {
  const { min, max } = c.politica.banda
  const dist = (x: number) => (x < min ? min - x : x > max ? x - max : 0)
  return Object.keys(antes.eq).every((id) => {
    const a = dist(antes.eq[id]!), d = dist(despues.eq[id] ?? 0)
    return a > 0 ? d <= a + 0.01 : d === 0
  })
}

export interface Paso { palanca: Palanca; de: number; a: number; antes: Evaluacion; despues: Evaluacion; compensa?: string }

/** Quién queda peor con un movimiento (las partes que ya estaban fuera y se alejan, o las que salen de banda). */
function empeoran(c: Caso, antes: Evaluacion, despues: Evaluacion): string[] {
  const { min, max } = c.politica.banda
  const dist = (x: number) => (x < min ? min - x : x > max ? x - max : 0)
  return Object.keys(antes.eq).filter((id) => { const a = dist(antes.eq[id]!), d = dist(despues.eq[id] ?? 0); return a > 0 ? d > a + 0.01 : d > 0 })
}

/** Las palancas propias de una parte: las que solo la tocan a ella (o a su libro). */
const propiasDe = (palancas: Palanca[], ids: string[]) => palancas.filter((p) => p.afecta.length > 0 && ids.includes(p.afecta[0]!) && p.objeto !== 'red' && p.objeto !== 'multiplicador')

type Candidato = { e: Evaluacion; p: Palanca; v: number; comp?: { p: Palanca; v: number; e: Evaluacion } }

function mejorSimple(c: Caso, palancas: Palanca[], actual: Evaluacion, usadas: Set<string>, base: number): { mejor: Candidato | null; vetados: Candidato[] } {
  let mejor: Candidato | null = null
  const vetados: Candidato[] = []
  for (const p of palancas.filter((x) => !usadas.has(x.id) && x.afecta.some((id) => actual.fuera.includes(id)))) {
    for (const v of rejilla(p)) {
      if (Math.abs(v - valorDe(p, actual.ajustes)) < 1e-9) continue
      const e = evalua(c, conPalanca(c, actual.ajustes, p, v), base)
      if (!nadieEmpeora(c, actual, e)) { if (e.score < actual.score) vetados.push({ e, p, v }); continue }
      if (!mejor || e.score < mejor.e.score - 1e-12) mejor = { e, p, v }
    }
  }
  return { mejor, vetados }
}

/** Mirada a dos pasos: un movimiento vetado se acepta si la palanca propia de quien empeora lo compensa. */
function mejorCompensado(c: Caso, palancas: Palanca[], actual: Evaluacion, usadas: Set<string>, vetados: Candidato[], base: number): Candidato | null {
  let mejor: Candidato | null = null
  for (const a of vetados.sort((x, y) => x.e.score - y.e.score).slice(0, 3)) {
    const quien = empeoran(c, actual, a.e)
    for (const b of propiasDe(palancas, quien).filter((x) => !usadas.has(x.id) && x.id !== a.p.id)) {
      for (const v of rejilla(b)) {
        const e = evalua(c, conPalanca(c, a.e.ajustes, b, v), base)
        if (!nadieEmpeora(c, actual, e)) continue
        if (!mejor || e.score < mejor.e.score - 1e-12) mejor = { ...a, comp: { p: b, v, e } }
      }
    }
  }
  return mejor
}

/** Búsqueda: en cada ronda aplica la mejor palanca que no empeore a nadie (o el mejor par compensado); para si nada mejora. */
export function busca(c: Caso, maxRondas = 8): { inicial: Evaluacion; final: Evaluacion; pasos: Paso[] } {
  const palancas = palancasDe(c)
  const inicial = evalua(c, {}, null)
  let actual = { ...inicial, score: evalua(c, {}, inicial.maxDeuda).score }
  const pasos: Paso[] = []
  const usadas = new Set<string>()
  for (let r = 0; r < maxRondas && actual.fuera.length; r++) {
    const { mejor, vetados } = mejorSimple(c, palancas, actual, usadas, inicial.maxDeuda)
    const par = mejorCompensado(c, palancas, actual, usadas, vetados, inicial.maxDeuda)
    const final = (x: Candidato | null) => x?.comp?.e ?? x?.e
    const elegido = par && (!mejor || final(par)!.score < mejor.e.score - 1e-9) ? par : mejor
    if (!elegido || final(elegido)!.score >= actual.score - 1e-9) break
    pasos.push({ palanca: elegido.p, de: valorDe(elegido.p, actual.ajustes), a: elegido.v, antes: actual, despues: elegido.e })
    usadas.add(elegido.p.id)
    if (elegido.comp) {
      pasos.push({ palanca: elegido.comp.p, de: valorDe(elegido.comp.p, elegido.e.ajustes), a: elegido.comp.v, antes: elegido.e, despues: elegido.comp.e, compensa: elegido.p.id })
      usadas.add(elegido.comp.p.id)
    }
    actual = final(elegido)!
  }
  return { inicial, final: actual, pasos }
}
