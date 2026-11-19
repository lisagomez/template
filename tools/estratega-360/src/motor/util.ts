/** Utilidades puras del motor: calendario, redondeo y el generador determinista (mulberry32). */
export const r2 = (x: number): number => Math.round(x * 100) / 100
export const clona = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T
export const anioDe = (m: string): number => Number(m.slice(0, 4))
export const mesNum = (m: string): number => Number(m.slice(5, 7))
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
