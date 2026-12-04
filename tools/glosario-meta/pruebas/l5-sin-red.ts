/**
 * L5 · sin red real. El glosario y sus pruebas no llaman a graph.facebook.com ni usan un token: (1) ningún archivo de
 * `src/`, `pruebas/` ni la capa lo nombra ni importa un cliente de red; (2) todas las entradas se calculan con `fetch`
 * y los módulos http/https/net envenenados. La siembra planta un módulo con una llamada a la Graph API y exige que el
 * escaneo la encuentre.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { GLOSARIO, agrega } from '../dist/index.js'
import { HERR } from './_comun.ts'

const PROHIBIDO = [/graph\.facebook\.com/i, /access_token/i, /\bfrom ['"]node:(https?|net|http2)['"]/, /\bfetch\s*\(/, /\bXMLHttpRequest\b/, /\bEAA[A-Za-z0-9]{20,}/]
const ESTE = 'l5-sin-red.ts'

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const r = join(dir, n)
    return statSync(r).isDirectory() ? (['node_modules', 'dist', 'target', 'logs', 'seeds'].includes(n) ? [] : archivos(r)) : /\.(m?[jt]s|ya?ml|sql|json)$/.test(n) ? [r] : []
  })
}

export function escanea(textos: readonly { ruta: string; texto: string }[]): string[] {
  return textos.flatMap(({ ruta, texto }) => PROHIBIDO.filter((p) => p.test(texto)).map((p) => `${ruta}: ${p.source}`))
}

test('L5: nada en src/, pruebas/ ni la capa nombra la Graph API, un token o un cliente de red', () => {
  const textos = ['src', 'pruebas', 'capa'].flatMap((d) => archivos(join(HERR, d))).filter((r) => !r.endsWith(ESTE)).map((r) => ({ ruta: relative(HERR, r), texto: readFileSync(r, 'utf8') }))
  const hallazgos = escanea(textos)
  assert.deepEqual(hallazgos, [], hallazgos.join('\n'))
  console.log(`L5: ${textos.length} archivos sin red ni token`)
})

test('L5: todas las entradas se calculan con la red envenenada', async () => {
  const original = globalThis.fetch
  const llamadas: string[] = []
  globalThis.fetch = (async (u: unknown) => { llamadas.push(String(u)); throw new Error('red prohibida en el glosario') }) as typeof fetch
  try {
    for (const e of GLOSARIO.filter((x) => x.formula)) {
      const fila = Object.fromEntries(e.formula!.variables.map((v) => [v.nombre, 10]))
      agrega(e.id, [fila, fila])
      agrega(e.id, [fila])
    }
  } finally {
    globalThis.fetch = original
  }
  assert.deepEqual(llamadas, [])
})

test('L5 (siembra): un módulo con una llamada a la Graph API y un token se detecta', () => {
  const sembrado = [{ ruta: 'src/sembrado.ts', texto: "await fetch('https://graph.facebook.com/v27.0/act_1/insights?access_token=' + t)" }]
  const h = escanea(sembrado)
  assert.ok(h.length >= 3, h.join(' | '))
})
