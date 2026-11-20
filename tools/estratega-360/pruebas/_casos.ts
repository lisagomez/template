/** Carga los casos del laboratorio (datos, no código) y corre sus corridas estándar. */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { simula, validaCaso, validaCatalogoRangos, type Caso, type CatalogoRangos, type Simulacion } from '../dist/index.js'

const AQUI = dirname(fileURLToPath(import.meta.url))
export const DIR_CASOS = join(AQUI, '..', 'laboratorio', 'casos')

export function caso(id: string): Caso {
  const r = validaCaso(JSON.parse(readFileSync(join(DIR_CASOS, `${id}.json`), 'utf8')))
  if (!r.ok) throw new Error(`${id}: ${r.problemas.join('; ')}`)
  return r.caso
}

/** El catálogo de rangos de las palancas que firma el laboratorio, como lo cargan la página y las semillas. */
export function rangosDelLaboratorio(): CatalogoRangos {
  const r = validaCatalogoRangos(JSON.parse(readFileSync(join(AQUI, '..', 'laboratorio', 'rangos.json'), 'utf8')))
  if (!r.ok) throw new Error(`laboratorio/rangos.json: ${r.problemas.join('; ')}`)
  return r.catalogo
}

export const casos = (): string[] => readdirSync(DIR_CASOS).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')).sort()

export function corridas(c: Caso): { nombre: string; sim: Simulacion }[] {
  const aj = c.propuestaReferencia?.ajustes
  return Object.keys(c.escenarios).flatMap((esc) => [
    { nombre: `inicial/${esc}`, sim: simula(c, { escenario: esc }) },
    ...(aj ? [{ nombre: `propuesta/${esc}`, sim: simula(c, { escenario: esc, ajustes: aj }) }] : []),
  ]).concat(c.entidades.some((e) => e.iva === 'exento') ? [{ nombre: 'iva-en-flujo/base', sim: simula(c, { ajustes: { politica: { ivaEnFlujo: 1 } } }) }] : [])
}
