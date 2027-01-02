/** Utilidades puras del motor: calendario, redondeo y el generador determinista (mulberry32). */
export const r2 = (x: number): number => Math.round(x * 100) / 100
const ES_MX = new Intl.NumberFormat('es-MX')
/** Un monto con separador de miles, igual que `x.toLocaleString('es-MX')` pero con el formateador hecho una sola vez: crearlo en cada texto de evento costaba 9 µs por llamada. */
export const miles = (x: number): string => ES_MX.format(x)
const NO_PLANO = Symbol('no plano'), OMITE = Symbol('omite')

/** Copia un valor con las reglas de JSON (sin `undefined` ni funciones, -0 → 0, NaN e Infinity → null); si no es dato plano, avisa. */
function copia(v: unknown, enArreglo: boolean, prof: number): unknown {
  if (v === null) return null
  switch (typeof v) {
    case 'string': case 'boolean': return v
    case 'number': return Number.isFinite(v) ? (v === 0 ? 0 : v) : null
    case 'undefined': case 'function': case 'symbol': return enArreglo ? null : OMITE
    case 'object': break
    default: throw NO_PLANO
  }
  if (prof > 200 || typeof (v as { toJSON?: unknown }).toJSON === 'function') throw NO_PLANO
  if (Array.isArray(v)) {
    const out: unknown[] = []
    for (let i = 0; i < v.length; i++) out.push(copia(v[i], true, prof + 1))
    return out
  }
  const proto = Object.getPrototypeOf(v)
  if (proto !== Object.prototype && proto !== null) throw NO_PLANO
  const out: Record<string, unknown> = {}
  for (const k of Object.keys(v)) {
    if (k === '__proto__') throw NO_PLANO
    const x = copia((v as Record<string, unknown>)[k], false, prof + 1)
    if (x !== OMITE) out[k] = x
  }
  return out
}

/**
 * Copia profunda con el resultado exacto de `JSON.parse(JSON.stringify(o))`, sin pasar por texto: el motor copia el
 * caso en cada corrida y la búsqueda de palancas corre más de mil. Lo que no es dato plano (fechas, mapas, ciclos) va
 * por el camino de JSON, con su mismo resultado o su mismo error.
 */
export function clona<T>(o: T): T {
  try {
    const x = copia(o, false, 0)
    if (x !== OMITE) return x as T
  } catch (e) { if (e !== NO_PLANO) throw e }
  return JSON.parse(JSON.stringify(o)) as T
}

/** El dígito en la posición `i`, o -1 si no es un dígito (o no hay tal posición). */
const digito = (m: string, i: number): number => { const d = m.charCodeAt(i) - 48; return d >= 0 && d <= 9 ? d : -1 }
/**
 * Año y mes de un `AAAA-MM`, leídos de sus dígitos: una corrida los pide miles de veces. Si la cadena no trae dígitos en
 * esas posiciones, van por `Number` sobre el recorte, que es lo que hacían siempre, con el mismo resultado.
 */
export const anioDe = (m: string): number => {
  const a = digito(m, 0), b = digito(m, 1), c = digito(m, 2), d = digito(m, 3)
  return a >= 0 && b >= 0 && c >= 0 && d >= 0 ? a * 1000 + b * 100 + c * 10 + d : Number(m.slice(0, 4))
}
export const mesNum = (m: string): number => {
  const a = digito(m, 5), b = digito(m, 6)
  return a >= 0 && b >= 0 ? a * 10 + b : Number(m.slice(5, 7))
}
/** Índice del mes desde el año 0. */
export const ord = (m: string): number => anioDe(m) * 12 + mesNum(m) - 1
export const mesDe = (i: number): string => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`

export function meses(inicio: string, fin: string): string[] {
  const out: string[] = []
  for (let i = ord(inicio); i <= ord(fin); i++) out.push(mesDe(i))
  return out
}

export function prng(seed: number): () => number {
  let a = seed >>> 0
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Suma de una lista, en orden (el orden importa para reproducir cifras al centavo). */
export const suma = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0)

/** Agrega un monto a una clave de un registro numérico. */
export function acumula(r: Record<string, number>, k: string, v: number): void { r[k] = (r[k] ?? 0) + v }

/** Tasa interna de retorno mensual por bisección; null si no cambia de signo. */
export function tir(flujos: readonly number[]): number | null {
  let lo = -0.99, hi = 1.0
  const vpn = (r: number) => flujos.reduce((a, f, i) => a + f / Math.pow(1 + r, i), 0)
  if (vpn(lo) * vpn(hi) > 0) return null
  for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (vpn(lo) * vpn(mid) <= 0) hi = mid; else lo = mid }
  return (lo + hi) / 2
}
