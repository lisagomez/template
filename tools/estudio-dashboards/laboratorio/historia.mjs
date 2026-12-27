#!/usr/bin/env node
/**
 * La historia de golfo_norte (spec 022, TAR-6): cada vuelta de una corrida de `evaluacion/mide.mjs --vueltas` entra
 * al libro de la capa del cliente en el laboratorio, en el orden del set. Sin modelo y sin gasto: lee la corrida.
 *
 *   - Solo la partición `desarrollo`: la `retenida` está a ciegas y su plan no se guarda en ningún lado.
 *   - `aplicada` es si la respuesta salió bien contra el set: en el laboratorio, la persona aplica lo que está bien.
 *   - La historia es de solo agregar: si ya tiene filas, no escribe nada.
 *
 * Uso: node tools/estudio-dashboards/laboratorio/historia.mjs [--corrida <medicion.json>] [--raiz <dir de capas>]
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { libroEnArchivos } from '../dist/evolucion/index.js'

const AQUI = import.meta.dirname
const arg = (n, d) => process.argv.find((_, i) => process.argv[i - 1] === n) ?? d
export const CAPAS_LABORATORIO = join(AQUI, 'capa')
export const REGION_LABORATORIO = 'local'
const CORRIDA = arg('--corrida', join(AQUI, '..', '..', '..', 'docs', 'goals', 'estudio-dashboards-medicion', 'medicion-voz-desarrollo-historia-v3.json'))
const RAIZ = arg('--raiz', CAPAS_LABORATORIO)

const corrida = JSON.parse(readFileSync(CORRIDA, 'utf8'))
const set = JSON.parse(readFileSync(join(AQUI, '..', 'evaluacion', 'set-referencia-v3.json'), 'utf8'))
const porId = new Map(set.preguntas.map((q) => [q.id, q]))
const libro = libroEnArchivos({ raiz: RAIZ, region: REGION_LABORATORIO, cliente: 'golfo_norte' })

if ((await libro.historia()).length) {
  console.error('✗ la historia de golfo_norte ya tiene filas: es de solo agregar, no se reescribe')
  process.exit(1)
}
let n = 0
for (const r of corrida.resultados) {
  const q = porId.get(r.id)
  if (r.particion !== 'desarrollo' || !q || !r.plan) continue
  await libro.agregaVuelta({
    instruccion: q.instruccion,
    contexto: { pregunta: q.id, tablero: q.tablero, seleccion: q.seleccion ?? null },
    salida: r.plan,
    prompt: `nucleo:${corrida.nucleo}`,
    fecha: corrida.fecha,
    aplicada: r.correcta,
  })
  n++
}
const v = await libro.verifica()
console.log(`▸ ${n} vueltas en la historia de golfo_norte (${corrida.modelo}, ${corrida.fecha}); cadena: ${v.ok ? `verifica, cabeza ${v.cabezas.historia?.n}` : `ROTA en ${v.n}: ${v.motivo}`}`)
