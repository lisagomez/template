/**
 * L3 · fusión sin pérdidas. Toda ficha de los extractores y toda fórmula del uso actual termina en una entrada del
 * glosario o en un descarte con su motivo: entradas + descartes = fichas + uso actual. Un merge que tira una ficha en
 * silencio es EL fallo de este grafo, así que la cuenta se hace en las dos direcciones (nada sin destino, ningún
 * destino que apunte a una ficha que no existe). La siembra quita una entrada y exige que la cuenta caiga.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GLOSARIO, DESCARTES, type Entrada, type Descarte } from '../dist/index.js'
import { fichas, usoActual } from './_comun.ts'

/** Las claves de origen: `<area>:<id de ficha>`, `<area>:descarte:<campo>` y `uso:…`. */
export function origenes(): string[] {
  const deFichas = fichas().flatMap((a) => [...a.fichas.map((f) => `${a.area}:${f.id}`), ...(a.descartes ?? []).map((d) => `${a.area}:descarte:${d.campo}`)])
  return [...deFichas, ...usoActual().formulas.map((f) => f.id)]
}

export function revisaFusion(entradas: readonly Entrada[], descartes: readonly Descarte[], fuentes: readonly string[]): string[] {
  const errores: string[] = []
  const destinos = new Map<string, string>()
  for (const e of entradas) for (const f of e.fichas) destinos.set(f, `entrada ${e.id}`)
  for (const d of descartes) {
    if (!d.motivo.trim()) errores.push(`descarte sin motivo: ${d.ficha}`)
    if (destinos.has(d.ficha)) errores.push(`${d.ficha} está a la vez en ${destinos.get(d.ficha)} y en descartes`)
    destinos.set(d.ficha, 'descarte')
  }
  const uso = usoActual().formulas
  for (const u of uso) {
    if (u.entrada && !entradas.some((e) => e.id === u.entrada)) errores.push(`${u.id} apunta a la entrada «${u.entrada}», que no existe`)
    if (!u.entrada && !u.descarte?.trim()) errores.push(`${u.id} no tiene entrada ni motivo de descarte`)
    if (u.entrada) destinos.set(u.id, `entrada ${u.entrada}`)
    else if (u.descarte) destinos.set(u.id, 'descarte (uso-actual)')
  }
  const sinDestino = fuentes.filter((f) => !destinos.has(f))
  const sinFuente = [...destinos.keys()].filter((d) => !fuentes.includes(d))
  if (sinDestino.length) errores.push(`sin entrada ni descarte (${sinDestino.length}): ${sinDestino.slice(0, 12).join(', ')}`)
  if (sinFuente.length) errores.push(`apuntan a una ficha que no existe (${sinFuente.length}): ${sinFuente.slice(0, 12).join(', ')}`)
  return errores
}

test('L3: entradas + descartes = fichas + uso actual, en las dos direcciones', () => {
  const fuentes = origenes()
  const errores = revisaFusion(GLOSARIO, DESCARTES, fuentes)
  assert.deepEqual(errores, [], errores.join('\n'))
  console.log(`L3: ${fuentes.length} orígenes (${fichas().reduce((s, a) => s + a.fichas.length, 0)} fichas, ${fichas().reduce((s, a) => s + (a.descartes?.length ?? 0), 0)} descartes de extractor, ${usoActual().formulas.length} del uso actual) → ${GLOSARIO.length} entradas + ${DESCARTES.length} descartes`)
})

test('L3 (siembra): quitar una entrada deja su ficha sin destino y la cuenta cae', () => {
  const quitada = GLOSARIO.find((e) => e.fichas.length > 0)!
  const errores = revisaFusion(GLOSARIO.filter((e) => e !== quitada), DESCARTES, origenes())
  assert.ok(errores.some((x) => x.includes(quitada.fichas[0]!)), `quitar «${quitada.id}» no se notó: ${errores.join(' | ')}`)
})

test('L3 (siembra): un descarte sin motivo cae', () => {
  const d = DESCARTES[0]!
  const errores = revisaFusion(GLOSARIO, [{ ...d, motivo: ' ' }, ...DESCARTES.slice(1)], origenes())
  assert.ok(errores.some((x) => x.startsWith('descarte sin motivo')))
})
