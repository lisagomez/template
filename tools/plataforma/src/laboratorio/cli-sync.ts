/**
 * `node dist/laboratorio/cli-sync.js <sub>` — el laboratorio del recorrido de un tenant:
 *   alta <tenant|todos> · ciclo <tenant> [--registro dir] [--version v] · aprueba <tenant> <version> · informe <tenant> <version> · estado <tenant>
 */
import { existsSync, readFileSync } from 'node:fs'
import { fuenteDirectorio, fuenteHttp } from '../release/fuente.js'
import { reporteroDirectorio, reporteroHttp } from '../sync/reportero.js'
import { ciclo } from '../sync/agente.js'
import { informeMd } from '../sync/informe-md.js'
import type { Informe } from '../sync/preflight.js'
import { leeActual, rutas } from '../sync/ranuras.js'
import { altaTenantLab, altaTodos, aprueba, dirTenant } from './alta.js'
import { DIR_REGISTRO } from './construye-release.js'
import { DIR_LAB, TENANTS } from './tenants.js'
import { join } from 'node:path'

const argv = process.argv.slice(2)
const op = (n: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined }
const [sub, t, v] = argv

if (sub === 'alta') {
  const cfgs = t === 'todos' ? altaTodos() : [altaTenantLab(TENANTS.find((x) => x.id === t)!)]
  for (const c of cfgs) {
    const d = JSON.parse(readFileSync(rutas(dirTenant(c.tenant)).doradas, 'utf8')) as { esperadas: Record<string, number> }
    console.log(`alta ${c.tenant.padEnd(12)} ${c.modo.padEnd(9)} celda ${c.celda.padEnd(15)} canal ${c.canal.padEnd(8)} ancla ${c.anclaSha256.slice(0, 12)} · doradas: ${Object.entries(d.esperadas).map(([k, x]) => `${k}=${x.toFixed(2)}`).join(' ')}`)
  }
} else if (sub === 'ciclo' && t) {
  const t0 = performance.now()
  const fuente = op('registro-http') ? fuenteHttp(op('registro-http')!) : fuenteDirectorio(op('registro') ?? DIR_REGISTRO)
  const reportero = op('reportes-http') ? reporteroHttp(op('reportes-http')!) : reporteroDirectorio(op('reportes') ?? join(DIR_LAB, 'reportes', t))
  const r = await ciclo(op('dir') ?? dirTenant(t), { fuente, reportero, ...(op('version') ? { version: op('version') } : {}) })
  console.log(`ciclo ${t}: ${r.estado.toUpperCase()} · release ${r.version ?? '—'} · instalada ${r.instalada ?? '—'} · ${Math.round(performance.now() - t0)} ms`)
  if (r.motivo) console.log(`motivo: ${r.motivo}`)
  if (r.slo) console.log(`SLO tras aplicar: ${r.slo.solicitudes} solicitudes · error ${(100 * r.slo.tasaError).toFixed(1)} % · p95 ${r.slo.p95Ms} ms · memoria ${r.slo.memoriaMb} MB en ${r.slo.procesos} procesos (presupuesto ${r.slo.presupuestoMb} MB) → ${r.slo.quemado ? `QUEMADO: ${r.slo.motivos.join('; ')}` : 'dentro del SLO'}`)
  if (r.informe && argv.includes('--informe')) console.log(`\n${informeMd(r.informe)}`)
} else if (sub === 'aprueba' && t && v) {
  const jwt = aprueba(dirTenant(t), v, op('quien') ?? 'admin', (op('roles') ?? 'admin_org').split(','))
  console.log(`aprobación de ${t} para ${v}: JWT de ${jwt.length} caracteres (no se imprime)`)
} else if (sub === 'informe' && t && v) {
  const ruta = rutas(dirTenant(t)).informe(v)
  if (!existsSync(ruta)) { console.error('sin informe'); process.exit(1) }
  console.log(informeMd(JSON.parse(readFileSync(ruta, 'utf8')) as Informe))
} else if (sub === 'estado' && t) {
  console.log(JSON.stringify({ actual: leeActual(dirTenant(t)) }, null, 1))
  const e = rutas(dirTenant(t)).estado
  if (existsSync(e)) console.log(readFileSync(e, 'utf8').trim().split('\n').slice(-8).join('\n'))
} else {
  console.error('uso: alta <tenant|todos> | ciclo <tenant> [--version v] [--informe] | aprueba <tenant> <version> | informe <tenant> <version> | estado <tenant>')
  process.exitCode = 2
}
