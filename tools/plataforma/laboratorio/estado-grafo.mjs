#!/usr/bin/env node
// Cambia el estado de nodos y lazos del grafo del goal: node estado-grafo.mjs <id>=<morado|ambar|gris> [...]
// Morado solo con evidencia pegada: este script no la pide, la pide quien lo corre.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const ruta = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs', 'goals', 'plataforma-t25-grafo.json')
const g = JSON.parse(readFileSync(ruta, 'utf8'))
for (const par of process.argv.slice(2)) {
  const [id, estado] = par.split('=')
  const x = [...g.nodos, ...g.lazos].find((n) => n.id === id)
  if (!x || !['morado', 'ambar', 'gris'].includes(estado)) { console.error(`✗ ${par}`); process.exit(2) }
  console.log(`${id}: ${x.estado} → ${estado}`)
  x.estado = estado
}
writeFileSync(ruta, `${JSON.stringify(g, null, 1)}\n`)
const cuenta = (xs) => Object.entries(xs.reduce((a, n) => ({ ...a, [n.estado]: (a[n.estado] ?? 0) + 1 }), {})).map(([k, v]) => `${k} ${v}`).join(' · ')
console.log(`nodos: ${cuenta(g.nodos)} | lazos: ${cuenta(g.lazos)}`)
