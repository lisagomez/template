/**
 * Palancas: qué términos se pueden mover en ESTE caso (salen de su estructura, no de una lista por caso) y una
 * búsqueda determinista que mueve una palanca a la vez mientras baje el desequilibrio de TODAS las partes, sin dejar
 * que la necesidad de deuda puente crezca más de un 25 %. Cada evaluación es una corrida completa del motor.
 */
import type { Ajustes, Caso } from '../caso.js'
import { resuelveRango, type CatalogoRangos, type RangoResuelto, type TipoPalanca } from '../rangos.js'
import { simula } from '../motor/simula.js'
import { lecturaPartes, maxDeuda as maxDeudaDe } from '../terminos/lectura.js'
import { clona } from '../motor/util.js'

export interface Palanca {
  id: string; tipo: TipoPalanca; objeto: 'multiplicador' | 'segmento' | 'parte' | 'intercompania' | 'red' | 'politica'; objetoId: string; campo: string
  /** entre qué valores la mueve la búsqueda, y de dónde sale ese rango (catálogo del laboratorio, caso o supuesto del motor) */
  min: number; max: number; rango: RangoResuelto
  actual: number; etiqueta: string; formato: 'pct' | 'factor' | 'pesos'; afecta: string[]
}
type Base = Omit<Palanca, 'tipo' | 'min' | 'max' | 'rango'>
type Con = (tipo: TipoPalanca, p: Base, empresas?: number) => Palanca

export interface Evaluacion {
  ajustes: Ajustes; eq: Record<string, number>; enBanda: number; fuera: string[]; score: number; maxDeuda: number
  /** en varios escenarios: la distancia a la banda de cada parte, esperada (con pesos) o la peor (sin pesos) */
  d?: Record<string, number>
}

const pctDe = (v: number) => `${(v * 100).toFixed(v < 0.1 ? 1 : 0)} %`
export const formatea = (p: Pick<Palanca, 'formato'>, v: number): string => (p.formato === 'pct' ? pctDe(v) : p.formato === 'factor' ? v.toFixed(2) : Math.round(v).toLocaleString('es-MX'))

/** Las palancas que existen en este caso, deducidas de sus partes, segmentos e intercompañía, con su rango resuelto. */
export function palancasDe(c: Caso, rangos: CatalogoRangos | null = null): Palanca[] {
  const con: Con = (tipo, p, empresas) => { const rango = resuelveRango(tipo, p.actual, p.formato, c, rangos, empresas); return { ...p, tipo, min: rango.min, max: rango.max, rango } }
  const out: Palanca[] = []
  const socios = c.partes.filter((p) => p.tipo === 'socio_interno').map((p) => p.id)
  const m = c.politica.multiplicadores
  if (socios.length > 1) {
    out.push(con('mult-efectivo', { id: 'mult-efectivo', objeto: 'multiplicador', objetoId: 'efectivo', campo: 'efectivo', actual: m.efectivo, etiqueta: 'Multiplicador del efectivo en la cap table', formato: 'factor', afecta: socios }))
    out.push(con('mult-tiempo', { id: 'mult-tiempo', objeto: 'multiplicador', objetoId: 'tiempo', campo: 'tiempo', actual: m.tiempo, etiqueta: 'Multiplicador del tiempo en riesgo', formato: 'factor', afecta: socios }))
    if (c.partes.some((p) => p.ip > 0)) out.push(con('mult-ip', { id: 'mult-ip', objeto: 'multiplicador', objetoId: 'ip', campo: 'ip', actual: m.ip, etiqueta: 'Multiplicador de la propiedad intelectual', formato: 'factor', afecta: socios }))
  }
  for (const s of c.segmentos.filter((x) => x.aliado)) {
    const a = s.aliado!
    if (s.revShare > 0) out.push(con('rev-share', { id: `rs-${s.id}`, objeto: 'segmento', objetoId: s.id, campo: 'revShare', actual: s.revShare, etiqueta: `Rev share de ${s.nombre}`, formato: 'pct', afecta: [a, ...socios] }))
    if (c.politica.jvTramos.some((t) => t.pct > 0) && c.politica.jvUmbralMrr < 1e7) out.push(con('factor-jv', { id: `jv-${s.id}`, objeto: 'segmento', objetoId: s.id, campo: 'jvFactor', actual: s.jvFactor, etiqueta: `Factor de JV de ${s.nombre}`, formato: 'factor', afecta: [a, ...socios] }))
    const conSetup = c.lineas.some((l) => l.segmento === s.id && l.monetizacion.some((x) => x.implementacion && x.recurrencia === 'unica' && x.modalidad === 'setup'))
    if (conSetup) out.push(con('honorario-setup', { id: `hs-${a}`, objeto: 'parte', objetoId: a, campo: 'honorarioPct', actual: c.partes.find((p) => p.id === a)!.honorarioPct, etiqueta: `Honorario de ${nombre(c, a)} sobre el setup que implementa`, formato: 'pct', afecta: [a, ...socios] }))
  }
  if (c.segmentos.some((s) => s.aliado) && c.politica.comisionOrigenAliado > 0) out.push(con('comision-origen', { id: 'com-origen', objeto: 'politica', objetoId: 'comisionOrigenAliado', campo: 'comisionOrigenAliado', actual: c.politica.comisionOrigenAliado, etiqueta: 'Comisión de origen de los aliados', formato: 'pct', afecta: c.segmentos.filter((s) => s.aliado).map((s) => s.aliado!) }))
  for (const p of c.partes) out.push(...palancasDeParte(c, p, socios, con))
  out.push(...palancasIntercompania(c, con))
  return out
}

const nombre = (c: Caso, id: string) => c.partes.find((p) => p.id === id)?.nombre.replace(/\s*\(fictici[ao]s?\)/, '') ?? id

function palancasDeParte(c: Caso, p: Caso['partes'][number], socios: string[], con: Con): Palanca[] {
  const out: Palanca[] = []
  const n = nombre(c, p.id)
  if (p.tipo === 'aliado_transversal') {
    if (p.pct > 0) out.push(con('pct-ingresos', { id: `pct-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'pct', actual: p.pct, etiqueta: `% de ingresos de ${n}`, formato: 'pct', afecta: [p.id] }))
    if (p.pct > 0) out.push(con('tope-mensual', { id: `tope-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'topeMensual', actual: p.topeMensual || 60000, etiqueta: `Tope mensual de ${n}`, formato: 'pesos', afecta: [p.id] }))
    out.push(con('participacion-virtual', { id: `ph-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'phantom', actual: p.phantom, etiqueta: `Participación virtual de ${n}`, formato: 'pct', afecta: [p.id, ...socios] }))
    // con el servicio que presta, el rango de mercado de ese servicio; sin él, el fee mensual genérico
    const tipo: TipoPalanca = p.servicio ? `fee-${p.servicio}` : 'fee-mensual'
    if (p.fee > 0) out.push(con(tipo, { id: `fee-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'fee', actual: p.fee, etiqueta: `Fee mensual de ${n}`, formato: 'pesos', afecta: [p.id] }, p.empresas))
  }
  if (p.tipo === 'especialista' && p.honorarioPct > 0) out.push(con('honorario-especialista', { id: `hon-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'honorarioPct', actual: p.honorarioPct, etiqueta: `Honorario de ${n} sobre lo cobrado`, formato: 'pct', afecta: [p.id] }))
  if (p.tipo === 'franquiciatario' && p.sueldo > 0) out.push(con('sueldo-director', { id: `sueldo-${p.id}`, objeto: 'parte', objetoId: p.id, campo: 'sueldo', actual: p.sueldo, etiqueta: `Sueldo de director de ${n}`, formato: 'pesos', afecta: [p.id] }))
  return out
}

/** La regalía de la red (igual para todas las unidades) y la de cada unidad (p. ej. una regalía de arranque). */
function palancasIntercompania(c: Caso, con: Con): Palanca[] {
  const regalias = c.intercompania.filter((i) => i.concepto === 'regalia')
  if (!regalias.length) return []
  const duenos = (ids: string[]) => c.libros.filter((l) => ids.includes(l.id)).flatMap((l) => l.accionistas.map((a) => a.parte))
  const socios = c.partes.filter((p) => p.tipo === 'socio_interno').map((p) => p.id)
  const red = con('regalia-red', { id: 'regalia-red', objeto: 'red', objetoId: 'regalia', campo: 'pct', actual: regalias[0]!.pct, etiqueta: 'Regalía de la red sobre lo cobrado', formato: 'pct', afecta: [...duenos(regalias.map((r) => r.de)), ...socios] })
  const porUnidad = regalias.map((r) => con('regalia-unidad', { id: `regalia-${r.de}`, objeto: 'intercompania', objetoId: r.id, campo: 'pct', actual: r.pct, etiqueta: `Regalía de ${c.libros.find((l) => l.id === r.de)?.nombre ?? r.de} (arranque o ajuste propio)`, formato: 'pct', afecta: [...duenos([r.de]), ...socios] }))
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

export function evalua(c: Caso, aj: Ajustes, deudaBase: number | null, escenario?: string): Evaluacion {
  // la búsqueda solo lee partes y deuda: corre sin guardar el libro de movimientos
  const sim = simula(c, escenario === undefined ? { ajustes: aj, movimientos: false } : { ajustes: aj, escenario, movimientos: false })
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
/** Distancia de una parte a la banda en una evaluación: la agregada si viene de varios escenarios. */
function distDe(c: Caso, e: Evaluacion, id: string): number {
  if (e.d) return e.d[id] ?? 0
  const { min, max } = c.politica.banda, x = e.eq[id] ?? 0
  return x < min ? min - x : x > max ? x - max : 0
}

function nadieEmpeora(c: Caso, antes: Evaluacion, despues: Evaluacion): boolean {
  return Object.keys(antes.eq).every((id) => {
    const a = distDe(c, antes, id), d = distDe(c, despues, id)
    return a > 0 ? d <= a + 0.01 : d === 0
  })
}

export interface Paso { palanca: Palanca; de: number; a: number; antes: Evaluacion; despues: Evaluacion; compensa?: string }

/** Quién queda peor con un movimiento (las partes que ya estaban fuera y se alejan, o las que salen de banda). */
function empeoran(c: Caso, antes: Evaluacion, despues: Evaluacion): string[] {
  return Object.keys(antes.eq).filter((id) => { const a = distDe(c, antes, id), d = distDe(c, despues, id); return a > 0 ? d > a + 0.01 : d > 0 })
}

/** Las palancas propias de una parte: las que solo la tocan a ella (o a su libro). */
const propiasDe = (palancas: Palanca[], ids: string[]) => palancas.filter((p) => p.afecta.length > 0 && ids.includes(p.afecta[0]!) && p.objeto !== 'red' && p.objeto !== 'multiplicador')

type Candidato = { e: Evaluacion; p: Palanca; v: number; comp?: { p: Palanca; v: number; e: Evaluacion } }
/** Cómo evalúa la búsqueda una opción y si le queda presupuesto (contado en corridas del motor, no en segundos). */
interface Ctx { c: Caso; ev: (aj: Ajustes) => Evaluacion; queda: () => boolean }

function mejorSimple(x: Ctx, palancas: Palanca[], actual: Evaluacion, usadas: Set<string>): { mejor: Candidato | null; vetados: Candidato[] } {
  const { c } = x
  let mejor: Candidato | null = null
  const vetados: Candidato[] = []
  for (const p of palancas.filter((y) => !usadas.has(y.id) && y.afecta.some((id) => actual.fuera.includes(id)))) {
    for (const v of rejilla(p)) {
      if (Math.abs(v - valorDe(p, actual.ajustes)) < 1e-9) continue
      if (!x.queda()) return { mejor, vetados }
      const e = x.ev(conPalanca(c, actual.ajustes, p, v))
      if (!nadieEmpeora(c, actual, e)) { if (e.score < actual.score) vetados.push({ e, p, v }); continue }
      if (!mejor || e.score < mejor.e.score - 1e-12) mejor = { e, p, v }
    }
  }
  return { mejor, vetados }
}

/** Mirada a dos pasos: un movimiento vetado se acepta si la palanca propia de quien empeora lo compensa. */
function mejorCompensado(x: Ctx, palancas: Palanca[], actual: Evaluacion, usadas: Set<string>, vetados: Candidato[]): Candidato | null {
  const { c } = x
  let mejor: Candidato | null = null
  for (const a of vetados.sort((x, y) => x.e.score - y.e.score).slice(0, 3)) {
    const quien = empeoran(c, actual, a.e)
    for (const b of propiasDe(palancas, quien).filter((y) => !usadas.has(y.id) && y.id !== a.p.id)) {
      for (const v of rejilla(b)) {
        if (!x.queda()) return mejor
        const e = x.ev(conPalanca(c, a.e.ajustes, b, v))
        if (!nadieEmpeora(c, actual, e)) continue
        if (!mejor || e.score < mejor.e.score - 1e-12) mejor = { ...a, comp: { p: b, v, e } }
      }
    }
  }
  return mejor
}

/** En qué escenarios busca, con qué pesos (null: el peor escenario, minimax) y cuántas corridas del motor puede gastar. */
export interface OpcionesBusqueda { escenarios?: readonly string[]; pesos?: Record<string, number> | null; presupuesto?: number }
export interface Busqueda { inicial: Evaluacion; final: Evaluacion; pasos: Paso[]; corridas: number; cortada: boolean }

/** Una opción en varios escenarios: score y distancia por parte esperados (con pesos) o los del peor escenario. */
function evaluaEscenarios(c: Caso, aj: Ajustes, escenarios: readonly string[], pesos: Record<string, number> | null, deudas: Record<string, number> | null): Evaluacion {
  const es = escenarios.map((s) => evalua(c, aj, deudas?.[s] ?? null, s))
  const w = (i: number) => pesos![escenarios[i]!]!
  const agrega = (xs: number[]) => (pesos ? xs.reduce((a, x, i) => a + w(i) * x, 0) : Math.max(...xs))
  const { min, max } = c.politica.banda
  const dist = (x: number) => (x < min ? min - x : x > max ? x - max : 0)
  const eq: Record<string, number> = {}, d: Record<string, number> = {}
  for (const id of Object.keys(es[0]!.eq)) {
    const ds = es.map((e) => dist(e.eq[id] ?? 0))
    d[id] = agrega(ds)
    eq[id] = pesos ? es.reduce((a, e, i) => a + w(i) * (e.eq[id] ?? 0), 0) : es[ds.indexOf(Math.max(...ds))]!.eq[id]!
  }
  const fuera = Object.keys(d).filter((id) => d[id]! > 0)
  return { ajustes: aj, eq, d, enBanda: Object.keys(d).length - fuera.length, fuera, score: agrega(es.map((e) => e.score)), maxDeuda: Math.max(...es.map((e) => e.maxDeuda)) }
}

/**
 * Búsqueda: en cada ronda aplica la mejor palanca que no empeore a nadie (o el mejor par compensado); para si nada
 * mejora. Sin `escenarios`, la de siempre, en el base. Con varios, minimiza la pérdida esperada (pesos) o la del peor
 * escenario (sin pesos), y «nadie empeora» se mide con la distancia agregada. Al agotar el presupuesto se detiene y
 * lo dice; como se cuenta en corridas, el corte cae en el mismo lugar en cualquier máquina (RNF-10).
 */
export function busca(c: Caso, rangos: CatalogoRangos | null = null, maxRondas = 8, o: OpcionesBusqueda = {}): Busqueda {
  const palancas = palancasDe(c, rangos)
  const varios = o.escenarios !== undefined
  const escenarios = o.escenarios ?? []
  const sinPeso = o.pesos ? escenarios.filter((s) => !(typeof o.pesos![s] === 'number' && Number.isFinite(o.pesos![s]))) : []
  if (sinPeso.length) throw new Error(`faltan los pesos de: ${sinPeso.join(', ')} (un peso que no se dio no se inventa)`)
  let corridas = 0, cortada = false
  const porEval = varios ? escenarios.length : 1
  const queda = () => { const ok = o.presupuesto === undefined || corridas + porEval <= o.presupuesto; if (!ok) cortada = true; return ok }
  const evalBase = (aj: Ajustes, deudas: Record<string, number> | null, deuda: number | null): Evaluacion => {
    corridas += porEval
    return varios ? evaluaEscenarios(c, aj, escenarios, o.pesos ?? null, deudas) : evalua(c, aj, deuda)
  }
  const inicial = evalBase({}, null, null)
  const deudas = varios ? Object.fromEntries(escenarios.map((s) => [s, maxDeudaDe(simula(c, { escenario: s, movimientos: false }))])) : null
  if (varios) corridas += escenarios.length
  const ctx: Ctx = { c, ev: (aj) => evalBase(aj, deudas, inicial.maxDeuda), queda }
  let actual = { ...inicial, score: evalBase({}, deudas, inicial.maxDeuda).score }
  const pasos: Paso[] = []
  const usadas = new Set<string>()
  for (let r = 0; r < maxRondas && actual.fuera.length && !cortada; r++) {
    const { mejor, vetados } = mejorSimple(ctx, palancas, actual, usadas)
    const par = mejorCompensado(ctx, palancas, actual, usadas, vetados)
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
  return { inicial, final: actual, pasos, corridas, cortada }
}
