/**
 * Un laboratorio con `T25_LAB` propio no toca el del repo ni el de `~/.t25-lab`: sus recorridos dejan la evidencia en
 * `<lab>/evidencia`, y ningún recorrido ni sabotaje fija la ruta de otro laboratorio. El F2 atacaba la base de t-centro
 * en `~/.t25-lab` desde cualquier laboratorio, y el F3 pisaba la evidencia versionada (2026-11-28, laboratorio t25).
 */
import './_entorno.ts'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const sinLab: NodeJS.ProcessEnv = { ...process.env }
delete sinLab['T25_LAB']
// Por el mismo camino que los recorridos: el `tenants.js` del dist, en un proceso con su propio entorno.
const evidenciaCon = (env: NodeJS.ProcessEnv) => execFileSync(process.execPath, ['--input-type=module', '-e',
  `const m = await import(${JSON.stringify(join(RAIZ, 'dist', 'laboratorio', 'tenants.js'))}); process.stdout.write(m.DIR_EVIDENCIA)`], { env, encoding: 'utf8' })

test('con T25_LAB propio, la evidencia va a <lab>/evidencia; sin él, a la versionada del repo', () => {
  assert.equal(evidenciaCon({ ...sinLab, T25_LAB: join('/', 'un-lab') }), join('/', 'un-lab', 'evidencia'))
  assert.equal(evidenciaCon(sinLab), join(RAIZ, 'evidencia'))
})

test('ningún recorrido ni sabotaje fija la ruta de un laboratorio ni escribe en la evidencia del repo por su cuenta', () => {
  const lab = join(RAIZ, 'src', 'laboratorio')
  // `tenants.ts` es el único que declara los valores por defecto (DIR_LAB y DIR_EVIDENCIA).
  const archivos = [...readdirSync(lab).filter((f) => f.endsWith('.ts') && f !== 'tenants.ts').map((f) => join(lab, f)), join(RAIZ, 'evidencia', 'sabotajes.ts')]
  const prohibido = [/\.t25-lab\b/, /\/home\//, /'plataforma',\s*'evidencia'/]
  const hallazgos = archivos.flatMap((a) => readFileSync(a, 'utf8').split('\n').flatMap((l, i) => (prohibido.some((p) => p.test(l)) ? [`${a.slice(RAIZ.length + 1)}:${i + 1}`] : [])))
  assert.deepEqual(hallazgos, [])
})
