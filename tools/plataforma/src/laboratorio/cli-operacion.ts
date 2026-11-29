/**
 * §9 en el laboratorio, con el servidor DETENIDO (el plano de control es un PGlite de un solo proceso): matriz de
 * compatibilidad, presupuesto por celda (umbrales por medir), costo por tenant, error budget → congelar anillo,
 * mover t-norte de pool-2 a pool-1, restaurar una celda y la baja de un tenant con exportación y constancia.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { basePglite, migra } from '../base/pglite.js'
import { costoPorTenant, errorBudget, huellaArbol, matrizCompat, mueveTenant, bytesDe, restauraYVerifica } from '../operacion/operacion.js'
import { DORADAS, evaluaDoradas, type DoradasTenant } from '../semantica/doradas.js'
import { abrePuerto } from '../semantica/capa.js'
import { enRanura, leeActual, rutas } from '../sync/ranuras.js'
import { arrancaRuntime, mide, rssArbolMb } from '../sync/slo.js'
import { DIR_REGISTRO, publicaCelda } from './construye-release.js'
import { dirDe, DIR_EVIDENCIA, DIR_LAB, TENANTS } from './tenants.js'

const out: string[] = []
const di = (s = '') => { out.push(s); console.log(s) }
const base = await basePglite({ dataDir: join(DIR_LAB, 'control', 'pg') })
await migra(base)

/** Las doradas de un tenant contra su capa actual, por MetricFlow: la verificación de toda operación de §9. */
async function doradasDe(t: string): Promise<{ iguales: number; total: number }> {
  const dir = dirDe(t); const r = enRanura(rutas(dir).ranura(leeActual(dir)!.version))
  const p = await abrePuerto(r.estudio, r.semantica, { datos: rutas(dir).datos, duckdb: r.warehouse }, 1)
  try { await p.listo; const f = await evaluaDoradas(p, JSON.parse(readFileSync(rutas(dir).doradas, 'utf8')) as DoradasTenant, {}); return { iguales: f.filter((x) => x.veredicto === 'igual').length, total: DORADAS.length } } finally { await p.cierra?.() }
}

di('## Matriz de compatibilidad (generada de los release.json del registro)\n'); di(matrizCompat(DIR_REGISTRO))

di('\n## Presupuesto por celda (umbrales: POR MEDIR en E1; lo de abajo es lo medido hoy)\n')
di('| Celda | Tenants | Memoria medida (MB, runtime + MetricFlow) | Disco (MB) | Umbral para abrir celda nueva (80 %) |\n|---|---|---|---|---|')
for (const celda of [...new Set(TENANTS.filter((x) => x.modo !== 'en_su_red').map((x) => x.celda))]) {
  const ts = (await base.consulta<{ id: string }>('select id from t25.tenants where celda_id = $1 and baja is null order by id', [celda])).map((x) => x.id)
  let mem = 0; let disco = 0
  for (const t of ts) {
    const dir = dirDe(t); const a = leeActual(dir); if (!a) continue
    const rt = await arrancaRuntime(dir, rutas(dir).ranura(a.version))
    try { await mide(rt, { rondas: 2, concurrencia: 2 }); mem += rssArbolMb(rt.pid).mb } finally { rt.detiene() }
    disco += bytesDe(dir) / 1e6
  }
  di(`| ${celda} | ${ts.join(', ')} | ${mem} | ${disco.toFixed(0)} | por medir (E1) |`)
}

di('\n## Costo por tenant\n'); di('| Tenant | LLM medido (USD) | Llamadas sin dato | Infraestructura (USD) | Margen | ¿Plan publicable? |\n|---|---|---|---|---|---|')
for (const c of await costoPorTenant(base)) di(`| ${c.tenant} | ${c.llmUsd.toFixed(6)} | ${c.llmSinDato} | sin dato (null) | null | no: sin costo medido, el plan no se publica |`)

di('\n## Error budget por celda (ventana 30 días; máximo del laboratorio: 1 revertido, POR MEDIR en E1)\n')
for (const celda of ['pool-1', 'pool-2', 'silo-occidente', 'red-sureste']) {
  const e = await errorBudget(base, celda, 1)
  di(`- ${celda}: ${e.revertidos} revertido(s) → ${e.agotado ? 'AGOTADO: se congela su anillo (estado firmado en el registro)' : 'dentro'}`)
  publicaCelda(DIR_REGISTRO, celda, e.agotado, e.agotado ? `error budget agotado: ${e.revertidos} release(s) revertido(s) por SLO en 30 días` : 'dentro del error budget')
}

di('\n## Simulacro · mover t-norte de pool-2 a pool-1\n')
const dirViejo = dirDe('t-norte'); const dirNuevo = join(DIR_LAB, 'celdas', 'pool-1', 'tenants', 't-norte')
const antesDoradas = await doradasDe('t-norte')
const t0 = performance.now()
const m = await mueveTenant(base, { tenant: 't-norte', desde: 'pool-2', hacia: 'pool-1', dirViejo, dirNuevo, quien: 'operacion@t25-lab' })
const ub = join(DIR_LAB, 'ubicaciones.json')
writeFileSync(ub, JSON.stringify({ ...(existsSync(ub) ? JSON.parse(readFileSync(ub, 'utf8')) : {}), 't-norte': dirNuevo }, null, 1))
const despuesDoradas = await doradasDe('t-norte')
const ventana = Math.round(performance.now() - t0)
rmSync(dirViejo, { recursive: true, force: true })
di(`- huella del árbol antes ${m.antes.slice(0, 16)} = después ${m.despues.slice(0, 16)} (${m.archivos} archivos) · doradas antes ${antesDoradas.iguales}/${antesDoradas.total} → después ${despuesDoradas.iguales}/${despuesDoradas.total} · ventana de corte ${ventana} ms (copia + verificación) · disco viejo borrado tras verificar`)

di('\n## Simulacro · restaurar la celda pool-1 (t-golfo, t-centro, t-norte)\n')
const respaldo = join(DIR_LAB, 'respaldos', `pool-1-${Date.now()}.tgz`)
mkdirSync(join(DIR_LAB, 'respaldos'), { recursive: true })
const celda1 = ['t-golfo', 't-centro', 't-norte']
const huellas = Object.fromEntries(celda1.map((t) => [t, huellaArbol(dirDe(t)).sha256]))
const tR = performance.now()
execFileSync('tar', ['--exclude=sombra', '--exclude=hogar', '-czf', respaldo, ...celda1.map((t) => dirDe(t))])
const msRespaldo = Math.round(performance.now() - tR)
const despuesDelRespaldo = new Date()
for (const t of celda1) rmSync(dirDe(t), { recursive: true, force: true }) // la falla: se pierde el disco de la celda
const tF = performance.now()
// La MISMA función que prueba el sabotaje de la L13: restaurar y comparar con la huella registrada al respaldar.
const rv = restauraYVerifica(respaldo, '/', Object.fromEntries(celda1.map((t) => [dirDe(t).slice(1), huellas[t]!])))
const restaurado = celda1.map((t) => !rv.distintas.includes(dirDe(t).slice(1)))
const dor = await Promise.all(celda1.map((t) => doradasDe(t)))
const rto = Math.round(performance.now() - tF)
di(`- respaldo ${(bytesDe(join(DIR_LAB, 'respaldos')) / 1e6).toFixed(0)} MB en ${msRespaldo} ms · disco de la celda borrado · restaurado en ${rto} ms (incluye verificar doradas)`)
di(`- huellas iguales tras restaurar: ${restaurado.map((x, i) => `${celda1[i]} ${x ? '✓' : '✗'}`).join(' · ')} · doradas: ${dor.map((d, i) => `${celda1[i]} ${d.iguales}/${d.total}`).join(' · ')}`)
di(`- RPO del laboratorio: lo escrito entre ${despuesDelRespaldo.toISOString()} y la falla (aquí, 0 escrituras); RTO del laboratorio: ${rto} ms. Valen SOLO para este laboratorio: los de producción siguen «desconocidos» hasta GATE 3.`)

await base.cierra()
mkdirSync(DIR_EVIDENCIA, { recursive: true })
writeFileSync(join(DIR_EVIDENCIA, 'operacion-9.md'), `${out.join('\n')}\n`)
cpSync(join(DIR_EVIDENCIA, 'operacion-9.md'), join(DIR_LAB, 'operacion-9.md'))
