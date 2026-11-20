/**
 * Lo que ve y responde una persona cuando el guion la espera (tarea en input-required con el artefacto `pendientes`).
 * Sin ediciones: enseña cada frase pendiente con el motivo del crítico y el texto de sus hechos, y deja una plantilla.
 * Con un archivo de ediciones: las manda por A2A en la misma tarea. Solo una credencial de PERSONA puede: un agente no
 * escribe lo que el documental afirma. Lo editado vuelve a pasar por el código, el estilo y el crítico.
 * Uso: node scripts/documental/edita-guion.ts <base> <archivo-credencial> <tarea> [ediciones.json]
 *   ediciones.json: [{"donde": "f025", "texto": "…", "hechos"?: ["h012"]}]   (texto vacío = quitar la frase)
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { A2A_PROTOCOL_VERSION, A2A_VERSION_HEADER } from '@a2a-js/sdk'
import type { Expediente, Pendiente } from '../../tools/documental/dist/index.js'
import { carpetaDeTrabajo } from '../../tools/documental/dist/node/index.js'

const [base = 'http://localhost:3000', archivo = '', tarea = '', rutaEdiciones] = process.argv.slice(2)
if (!archivo || !tarea) throw new Error('uso: edita-guion.ts <base> <archivo-credencial> <tarea> [ediciones.json]')
const secreto = (await readFile(archivo, 'utf8')).trim()
const rpc = async (method: string, params: unknown) => (await (await fetch(`${base}/api/documental/a2a`, {
  method: 'POST', headers: { 'content-type': 'application/json', [A2A_VERSION_HEADER]: A2A_PROTOCOL_VERSION, authorization: `Bearer ${secreto}` },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
})).json()) as { result?: Tarea & { task?: Tarea }; error?: { message: string } }
type Tarea = { contextId: string; status: { state: string; message?: { parts?: Array<{ text?: string }> } }; artifacts?: Array<{ name: string; parts?: Array<{ data?: { vuelta: number; pendientes: Pendiente[] } }> }> }

const r = await rpc('GetTask', { id: tarea })
const t = r.result?.task ?? r.result
if (!t) throw new Error(`GetTask: ${r.error?.message ?? 'sin respuesta'}`)
const datos = t.artifacts?.find((a) => a.name === 'pendientes')?.parts?.[0]?.data
if (!datos) { console.log(`la tarea no espera ediciones: ${t.status.state} · ${t.status.message?.parts?.[0]?.text ?? ''}`); process.exit(0) }

if (!rutaEdiciones) {
  const x = JSON.parse(await readFile(join(carpetaDeTrabajo(), 'a2a', 'producciones', tarea, 'expediente.json'), 'utf8').catch(() => '{"expediente":{"hechos":[]}}')) as { expediente: Expediente }
  const hecho = new Map(x.expediente.hechos.map((h) => [h.id, h.texto]))
  console.log(`el guion espera a una persona (vuelta ${datos.vuelta}): ${datos.pendientes.length} frase(s)\n`)
  for (const p of datos.pendientes) {
    console.log(`${p.donde}: «${p.texto}»\n  el crítico: ${p.detalle}`)
    for (const id of p.hechos) console.log(`  ${id}: ${hecho.get(id) ?? '(no está en el expediente local)'}`)
    console.log('')
  }
  const plantilla = join(carpetaDeTrabajo(), 'a2a', 'producciones', tarea, `plantilla-ediciones-${datos.vuelta}.json`)
  await writeFile(plantilla, JSON.stringify(datos.pendientes.map((p) => ({ donde: p.donde, texto: p.texto, hechos: p.hechos })), null, 2))
  console.log(`plantilla para editar: ${plantilla}\nreescribe cada "texto" con lo que dicen sus hechos (o déjalo vacío para quitar la frase) y vuelve a correr con ese archivo`)
} else {
  const ediciones = JSON.parse(await readFile(rutaEdiciones, 'utf8')) as unknown[]
  const e = await rpc('SendMessage', { message: { messageId: crypto.randomUUID(), contextId: t.contextId, taskId: tarea, role: 'ROLE_USER', parts: [{ data: { ediciones } }] } })
  const s = e.result?.task ?? e.result
  console.log(e.error ? `error: ${e.error.message}` : `${s?.status.state} · ${s?.status.message?.parts?.[0]?.text ?? ''}`)
}
