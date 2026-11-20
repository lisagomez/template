/**
 * RNF-4: el núcleo no importa React, Next ni Supabase, ni otra herramienta del template; lo que necesita de fuera se
 * inyecta (el cerebro de lenguaje y las reglas de `tools/conocimiento` entran por un puerto).
 *
 * Se vigila por el camino de quien instala la herramienta: desde cada entrada de `exports` del `package.json` se recorre
 * el grafo de `dist/`, el JS que se ejecuta y los `.d.ts` que se leen, y se mira cada especificador. Un import relativo
 * que sale de `dist/` es otra herramienta, aunque no tenga nombre de paquete. Las siembras prueban que el lector caza
 * cada forma de importar antes de darle crédito a su verde.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(RAIZ, 'dist')
type Entrada = { types: string; import: string }
const PAQUETE = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')) as {
  exports: Record<string, Entrada>
  dependencies?: Record<string, string>
}

/** `import … from`, `export … from`, `import 'x'`, `import('x')` (también el de los .d.ts) y `require('x')`. */
const FORMAS =
  /\b(?:import|export)\s[^'"]*?\bfrom\s*['"]([^'"]+)['"]|\bimport\s*['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)|\brequire\(\s*['"]([^'"]+)['"]\s*\)/g

export function especificadores(codigo: string): string[] {
  return [...codigo.matchAll(FORMAS)].map((m) => (m[1] ?? m[2] ?? m[3] ?? m[4]) as string)
}

type Destino = { tipo: 'externo'; nombre: string } | { tipo: 'interno'; archivo: string } | { tipo: 'fuera'; archivo: string }

/** A dónde lleva un especificador visto en `archivo`; en un `.d.ts`, `./x.js` se lee como `./x.d.ts`. */
export function destino(archivo: string, esp: string): Destino {
  if (!esp.startsWith('.')) return { tipo: 'externo', nombre: esp }
  let a = resolve(dirname(archivo), esp)
  if (archivo.endsWith('.d.ts')) a = a.replace(/\.js$/, '.d.ts')
  return a.startsWith(DIST + sep) ? { tipo: 'interno', archivo: a } : { tipo: 'fuera', archivo: a }
}

function recorre(entradas: string[]) {
  const vistos = new Set<string>()
  const externos = new Set<string>()
  const problemas: string[] = []
  const pendientes = entradas.map((e) => join(RAIZ, e))
  while (pendientes.length) {
    const archivo = pendientes.pop() as string
    if (vistos.has(archivo)) continue
    vistos.add(archivo)
    if (!existsSync(archivo)) { problemas.push(`no existe: ${relative(RAIZ, archivo)}`); continue }
    for (const esp of especificadores(readFileSync(archivo, 'utf8'))) {
      const d = destino(archivo, esp)
      if (d.tipo === 'externo') externos.add(d.nombre)
      else if (d.tipo === 'fuera') problemas.push(`${relative(RAIZ, archivo)} → ${esp} (sale del paquete)`)
      else pendientes.push(d.archivo)
    }
  }
  return { archivos: vistos.size, externos: [...externos].sort(), problemas }
}

const entradas = Object.values(PAQUETE.exports)

test('siembras: el lector caza cada forma de importar y cada salida del paquete', () => {
  const casos: [string, string[]][] = [
    [`import React from 'react'`, ['react']],
    [`import { createClient } from '@supabase/supabase-js'`, ['@supabase/supabase-js']],
    [`export * from 'next/server'`, ['next/server']],
    [`export { a, b } from './c.js'`, ['./c.js']],
    [`import 'zod/v4'`, ['zod/v4']],
    [`import type { Regla } from '../../conocimiento/dist/index.js'`, ['../../conocimiento/dist/index.js']],
    [`const k = await import('../../conocimiento/dist/index.js')`, ['../../conocimiento/dist/index.js']],
    [`const fs = require('node:fs')`, ['node:fs']],
    [`import {\n  a,\n  b,\n} from './motor/index.js'`, ['./motor/index.js']],
    [`export declare const x: import("zod").ZodType;`, ['zod']],
    [`const importe = 3; export const exportador = 'importa'`, []],
  ]
  for (const [codigo, esperado] of casos) assert.deepEqual(especificadores(codigo), esperado, codigo)
  const aqui = join(DIST, 'estrategia', 'determina.js')
  assert.equal(destino(aqui, '../../../conocimiento/dist/index.js').tipo, 'fuera')
  assert.equal(destino(aqui, '../motor/index.js').tipo, 'interno')
  assert.deepEqual(destino(aqui, 'zod'), { tipo: 'externo', nombre: 'zod' })
  const tipos = destino(join(DIST, 'index.d.ts'), './caso.js')
  assert.ok(tipos.tipo === 'interno' && tipos.archivo.endsWith('caso.d.ts'), 'en un .d.ts, ./x.js se lee como ./x.d.ts')
})

test('RNF-4: el JS que carga un consumidor, desde cada entrada de exports, solo depende de zod', () => {
  assert.ok(entradas.length >= 3, `exports declara ${entradas.length} entradas`)
  const r = recorre(entradas.map((e) => e.import))
  // los 31 de dist/ al escribirla
  assert.ok(r.archivos >= 20, `se recorrieron ${r.archivos} módulos: el grafo no se está siguiendo`)
  assert.deepEqual(r.problemas, [])
  assert.deepEqual(r.externos, ['zod'], `el núcleo importa ${r.externos.join(', ')}`)
})

test('RNF-4: los tipos que lee un consumidor (.d.ts) tampoco salen del paquete ni traen otra dependencia', () => {
  const r = recorre(entradas.map((e) => e.types))
  // 20 de las 31 al escribirla: las demás son de módulos internos cuyos tipos no se reexportan
  assert.ok(r.archivos >= 10, `se recorrieron ${r.archivos} declaraciones: el grafo no se está siguiendo`)
  assert.deepEqual(r.problemas, [])
  assert.deepEqual(r.externos, ['zod'], `los tipos traen ${r.externos.join(', ')}`)
})

test('zod es la única dependencia declarada, y va pineada', () => {
  const deps = PAQUETE.dependencies ?? {}
  assert.deepEqual(Object.keys(deps), ['zod'])
  assert.match(deps.zod ?? '', /^\d+\.\d+\.\d+$/, `zod va pineado a una versión exacta, no «${deps.zod}»`)
  assert.equal((PAQUETE as { peerDependencies?: object }).peerDependencies, undefined)
})
