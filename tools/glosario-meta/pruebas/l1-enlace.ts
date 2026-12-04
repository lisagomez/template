/**
 * L1 · el enlace entero, no una muestra. La referencia es la foto del índice (`fuentes/indice.json`: los productos de
 * developers.facebook.com/docs y las secciones de cada llms.txt). Toda sección tiene fila en `fuentes/mapa.json`:
 * cubierta (con las páginas que se leyeron y el área) o descartada con su motivo. Una sección cubierta lo está de
 * verdad: alguna entrada del glosario, o alguna página de las fichas, cita una URL bajo su ruta.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GLOSARIO } from '../dist/index.js'
import { json } from './_comun.ts'

export interface Indice { readonly docs: readonly { readonly nombre: string; readonly destino: string }[]; readonly llms: Record<string, { readonly secciones: readonly string[] }> }
export interface Fila { readonly clave: string; readonly estado: 'cubierta' | 'descartada'; readonly motivo?: string; readonly areas?: readonly string[]; readonly rutas?: readonly string[] }
export interface Mapa { readonly filas: readonly Fila[]; readonly paginasLeidas: readonly string[] }

/** Las claves que el índice obliga a cubrir: `docs:<destino>` y `llms:<índice>#<sección>` (o `#*` si no tiene secciones). */
export function clavesDelIndice(i: Indice): string[] {
  return [...i.docs.map((d) => `docs:${d.destino}`), ...Object.entries(i.llms).flatMap(([u, x]) => (x.secciones.length ? x.secciones.map((s) => `llms:${u}#${s}`) : [`llms:${u}#*`]))]
}

export function revisaMapa(i: Indice, m: Mapa, urlsCitadas: readonly string[]): string[] {
  const errores: string[] = []
  const porClave = new Map(m.filas.map((f) => [f.clave, f]))
  for (const k of clavesDelIndice(i)) {
    const f = porClave.get(k)
    if (!f) { errores.push(`sin fila: ${k}`); continue }
    if (f.estado === 'descartada' && !f.motivo?.trim()) errores.push(`descartada sin motivo: ${k}`)
    if (f.estado === 'cubierta') {
      if (!f.areas?.length || !f.rutas?.length) errores.push(`cubierta sin área o sin rutas: ${k}`)
      else if (!f.rutas.some((r) => urlsCitadas.some((u) => u.includes(r)))) errores.push(`cubierta pero ninguna cita ni página leída cae bajo ${f.rutas.join(', ')}: ${k}`)
    }
  }
  const sobran = m.filas.filter((f) => !clavesDelIndice(i).includes(f.clave)).map((f) => f.clave)
  if (sobran.length) errores.push(`filas que no están en el índice: ${sobran.join(', ')}`)
  return errores
}

const citadas = (m: Mapa) => [...GLOSARIO.flatMap((e) => [e.definicion.url, e.formula?.cita?.url, e.agregacionCita?.url, e.vigencia.cita?.url].filter((u): u is string => !!u)), ...m.paginasLeidas]

test('L1: toda sección del índice de /docs y de los llms.txt, cubierta o descartada con motivo', () => {
  const i = json<Indice>('fuentes/indice.json')
  const m = json<Mapa>('fuentes/mapa.json')
  const errores = revisaMapa(i, m, citadas(m))
  assert.deepEqual(errores, [], errores.join('\n'))
  const cubiertas = m.filas.filter((f) => f.estado === 'cubierta').length
  console.log(`L1: ${clavesDelIndice(i).length} secciones del índice · ${cubiertas} cubiertas · ${m.filas.length - cubiertas} descartadas con motivo`)
})

test('L1 (siembra): una sección sin fila y una cubierta sin citas caen', () => {
  const i = json<Indice>('fuentes/indice.json')
  const m = json<Mapa>('fuentes/mapa.json')
  const quitada = m.filas.find((f) => f.estado === 'cubierta')!
  assert.ok(revisaMapa(i, { ...m, filas: m.filas.filter((f) => f !== quitada) }, citadas(m)).some((x) => x === `sin fila: ${quitada.clave}`))
  const hueca = { ...quitada, rutas: ['/documentation/no-existe-esta-ruta'] }
  assert.ok(revisaMapa(i, { ...m, filas: m.filas.map((f) => (f === quitada ? hueca : f)) }, citadas(m)).some((x) => x.startsWith('cubierta pero ninguna cita')))
})
