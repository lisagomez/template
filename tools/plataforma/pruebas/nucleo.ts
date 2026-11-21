/**
 * L9 · núcleo sin plataforma: desde `src/index.ts`, siguiendo TODOS los imports relativos, ningún archivo del núcleo
 * importa Cloudflare, Miniflare, React, Next, Supabase, PGlite ni el SDK de A2A. Esos viven en sus subpaths
 * (`./borde`, `./pglite`, `./superficies`). Y la contraprueba: el escáner sí los ve donde están.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src')
const PROHIBIDOS = /^(@cloudflare\/|cloudflare|miniflare|wrangler|react|next|@supabase\/|@electric-sql\/|@a2a-js\/)/

function grafo(entrada: string): { archivos: Set<string>; externos: Map<string, string> } {
  const archivos = new Set<string>(); const externos = new Map<string, string>(); const pila = [entrada]
  while (pila.length) {
    const a = pila.pop()!
    if (archivos.has(a)) continue
    archivos.add(a)
    const texto = readFileSync(a, 'utf8')
    for (const m of texto.matchAll(/(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const esp = m[1] ?? m[2]!
      const destino = esp.startsWith('.') ? resolve(dirname(a), esp.replace(/\.js$/, '.ts')) : null
      // Dentro de src/ se sigue; lo de fuera (otra herramienta de tools/, un paquete) se registra como externo.
      if (destino && destino.startsWith(SRC)) pila.push(destino)
      else externos.set(destino ? `herramienta:${esp.split('/').find((x) => x && x !== '..') ?? esp}` : esp, a.slice(SRC.length + 1))
    }
  }
  return { archivos, externos }
}

test('el núcleo (src/index.ts y todo lo que alcanza) no importa ninguna plataforma', () => {
  const { archivos, externos } = grafo(join(SRC, 'index.ts'))
  const malos = [...externos].filter(([e]) => PROHIBIDOS.test(e))
  assert.deepEqual(malos, [], `el núcleo importa: ${malos.map(([e, a]) => `${e} (desde ${a})`).join(', ')}`)
  assert.ok(archivos.size >= 4)
  assert.deepEqual([...externos.keys()].filter((e) => !e.startsWith('node:')).sort(), ['zod'])
})

test('contraprueba: el escáner SÍ ve la plataforma en los adaptadores', () => {
  assert.ok([...grafo(join(SRC, 'base', 'pglite.ts')).externos.keys()].some((e) => e.startsWith('@electric-sql/')))
  assert.ok([...grafo(join(SRC, 'superficies', 'a2a.ts')).externos.keys()].some((e) => e.startsWith('@a2a-js/')))
  assert.match(readFileSync(join(SRC, '..', 'borde', 'worker.mjs'), 'utf8'), /env\.ARTEFACTOS|env\.COORD/)
})
