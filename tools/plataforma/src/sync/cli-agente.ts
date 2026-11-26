#!/usr/bin/env node
/**
 * El agente de sync TAL COMO SE INSTALA en el tenant: autocontenido (su `dist` y `zod` pineado), sin el repo, sin el
 * laboratorio. Un ciclo por invocación (lo dispara un temporizador del cliente o una persona).
 *   node agente/dist/sync/cli-agente.js --tenant <dir> --registro <url|dir> [--reportes <url|dir>] [--informe]
 */
import { ciclo } from './agente.js'
import { fuenteDirectorio, fuenteHttp } from '../release/fuente.js'
import { informeMd } from './informe-md.js'
import { reporteroDirectorio, reporteroHttp } from './reportero.js'

const op = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined }
const dir = op('tenant')
const registro = op('registro')
if (!dir || !registro) { console.error('uso: --tenant <dir> --registro <url|dir> [--reportes <url|dir>] [--informe]'); process.exit(2) }
const esUrl = (x: string) => /^https?:\/\//.test(x)
const reportes = op('reportes')
const t0 = performance.now()
const r = await ciclo(dir, {
  fuente: esUrl(registro) ? fuenteHttp(registro) : fuenteDirectorio(registro),
  ...(reportes ? { reportero: esUrl(reportes) ? reporteroHttp(reportes) : reporteroDirectorio(reportes) } : {}),
})
console.log(`ciclo ${r.estado.toUpperCase()} · release ${r.version ?? '—'} · instalada ${r.instalada ?? '—'} · ${Math.round(performance.now() - t0)} ms`)
if (r.motivo) console.log(`motivo: ${r.motivo}`)
if (r.slo) console.log(`SLO tras aplicar: ${r.slo.solicitudes} solicitudes · error ${(100 * r.slo.tasaError).toFixed(1)} % · p95 ${r.slo.p95Ms} ms · memoria ${r.slo.memoriaMb} MB en ${r.slo.procesos} procesos (presupuesto ${r.slo.presupuestoMb} MB) → ${r.slo.quemado ? `QUEMADO: ${r.slo.motivos.join('; ')}` : 'dentro del SLO'}`)
if (r.informe && process.argv.includes('--informe')) console.log(`\n${informeMd(r.informe)}`)
