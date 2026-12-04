/**
 * L10 · sin cambio silencioso: compara la salida de un consumidor con su foto de antes y exige que cada diferencia esté
 * listada (con su porqué) en `fuentes/cambios.json`, y que ningún cambio listado sobre. Lo usan las pruebas
 * `pruebas/glosario.ts` de pymes-marketing y ventas-whatsapp.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const CAMBIOS = join(import.meta.dirname, '..', 'fuentes', 'cambios.json')

/** Las diferencias hoja por hoja (`.diario.campanas[B - Ventas].frecuencia: 3.4 → null`). */
export function diferencias(antes, ahora, clave = (x, i) => x?.nombre ?? x?.canal ?? String(i)) {
  const out = []
  const rec = (a, b, ruta) => {
    if (JSON.stringify(a) === JSON.stringify(b)) return
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) rec(a[k], b[k], `${ruta}.${k}`)
      return
    }
    if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) { a.forEach((x, i) => rec(x, b[i], `${ruta}[${clave(x, i)}]`)); return }
    out.push({ ruta, antes: a, despues: b })
  }
  rec(antes, ahora, '')
  return out
}

/** Ruta con comodines: `[*]` = cualquier elemento, `.*.` = cualquier clave de un nivel. El resto, literal. */
const escapa = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const patron = (ruta) => new RegExp(`^${ruta.split(/(\[\*\]|\.\*\.)/).map((t) => (t === '[*]' ? '\\[[^\\]]+\\]' : t === '.*.' ? '\\.[^.]+\\.' : escapa(t))).join('')}$`)

/** Las diferencias sin cambio listado, y los cambios listados que no ocurrieron. */
export function revisaCambios(consumidor, difs, cambios = JSON.parse(readFileSync(CAMBIOS, 'utf8')).cambios) {
  const mios = cambios.filter((c) => c.consumidor === consumidor)
  const sinListar = difs.filter((d) => !mios.some((c) => patron(c.ruta).test(d.ruta))).map((d) => `${d.ruta}: ${JSON.stringify(d.antes)} → ${JSON.stringify(d.despues)}`)
  const sobran = mios.filter((c) => !difs.some((d) => patron(c.ruta).test(d.ruta))).map((c) => c.ruta)
  const sinPorque = mios.filter((c) => !c.porque?.trim()).map((c) => c.ruta)
  return { sinListar, sobran, sinPorque }
}
