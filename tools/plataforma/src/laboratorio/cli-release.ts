/** `node dist/laboratorio/cli-release.js construye <version> [--canal c]… | canal <c> <version> | verifica <c> [instalado]` */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fuenteDirectorio } from '../release/fuente.js'
import type { Canal } from '../release/manifiesto.js'
import { leeAncla } from '../release/sshsig.js'
import { verificaRelease } from '../release/verifica.js'
import { construyeRelease, DIR_REGISTRO, publicaCanal } from './construye-release.js'
import { ANCLA, aseguraLlaves, verificaConOpenssh } from './llaves.js'

const [sub, a, b, ...resto] = process.argv.slice(2)
aseguraLlaves()
if (sub === 'construye' && a) {
  const canales = [b, ...resto].filter((x, i, xs) => xs[i - 1] === '--canal' || (i === 0 && false)) as Canal[]
  const lista = process.argv.slice(2).flatMap((x, i, xs) => (xs[i - 1] === '--canal' ? [x as Canal] : []))
  const r = construyeRelease(a, { canales: lista.length ? lista : canales })
  const ruta = join(DIR_REGISTRO, 'releases', a, 'release.json')
  console.log(`release ${r.version}: ${Object.entries(r.productos).map(([n, p]) => `${n}@${p.version}`).join(' · ')} · semántica ${r.semantica.version} · migraciones ${r.migraciones.map((m) => m.id).join(', ') || '—'} · MetricFlow ×${r.runtime.metricflow.procesos}`)
  console.log(`firma de OpenSSH (ssh-keygen -Y verify): ${verificaConOpenssh(ruta, 't25-release') ? 'válida' : 'INVÁLIDA'}`)
} else if (sub === 'canal' && a && b) {
  publicaCanal(DIR_REGISTRO, a as Canal, b)
  console.log(`canal ${a} → ${b}`)
} else if (sub === 'verifica' && a) {
  const v = await verificaRelease(fuenteDirectorio(DIR_REGISTRO), { canal: a as Canal, ancla: leeAncla(readFileSync(ANCLA, 'utf8')), instalado: b ?? null })
  console.log(JSON.stringify(v.ok ? { ok: true, version: v.release.version, principal: v.principal, artefactos: [...v.artefactos.keys()] } : v, null, 1))
  process.exitCode = v.ok ? 0 : 1
} else {
  console.error('uso: construye <version> [--canal c] | canal <c> <version> | verifica <c> [instalado]')
  process.exitCode = 2
}
