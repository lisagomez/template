/**
 * La expresión de una fórmula: una sola forma que se EJECUTA (con `null` ≠ 0 y división entre cero = `null`), se
 * IMPRIME para personas y se COMPILA a la expresión de una métrica derivada de MetricFlow. Las tres salen del mismo
 * árbol: no hay una fórmula en el código y otra en el YAML.
 */
import type { Expr } from './tipos.js'

export const v = (nombre: string): Expr => ({ v: nombre })
export const n = (valor: number): Expr => ({ n: valor })
export const div = (a: Expr, b: Expr): Expr => ({ op: '/', a, b })
export const mul = (a: Expr, b: Expr): Expr => ({ op: '*', a, b })
export const sum = (a: Expr, b: Expr): Expr => ({ op: '+', a, b })
export const res = (a: Expr, b: Expr): Expr => ({ op: '-', a, b })

/** Las variables que usa la expresión, en orden de aparición y sin repetir. */
export function variablesDe(e: Expr, vistas: string[] = []): string[] {
  if ('v' in e) { if (!vistas.includes(e.v)) vistas.push(e.v) }
  else if ('op' in e) { variablesDe(e.a, vistas); variablesDe(e.b, vistas) }
  return vistas
}

/**
 * Ejecuta la expresión. Una variable sin valor (`null`) contagia `null`: no se toma como cero. Dividir entre cero da
 * `null`, nunca `Infinity` ni 0.
 */
export function ejecuta(e: Expr, valores: Readonly<Record<string, number | null>>): number | null {
  if ('n' in e) return e.n
  if ('v' in e) {
    const x = valores[e.v]
    return x === undefined || x === null || !Number.isFinite(x) ? null : x
  }
  const a = ejecuta(e.a, valores)
  const b = ejecuta(e.b, valores)
  if (a === null || b === null) return null
  switch (e.op) {
    case '+': return a + b
    case '-': return a - b
    case '*': return a * b
    case '/': return b === 0 ? null : a / b
  }
}

const PRECEDENCIA = { '+': 1, '-': 1, '*': 2, '/': 2 } as const

function imprime(e: Expr, nombre: (v: string) => string, divide: (a: string, b: string) => string, padre = 0, derecha = false): string {
  if ('n' in e) return String(e.n)
  if ('v' in e) return nombre(e.v)
  const p = PRECEDENCIA[e.op]
  if (e.op === '/') {
    const t = divide(imprime(e.a, nombre, divide, p), imprime(e.b, nombre, divide, p, true))
    return p < padre || (derecha && p === padre) ? `(${t})` : t
  }
  const t = `${imprime(e.a, nombre, divide, p)} ${e.op === '*' ? '×' : e.op} ${imprime(e.b, nombre, divide, p, true)}`
  return p < padre || (derecha && p === padre && e.op !== '*') ? `(${t})` : t
}

/** Para personas: `spend ÷ impressions × 1000`. */
export function texto(e: Expr): string {
  return imprime(e, (x) => x, (a, b) => `${a} ÷ ${b}`)
}

/**
 * Para MetricFlow: la expresión de una métrica derivada, con cada variable traducida al nombre de su métrica base y
 * cada divisor protegido con `nullif(…, 0)` (dividir entre cero da NULL, como la función).
 */
export function sql(e: Expr, nombre: (v: string) => string): string {
  return imprime(e, nombre, (a, b) => `${a} / nullif(${b}, 0)`).replace(/ × /g, ' * ')
}
