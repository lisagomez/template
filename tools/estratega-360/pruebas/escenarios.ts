/**
 * Enmienda de escenarios de la spec 017 (TAR-23 a TAR-29). Primero la tabla del 2026-11-23 como golden: con la
 * propuesta de la estrategia de hoy (la búsqueda en el base), cuántas partes quedan dentro de la banda en cada
 * escenario. Se fijó ANTES de tocar el motor: los choques no pueden mover un escenario que no los trae.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lecturaPartes, simula, type Ajustes, type Caso } from '../dist/index.js'
import { busca } from '../dist/estrategia/index.js'
import { caso, rangosDelLaboratorio } from './_casos.ts'

const rangos = rangosDelLaboratorio()

/** Partes dentro de la banda con unos ajustes, en un escenario. */
export function enBanda(c: Caso, ajustes: Ajustes | undefined, escenario: string): number {
  const L = lecturaPartes(simula(c, { escenario, ajustes }))
  const { min, max } = c.politica.banda
  return L.partes.filter((p) => p.equilibrio >= min && p.equilibrio <= max).length
}

const TABLA_2026_11_23: Record<string, Record<string, number>> = {
  ceiba: { base: 10, conservador: 9, agresivo: 9 },
  'taller-cocinas': { base: 5, conservador: 3, agresivo: 3 },
  'red-dental': { base: 3, conservador: 6, agresivo: 2 },
}

test('TAR-23: la tabla del 2026-11-23 (partes en banda por escenario con la propuesta de hoy) se reproduce', () => {
  for (const [id, esperado] of Object.entries(TABLA_2026_11_23)) {
    const c = caso(id)
    const aj = busca(c, rangos).final.ajustes
    for (const [esc, n] of Object.entries(esperado)) assert.equal(enBanda(c, aj, esc), n, `${id} · ${esc}`)
  }
})
