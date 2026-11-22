/** A dónde va el reporte del sync: un directorio (laboratorio) o POST por la única salida del tenant. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Reporte, Reportero } from './agente.js'

export const reporteroDirectorio = (dir: string): Reportero => ({
  async reporta(r: Reporte) {
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, `${Date.now()}-${r.tenant}.json`), JSON.stringify(r))
  },
})

export const reporteroHttp = (url: string): Reportero => ({
  async reporta(r: Reporte) {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(r), redirect: 'error' })
    if (!res.ok) throw new Error(`reporte rechazado: ${res.status}`)
  },
})
