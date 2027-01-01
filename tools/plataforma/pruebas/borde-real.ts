/**
 * Lo que la medición en la cuenta REAL de Cloudflare hace antes de tocar nada, probado sin red: el volcado SQL que
 * carga cada D1 (comillas, NULL, acentos y FTS5 sin acentos), el enmascarado de lo que identifica a la cuenta, la
 * guarda contra la cuenta equivocada, que el borrado no toque un nombre sin el prefijo de la medición, y que RF-49
 * compare contra lo mismo que hace el Worker.
 */
import './_entorno.ts'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { consultaFts, DIR_BORDE, identificador, sqlCarga, titulosLocales } from '../dist/borde/index.js'
import { borraTodo, enmascara, exigeCuentaVacia, type GrupoWorker, leeCreados, resumeWorkers } from '../dist/laboratorio/cloudflare-cuenta.js'

// Si una guarda falla, wrangler no puede llegar a Cloudflare: su API apunta a un puerto cerrado (en la contraprueba
// del borrado sin prefijo llegó a salir, con un token falso).
process.env['CLOUDFLARE_API_BASE_URL'] = 'http://127.0.0.1:9/client/v4'
const DIFICIL = "L'Oréal; -- «cancelación»\nsegunda línea"

function oraculoDePrueba(): string {
  const ruta = join(mkdtempSync(join(tmpdir(), 't25-oraculo-prueba-')), 'oraculo.db')
  const db = new DatabaseSync(ruta)
  db.exec("CREATE TABLE documentos (id TEXT, inquilino TEXT, tipo TEXT, nombre_archivo TEXT, resumen TEXT); CREATE TABLE reglas (id TEXT, inquilino TEXT, codigo TEXT, titulo TEXT, veredicto TEXT, cita_textual TEXT); CREATE VIRTUAL TABLE indice_busqueda USING fts5(inquilino, origen_id, tipo, titulo, contenido, origen_archivo)")
  db.prepare('INSERT INTO documentos VALUES (?, ?, ?, ?, ?)').run('d1', 't-golfo', 'pdf', 'a.pdf', DIFICIL)
  db.prepare('INSERT INTO documentos VALUES (?, ?, ?, ?, ?)').run('d2', 't-golfo', 'pdf', null, null)
  db.prepare('INSERT INTO reglas VALUES (?, ?, ?, ?, ?, ?)').run('r1', 't-golfo', 'R-1', 'Política', 'permitido', DIFICIL)
  db.prepare('INSERT INTO indice_busqueda VALUES (?, ?, ?, ?, ?, ?)').run('t-golfo', 'd1', 'doc', 'Conciliación', 'conciliación de cancelaciones', 'a.pdf')
  db.close()
  return ruta
}

test('identificador solo deja pasar nombres de tabla o columna, nunca SQL armado', () => {
  for (const ok of ['documentos', 'inquilino', '_x', 'a1']) assert.equal(identificador(ok), ok)
  for (const mal of ['documentos; DROP TABLE reglas;--', 'a b', 'a-b', "a' OR '1'='1", '1a', '']) {
    assert.throws(() => identificador(mal), /identificador SQL inválido/)
  }
})

test('el volcado SQL reproduce las filas y la búsqueda sin acentos en una base nueva', () => {
  const { sql, cuentas } = sqlCarga(oraculoDePrueba())
  assert.deepEqual(cuentas, { documentos: 2, reglas: 1, indice_busqueda: 1 })
  const d = new DatabaseSync(':memory:')
  d.exec(sql)
  assert.equal((d.prepare("SELECT resumen FROM documentos WHERE id = 'd1'").get() as { resumen: string }).resumen, DIFICIL)
  assert.equal((d.prepare("SELECT resumen FROM documentos WHERE id = 'd2'").get() as { resumen: unknown }).resumen, null)
  assert.equal((d.prepare("SELECT count(*) n FROM indice_busqueda WHERE indice_busqueda MATCH '\"conciliacion\"'").get() as { n: number }).n, 1)
  d.exec(sql) // cargar dos veces no duplica: el volcado empieza borrando
  assert.equal((d.prepare('SELECT count(*) n FROM documentos').get() as { n: number }).n, 2)
})

test('el enmascarado quita token, ids, correos y el subdominio', () => {
  const token = 'tok_0123456789abcdefghijklmnop'
  const s = enmascara(`Bearer ${token} cuenta 0123456789abcdef0123456789abcdef db 3f2a1b4c-1111-2222-3333-444455556666 de quien@ejemplo.com en https://t25-medida-borde.mi-sub.workers.dev/x · log en ${homedir()}/.config/.wrangler/logs/x.log`, { token })
  assert.ok(!s.includes(token) && !s.includes('0123456789abcdef0123') && !s.includes('quien@') && !s.includes('mi-sub') && !s.includes(homedir()), s)
  assert.match(s, /log en ~\/\.config/)
  assert.match(s, /https:\/\/t25-medida-borde\.<subdominio>\.workers\.dev\/x/)
})

function cuentaFalsa(scripts: string[], bases: string[]): void {
  globalThis.fetch = (async (u: string | URL) => {
    const ruta = String(u)
    const result = ruta.endsWith('/workers/scripts') ? scripts.map((id) => ({ id })) : ruta.endsWith('/d1/database') ? bases.map((name) => ({ name })) : []
    return new Response(JSON.stringify({ success: true, result }), { status: 200 })
  }) as typeof fetch
}

test('la guarda no deja crear nada en una cuenta con recursos ajenos (la de la mesa del experto)', async () => {
  const original = globalThis.fetch
  try {
    const c = { token: 'x'.repeat(40), id: 'a'.repeat(32), caduca: null }
    cuentaFalsa(['soporte-sap-laboratorio'], [])
    await assert.rejects(exigeCuentaVacia(c), /no está vacía/)
    cuentaFalsa([], ['otra-base'])
    await assert.rejects(exigeCuentaVacia(c), /no está vacía/)
    cuentaFalsa(['t25-medida-borde'], ['t25-medida-t-golfo'])
    await exigeCuentaVacia(c) // lo que quedó de una medición anterior no cuenta como ajeno
    cuentaFalsa([], [])
    await exigeCuentaVacia(c)
  } finally { globalThis.fetch = original }
})

test('el borrado no toca un nombre sin el prefijo de la medición, aunque esté anotado', async () => {
  const dir = join(process.env['T25_LLAVES']!, 'cloudflare')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'creados.json'), JSON.stringify({ worker: ['soporte-sap-laboratorio'], d1: ['otra-base'], r2: ['mesa-del-experto'], objetos: ['mesa-del-experto/caso.json'] }))
  const fallos = await borraTodo({ token: 'x'.repeat(40), id: 'a'.repeat(32), caduca: null })
  assert.equal(fallos.length, 4)
  assert.ok(fallos.every((f) => f.includes('sin el prefijo')), fallos.join(' | '))
})

test('el Worker se borra por la API con force, y un 404 cuenta como borrado (sin wrangler, que pide KV)', async () => {
  const dir = join(process.env['T25_LLAVES']!, 'cloudflare')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'creados.json'), JSON.stringify({ worker: ['t25-medida-borde', 't25-medida-otro'], d1: [], r2: [], objetos: [] }))
  const original = globalThis.fetch
  const pedidas: string[] = []
  try {
    globalThis.fetch = (async (u: string | URL, init?: RequestInit) => {
      pedidas.push(`${init?.method} ${String(u).replace(/^.*\/workers\/scripts\//, '')}`)
      return new Response('{}', { status: String(u).includes('t25-medida-otro') ? 404 : 200 })
    }) as typeof fetch
    const fallos = await borraTodo({ token: 'x'.repeat(40), id: 'a'.repeat(32), caduca: null })
    assert.deepEqual(fallos, [])
    assert.deepEqual(pedidas, ['DELETE t25-medida-borde?force=true', 'DELETE t25-medida-otro?force=true'])
    assert.deepEqual(leeCreados().worker, [], 'los dos salen de la anotación')
    globalThis.fetch = (async () => new Response('{"errors":[{"code":10000}]}', { status: 403 })) as typeof fetch
    writeFileSync(join(dir, 'creados.json'), JSON.stringify({ worker: ['t25-medida-borde'], d1: [], r2: [], objetos: [] }))
    const f2 = await borraTodo({ token: 'x'.repeat(40), id: 'a'.repeat(32), caduca: null })
    assert.equal(f2.length, 1, 'un 403 no se da por borrado')
    assert.deepEqual(leeCreados().worker, ['t25-medida-borde'], 'y sigue anotado para --borra')
  } finally { globalThis.fetch = original }
})

test('la analítica muestreada se da por buena al dejar de moverse, no al contar todo lo enviado', () => {
  const g = (requests: number, intervalo: number, p99: number): GrupoWorker => ({ sum: { requests, errors: 0 }, quantiles: { cpuTimeP50: 1800, cpuTimeP99: p99 }, avg: { sampleInterval: intervalo } })
  const medida = [g(364, 2.14, 3741), g(41, 1.28, 3370)] // la segunda corrida del 2026-11-28: 405 de 410
  assert.equal(resumeWorkers([], 410, -1).listo, false, 'sin datos todavía')
  assert.equal(resumeWorkers([], 410, 0).listo, false, 'dos consultas en cero no son «estable»')
  assert.equal(resumeWorkers(medida, 410, -1).listo, false, 'la primera vez que ve 405 aún puede subir')
  assert.equal(resumeWorkers(medida, 410, 300).listo, false, 'se movió desde la anterior')
  const r = resumeWorkers(medida, 410, 405)
  assert.deepEqual({ ...r, muestreo: r.muestreo.map((x) => x.toFixed(2)) }, { req: 405, err: 0, p50: 1800, p99: 3741, grupos: 2, muestreo: ['1.28', '2.14'], listo: true })
  assert.equal(resumeWorkers([g(419, 2.37, 4351)], 410, -1).listo, true, 'si ya alcanzó lo enviado no espera')
})

test('RF-49 compara con la normalización del Worker, y lo de fuera del borde sale de la misma consulta', () => {
  // La del Worker, leída de su archivo: si alguien cambia una de las dos, esta prueba lo dice antes que la cuenta real.
  const linea = readFileSync(join(DIR_BORDE, 'worker.mjs'), 'utf8').split('\n').find((x) => x.startsWith('const consultaFts = '))!
  const delWorker = new Function(`return ${linea.slice('const consultaFts = '.length)}`)() as (q: string) => string
  for (const q of ['¿Qué dice la política de descuentos?', 'DEVOLUCIÓN aprobación Dirección', 'deducible 69-B', "L'Oréal; -- «x» a", 'ñandú pingüino', '', '¿?']) {
    assert.equal(consultaFts(q), delWorker(q), q)
  }
  assert.equal(consultaFts('¿Qué dice la política de descuentos?'), '"que" OR "dice" OR "la" OR "politica" OR "de" OR "descuentos"')
  assert.deepEqual(titulosLocales(oraculoDePrueba(), ['conciliacion cancelaciones', 'nada que ver aquí', '¿?']), [['Conciliación'], [], []])
})
