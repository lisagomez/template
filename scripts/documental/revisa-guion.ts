/**
 * Revisa un guion sin red y sin costo, con lo determinista del estudio: hechos y cifras, estructura y largo, lapsos de
 * tiempo, y las reglas de estilo del grafo de conocimiento. Lo que marca, el crítico (que se paga) no tiene que encontrarlo.
 * Uso: node scripts/documental/revisa-guion.ts <guion.json> <expediente.json> [--minutos 10] [--dominio <archivo>]
 *      node scripts/documental/revisa-guion.ts --tarea <id>     (los de una producción en ~/.documental)
 * Sale con 1 si algo bloquea.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { revisaEstilo, type Expediente, type Guion, type Hallazgo } from '../../tools/documental/dist/index.js'
import { carpetaDeTrabajo, revisaGuionEnCodigo } from '../../tools/documental/dist/node/index.js'
import { cargaRevisor, DOMINIO_DEL_ESTILO, VERSION_DEL_ESTILO } from './estilo.ts'

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined }
const tarea = arg('tarea')
const [rutaGuion, rutaExpediente] = tarea
  ? [join(carpetaDeTrabajo(), 'a2a', 'producciones', tarea, 'guion.json'), join(carpetaDeTrabajo(), 'a2a', 'producciones', tarea, 'expediente.json')]
  : process.argv.slice(2).filter((a, i, v) => !a.startsWith('--') && !v[i - 1]?.startsWith('--'))
if (!rutaGuion || !rutaExpediente) throw new Error('uso: revisa-guion.ts <guion.json> <expediente.json> | --tarea <id>')

const crudoG = JSON.parse(await readFile(rutaGuion, 'utf8')) as Guion | { guion: Guion }
const crudoX = JSON.parse(await readFile(rutaExpediente, 'utf8')) as Expediente | { expediente: Expediente }
const g = 'guion' in crudoG ? crudoG.guion : crudoG
const x = 'expediente' in crudoX ? crudoX.expediente : crudoX
const dominio = arg('dominio')

const grupos: Array<[string, Hallazgo[]]> = [
  ['hechos, cifras, estructura y lapsos', revisaGuionEnCodigo(g, x, Number(arg('minutos') ?? 10))],
  [`estilo (motor del grafo, ${dominio ?? `${DOMINIO_DEL_ESTILO} del conocimiento ${VERSION_DEL_ESTILO}`})`, revisaEstilo(g, x, cargaRevisor(dominio))],
]
const texto = new Map(g.frases.map((f) => [f.id, f.texto]))
let total = 0
for (const [nombre, hs] of grupos) {
  console.log(`\n${nombre}: ${hs.length}`)
  for (const h of hs) console.log(`  ${h.donde.padEnd(8)} ${h.regla} · ${h.detalle.slice(0, 160)}${texto.has(h.donde) ? `\n           «${texto.get(h.donde)!.slice(0, 140)}»` : ''}`)
  total += hs.filter((h) => h.bloquea).length
}
console.log(`\n${g.frases.length} frases · ${total} bloqueantes deterministas (sin pagarle al crítico)`)
process.exitCode = total ? 1 : 0
