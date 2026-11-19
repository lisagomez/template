/**
 * Evidencia de una producción del estudio documental, para pegar en la conversación (el evaluador no abre archivos).
 * Uso: node scripts/documental/evidencia.ts <id-de-tarea> [expediente|critica|qa|paquete|veredicto|coste|todo]
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { carpetaDeTrabajo, creaAlmacen, leeJsonSiExiste } from '../../tools/documental/dist/node/index.js'
import { verificaEscaleta, verificaExpediente, verificaGuion, type Escaleta, type Expediente, type Gasto, type Guion } from '../../tools/documental/dist/index.js'

const [id = '', parte = 'todo'] = process.argv.slice(2)
const almacen = creaAlmacen(join(carpetaDeTrabajo(), 'a2a'))
const c = almacen.carpetaDe(id)
const lee = <T>(n: string) => leeJsonSiExiste<T>(join(c, `${n}.json`))
const quiere = (p: string) => parte === 'todo' || parte === p

const fx = await lee<{ expediente: Expediente; descartados: unknown[] }>('expediente')
const gc = await lee<{ guion: Guion; rondas: Array<{ ronda: number; codigo: Array<{ regla: string; donde: string; detalle: string }>; critico: Array<{ donde: string; detalle: string; bloquea: boolean }>; aprobado: boolean }> }>('guion')

if (quiere('expediente') && fx && !gc) {
  const x = fx.expediente
  console.log(`## Expediente: ${x.fuentes.length} fuentes, ${x.hechos.length} hechos verificados, ${fx.descartados.length} descartados · verificador: ${verificaExpediente(x).length} hallazgos`)
  for (const f of x.fuentes) console.log(`- ${f.id} · ${f.dominio} · ${f.licencia}`)
  console.log('\n| hecho | fuente · fragmento literal |\n|---|---|')
  for (const h of x.hechos.filter((y) => /200[34]|crisis|pérdida|quiebra|Knudstorp/i.test(y.texto)).slice(0, 10)) { const r = h.respaldos[0]!; console.log(`| ${h.id}: ${h.texto} | ${x.fuentes.find((z) => z.id === r.fuente)?.dominio} · «${r.fragmento.slice(0, 120)}» |`) }
}
if (quiere('expediente') && fx && gc) {
  const x = fx.expediente, g = gc.guion
  console.log(`## Expediente: ${x.fuentes.length} fuentes, ${x.hechos.length} hechos verificados, ${fx.descartados.length} descartados por el verificador`)
  for (const f of x.fuentes) console.log(`- ${f.id} · ${f.dominio} · ${f.licencia} · ${f.url}`)
  console.log(`Verificador sobre el expediente final: ${verificaExpediente(x).length} hallazgos · sobre el guion: ${verificaGuion(g, x).length} hallazgos`)
  console.log('\n| frase | hechos | fuente · fragmento (literal) |\n|---|---|---|')
  for (const f of g.frases.slice(0, 14)) {
    const h = x.hechos.find((y) => y.id === f.hechos[0])
    const r = h?.respaldos[0]
    console.log(`| ${f.texto.replace(/\|/g, '/')} | ${f.hechos.join(', ')} | ${r ? `${x.fuentes.find((z) => z.id === r.fuente)?.dominio} · «${r.fragmento.slice(0, 110)}»` : '—'} |`)
  }
  console.log(`… (${g.frases.length} frases en total)`)
}
if (quiere('critica') && gc) {
  console.log('\n## Rondas del crítico fresco')
  for (const r of gc.rondas) {
    console.log(`- ronda ${r.ronda}: ${r.codigo.length} hallazgos de código, ${r.critico.filter((h) => h.bloquea).length} del crítico que bloquean${r.aprobado ? ' → APROBADO' : ''}`)
    for (const h of [...r.codigo.slice(0, 4).map((z) => `código ${z.regla} (${z.donde}): ${z.detalle}`), ...r.critico.filter((z) => z.bloquea).slice(0, 4).map((z) => `crítico (${z.donde}): ${z.detalle}`)]) console.log(`    · ${h.slice(0, 220)}`)
  }
}
if (quiere('qa')) {
  const qa = await lee<Record<string, unknown>>('qa')
  console.log('\n## QA del máster'); console.log(JSON.stringify({ sonda: qa?.sonda, sonoridad: qa?.sonoridad, destellos: qa?.destellos, sincronia: qa?.sincronia }, null, 1))
  console.log('\n## Rúbrica del género (medida sobre el máster)'); console.log(JSON.stringify(qa?.rubrica, null, 1))
  const vis = await lee<{ escaleta: Escaleta; imagenes: Array<{ id: string; asset: unknown; intentos: number }> }>('visuales')
  if (vis && fx && gc) console.log(`Escaleta saneada: ${vis.escaleta.planos.length} planos · verificador ${verificaEscaleta(vis.escaleta, gc.guion, fx.expediente).length} hallazgos · imágenes ${vis.imagenes.filter((i) => i.asset).length}/${vis.imagenes.length} aprobadas`)
}
if (quiere('paquete')) {
  const p = join(c, 'paquete')
  console.log('\n## Paquete'); console.log(`TÍTULO: ${(await readFile(join(p, 'titulo.txt'), 'utf8').catch(() => '')).trim()}`)
  console.log(`DESCRIPCIÓN:\n${await readFile(join(p, 'descripcion.txt'), 'utf8').catch(() => '')}`)
  console.log(`MANIFIESTO: ${await readFile(join(p, 'manifiesto.json'), 'utf8').catch(() => '')}`)
}
if (quiere('veredicto')) {
  const v = await lee<{ veredicto: string; bloqueantes: number; modelo: string; reglas: Array<{ id: string; ok: boolean; detalle: string }>; hallazgosModelo: Array<{ regla: string; detalle: string; bloquea: boolean }> }>('veredicto')
  console.log(`\n## Supervisor (${v?.modelo}): ${v?.veredicto} · ${v?.bloqueantes} bloqueantes`)
  for (const r of v?.reglas ?? []) console.log(`- ${r.ok ? 'OK ' : 'MAL'} ${r.id} — ${r.detalle}`)
  for (const h of v?.hallazgosModelo ?? []) console.log(`- modelo ${h.bloquea ? '[BLOQUEA]' : '[nota]'} ${h.regla}: ${h.detalle.slice(0, 200)}`)
}
if (quiere('coste')) {
  const g = (await lee<Gasto[]>('gasto')) ?? []
  const pagado = g.reduce((n, x) => n + (x.costoUsd ?? 0), 0)
  const deCache = g.reduce((n, x) => n + (x.deCacheUsd ?? 0), 0)
  const sin = g.filter((x) => x.costoUsd === null).length
  const porClase = new Map<string, number>()
  for (const x of g) porClase.set(x.clase, (porClase.get(x.clase) ?? 0) + (x.costoUsd ?? 0) + (x.deCacheUsd ?? 0))
  console.log(`\n## Coste: ${g.length} llamadas · pagado en esta tarea ${pagado.toFixed(4)} USD · servido de caché (pagado antes) ${deCache.toFixed(4)} USD · coste del video ${(pagado + deCache).toFixed(4)} USD · filas sin coste: ${sin}`)
  for (const [k, v] of porClase) console.log(`- ${k}: ${v.toFixed(4)} USD`)
}
