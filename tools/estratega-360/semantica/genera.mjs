#!/usr/bin/env node
/**
 * Escribe las semillas de la capa semántica para TODOS los casos del laboratorio (deterministas: misma semilla,
 * mismos CSV) y sus huellas sha256 en `semillas/_huellas.json`. Requiere `npm run build` de la herramienta.
 *   node tools/estratega-360/semantica/genera.mjs [--sin-estratega]
 * Por defecto incluye la propuesta del estratega (si `dist/estrategia` existe).
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(AQUI, '..')
const SALIDA = join(AQUI, 'semillas')
const { validaCaso, validaCatalogoRangos } = await import(join(RAIZ, 'dist', 'index.js'))
const { semillasDeCaso, aCsv } = await import(join(RAIZ, 'dist', 'semantica', 'index.js'))
const conEstratega = !process.argv.includes('--sin-estratega') && existsSync(join(RAIZ, 'dist', 'estrategia', 'index.js'))
const estrategia = conEstratega ? await import(join(RAIZ, 'dist', 'estrategia', 'index.js')) : null

const dirCasos = join(RAIZ, 'laboratorio', 'casos')
// los rangos de las palancas que firma el laboratorio (TAR-11), los mismos que usa la página
const cat = validaCatalogoRangos(JSON.parse(readFileSync(join(RAIZ, 'laboratorio', 'rangos.json'), 'utf8')))
if (!cat.ok) throw new Error(`laboratorio/rangos.json: ${cat.problemas.join('; ')}`)
const tablas = {}
for (const f of readdirSync(dirCasos).filter((x) => x.endsWith('.json')).sort()) {
  const r = validaCaso(JSON.parse(readFileSync(join(dirCasos, f), 'utf8')))
  if (!r.ok) throw new Error(`${f}: ${r.problemas.join('; ')}`)
  const e = estrategia ? estrategia.determina(r.caso, null, cat.catalogo) : null
  const t = semillasDeCaso(r.caso, e ? { ajustes: e.propuesta.ajustes, razones: e.propuesta.razones } : undefined)
  for (const [n, filas] of Object.entries(t)) (tablas[n] ??= []).push(...filas)
}
rmSync(SALIDA, { recursive: true, force: true }); mkdirSync(SALIDA, { recursive: true })
const huellas = {}
for (const [n, filas] of Object.entries(tablas).sort()) {
  const txt = aCsv(filas)
  writeFileSync(join(SALIDA, `${n}.csv`), txt)
  // `sha256:<hex>`, como el resto del repo: un hex de 64 suelto es indistinguible de un token para audita:secretos
  huellas[`${n}.csv`] = { filas: filas.length, sha256: `sha256:${createHash('sha256').update(txt).digest('hex')}` }
}
writeFileSync(join(SALIDA, '_huellas.json'), JSON.stringify({ generado_por: 'semantica/genera.mjs', estratega: conEstratega, archivos: huellas }, null, 1) + '\n')
console.log(Object.entries(huellas).map(([k, v]) => `${k.padEnd(30)} ${String(v.filas).padStart(7)} filas`).join('\n'))
