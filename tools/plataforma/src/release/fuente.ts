/** Las dos formas de leer el registro: un directorio (laboratorio, pruebas) o HTTP por la única salida del tenant. */
import { existsSync, readFileSync } from 'node:fs'
import { join, normalize } from 'node:path'
import type { Fuente } from './verifica.js'

export function fuenteDirectorio(dir: string): Fuente {
  return {
    async lee(ruta: string) {
      const r = normalize(join(dir, ruta))
      if (!r.startsWith(normalize(dir))) return null
      return existsSync(r) ? readFileSync(r) : null
    },
  }
}

/** Solo GET, solo bajo `base`, con tope de tamaño: el agente de sync no sigue redirecciones a otro host. */
export function fuenteHttp(base: string, tope = 256 * 1024 * 1024): Fuente {
  return {
    async lee(ruta: string) {
      const r = await fetch(`${base.replace(/\/$/, '')}/${ruta}`, { redirect: 'error' })
      if (r.status === 404) return null
      if (!r.ok) throw new Error(`registro: ${r.status} en ${ruta}`)
      const b = Buffer.from(await r.arrayBuffer())
      if (b.length > tope) throw new Error(`registro: ${ruta} pasa del tope`)
      return b
    },
  }
}
