/**
 * La elección entre opciones (spec 017, RF-50 a RF-58, RF-65 y RF-66). Función pura sobre la tabla opción × escenario:
 * - con pesos, ordena por la pérdida esperada de equilibrio; el tope de caja y las marcas son restricciones duras;
 * - sin pesos, solo recomienda la opción igual o mejor que las demás en todos los escenarios y en las dos pérdidas;
 * - nunca elige: recomienda, y la elección la registra quien decide con su cita textual.
 */
import { z } from 'zod'
import { peorEscenario, type EnEscenario, type OpcionEvaluada } from './escenarios.js'

export const preferenciasEsquema = z.strictObject({
  /** el peso que quien decide le da a cada escenario; se normalizan; cero = se muestra pero no cuenta */
  pesos: z.record(z.string(), z.number().nonnegative()).optional(),
  /** la pérdida de caja máxima que acepta en cualquier escenario que cuente, en pesos */
  topeCaja: z.number().nonnegative().optional(),
})
export type Preferencias = z.infer<typeof preferenciasEsquema>

export interface Registro { tipo: 'eleccion' | 'acepta-marca'; opcion: string; eslabon: string | null; cita: string; autor: string; fecha: string; huella: string }
export interface Marca { eslabon: string; escenario: string | null; motivo: 'bajo-piso' | 'piso-desconocido'; texto: string }

export interface OpcionDecidida {
  id: string; nombre: string; porEscenario: EnEscenario[]
  /** lo que gana en su mejor escenario y lo que aguanta en el peor (entre los que cuentan) */
  mejor: EnEscenario; peor: EnEscenario
  /** la pérdida esperada de equilibrio con los pesos de quien decide; null sin pesos */
  esperadaEquilibrio: number | null
  sobreTope: string[]; marcas: Marca[]; recomendable: boolean; porQueNo: string[]
}
export interface Eleccion {
  opciones: OpcionDecidida[]; escenarios: string[]; cuentan: string[]
  pesos: Record<string, number> | null; topeCaja: number | null
  recomendada: string | null; porque: string
}

const EPS = 1e-9
const pctTxt = (x: number) => `${(x * 100).toFixed(0)} %`

/** Pesos normalizados, o null si no los hay. Pesos parciales o todos en cero no se adivinan: es un error. */
export function normaliza(escenarios: readonly string[], pesos: Record<string, number> | undefined): Record<string, number> | null {
  if (!pesos) return null
  const ajenos = Object.keys(pesos).filter((e) => !escenarios.includes(e))
  if (ajenos.length) throw new Error(`pesos de escenarios que el caso no tiene: ${ajenos.join(', ')}`)
  const faltan = escenarios.filter((e) => pesos[e] === undefined)
  if (faltan.length) throw new Error(`faltan los pesos de: ${faltan.join(', ')} (un peso que no se dio no se inventa)`)
  const suma = escenarios.reduce((a, e) => a + pesos[e]!, 0)
  if (suma <= 0) throw new Error('los pesos suman cero')
  return Object.fromEntries(escenarios.map((e) => [e, pesos[e]! / suma]))
}

/** Serialización canónica (claves ordenadas a toda profundidad): dos opciones con los mismos ajustes son la misma. */
const canon = (x: unknown): string => (Array.isArray(x) ? `[${x.map(canon).join(',')}]` : x && typeof x === 'object'
  ? `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${canon((x as Record<string, unknown>)[k])}`).join(',')}}` : JSON.stringify(x))
const clave = (o: OpcionEvaluada) => canon(o.ajustes)

function decide(o: OpcionEvaluada, cuentan: string[], pesos: Record<string, number> | null, tope: number | null, marcas: Marca[], aceptadas: Set<string>): OpcionDecidida {
  const xs = o.porEscenario.filter((x) => cuentan.includes(x.escenario))
  const mejor = xs.reduce((m, x) => (x.perdidaEquilibrio < m.perdidaEquilibrio - EPS ? x : m), xs[0]!)
  const esperada = pesos ? xs.reduce((a, x) => a + pesos[x.escenario]! * x.perdidaEquilibrio, 0) : null
  const sobreTope = tope === null ? [] : xs.filter((x) => x.perdidaCaja > tope + 1e-6).map((x) => x.escenario)
  const activas = marcas.filter((m) => (m.escenario === null || cuentan.includes(m.escenario)) && !aceptadas.has(`${o.id}|${m.eslabon}`))
  const porQueNo = [...sobreTope.map((e) => `en ${e} pierde más caja que el tope`), ...activas.map((m) => m.texto)]
  return { id: o.id, nombre: o.nombre, porEscenario: o.porEscenario, mejor, peor: peorEscenario(o, cuentan), esperadaEquilibrio: esperada, sobreTope, marcas: activas, recomendable: porQueNo.length === 0, porQueNo }
}

/** Igual o mejor que todas las demás en cada escenario que cuenta y en las dos pérdidas (no necesita pesos). */
const domina = (o: OpcionDecidida, todas: OpcionDecidida[], cuentan: string[]) => todas.every((q) => q.id === o.id || cuentan.every((e) => {
  const a = o.porEscenario.find((x) => x.escenario === e)!, b = q.porEscenario.find((x) => x.escenario === e)!
  return a.perdidaEquilibrio <= b.perdidaEquilibrio + EPS && a.perdidaCaja <= b.perdidaCaja + 1e-6
}))

/** Ordena con pesos: menor pérdida esperada; a igualdad, mejor peor escenario; a igualdad, el orden de entrada. */
const orden = (a: OpcionDecidida, b: OpcionDecidida) => (Math.abs(a.esperadaEquilibrio! - b.esperadaEquilibrio!) > EPS ? a.esperadaEquilibrio! - b.esperadaEquilibrio! : a.peor.perdidaEquilibrio - b.peor.perdidaEquilibrio)

export function elige(tabla: readonly OpcionEvaluada[], preferencias: Preferencias = {}, marcas: Record<string, Marca[]> = {}, aceptaciones: readonly Registro[] = []): Eleccion {
  const pref = preferenciasEsquema.parse(preferencias)
  const escenarios = tabla[0]?.porEscenario.map((x) => x.escenario) ?? []
  const pesos = normaliza(escenarios, pref.pesos)
  const cuentan = pesos ? escenarios.filter((e) => pesos[e]! > 0) : escenarios
  const tope = pref.topeCaja ?? null
  const aceptadas = new Set(aceptaciones.filter((r) => r.tipo === 'acepta-marca').map((r) => `${r.opcion}|${r.eslabon}`))
  const unicas = tabla.filter((o, i) => tabla.findIndex((q) => clave(q) === clave(o)) === i)
  const todas = unicas.map((o) => decide(o, cuentan, pesos, tope, marcas[o.id] ?? [], aceptadas))
  const conPesos = pesos ? `con tus pesos (${cuentan.map((e) => `${e} ${pctTxt(pesos[e]!)}`).join(', ')}); es consecuencia de esos pesos, no un pronóstico` : ''
  const sinTope = tope === null ? ' No fijaste tope de caja: se recomienda solo por equilibrio, con la pérdida de caja a la vista.' : ''
  let recomendada: OpcionDecidida | null = null, porque: string
  if (pesos) {
    recomendada = todas.filter((o) => o.recomendable).sort(orden)[0] ?? null
    porque = recomendada
      ? `${recomendada.nombre}: la menor pérdida esperada de equilibrio (${recomendada.esperadaEquilibrio!.toFixed(3)}) ${conPesos}. Su peor escenario es ${recomendada.peor.escenario}.${sinTope}`
      : `Ninguna opción se puede recomendar: ${todas.map((o) => `${o.nombre} (${o.porQueNo.join('; ')})`).join(' · ')}.`
  } else {
    recomendada = todas.find((o) => o.recomendable && domina(o, todas, cuentan)) ?? null
    porque = recomendada
      ? `${recomendada.nombre} es igual o mejor que las demás en todos los escenarios y en las dos pérdidas: no necesita pesos.${sinTope}`
      : 'Sin pesos no hay recomendación: ninguna opción es igual o mejor que las demás en todos los escenarios. Da el peso de cada escenario.'
  }
  // dos o tres opciones a la vista, siempre con la recomendada
  const vista = (pesos ? [...todas].sort(orden) : todas).slice(0, 3)
  if (recomendada && !vista.includes(recomendada)) vista[vista.length - 1] = recomendada
  return { opciones: vista, escenarios, cuentan, pesos, topeCaja: tope, recomendada: recomendada?.id ?? null, porque }
}

/** Huella del registro: dos FNV-1a de 32 bits con semillas distintas (sin BigInt ni dependencias: el núcleo solo llega a zod). */
function huella(x: Omit<Registro, 'huella'>): string {
  const texto = JSON.stringify([x.tipo, x.opcion, x.eslabon, x.cita, x.autor, x.fecha])
  const fnv = (semilla: number) => { let h = semilla >>> 0; for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619) >>> 0; return h.toString(16).padStart(8, '0') }
  return fnv(0x811c9dc5) + fnv(0x01000193)
}

const firmaEsquema = z.strictObject({ cita: z.string().trim().min(1, 'sin cita textual no hay registro'), autor: z.string().trim().min(1), fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })

/** RF-57 y RF-58: la elección es de quien decide; el sistema solo la registra con su cita textual. */
export function registraEleccion(e: Eleccion, opcion: string, firma: { cita: string; autor: string; fecha: string }): Registro {
  const f = firmaEsquema.parse(firma)
  if (!e.opciones.some((o) => o.id === opcion)) throw new Error(`«${opcion}» no es una de las opciones presentadas`)
  const r = { tipo: 'eleccion' as const, opcion, eslabon: null, ...f }
  return { ...r, huella: huella(r) }
}

/** RF-66: el eslabón marcado acepta la opción con su propia cita; verificar que es él lo hace la capa, no el núcleo. */
export function aceptaMarca(opcion: string, eslabon: string, firma: { cita: string; autor: string; fecha: string }): Registro {
  const f = firmaEsquema.parse(firma)
  const r = { tipo: 'acepta-marca' as const, opcion, eslabon, ...f }
  return { ...r, huella: huella(r) }
}
