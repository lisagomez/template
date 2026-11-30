/**
 * §8.6 medido en una cuenta REAL de Cloudflare (fase 14 del PRP-020): lo mismo que `cli-borde` en emulación, contra
 * D1, Durable Objects y R2 de verdad, con jurisdicción `us` y solo tenants sintéticos. Mide desde esta máquina, y
 * compara (RF-49) lo que responde D1 en la cuenta con lo que responde SQLite en Node, desde la misma ranura.
 * El token no se imprime; al terminar borra todo lo que creó, también si falla a medias. `--borra` solo limpia.
 * Uso: `node dist/laboratorio/cli-borde-real.js [--borra]` (antes, `npm ci` en `borde/`).
 */
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { binding, consultaFts, DIR_BORDE, sqlCarga, titulosLocales } from '../borde/index.js'
import { aJwk, firmaJwt } from '../control/tokens.js'
import { enRanura, leeActual, rutas } from '../sync/ranuras.js'
import { anota, api, borraTodo, conoceCuenta, type Cuenta, enmascara, exigeCuentaVacia, type GrupoWorker, JURISDICCION, leeToken, PREFIJO, quedanDeMedida, type ResumenWorkers, resumeWorkers, subdominio, wrangler } from './cloudflare-cuenta.js'
import { EMISOR_IDP, llavesIdp } from './idp-llaves.js'
import { DIR_EVIDENCIA, dirDe, PREGUNTAS_SALIDA, TENANTS } from './tenants.js'

const T = ['t-golfo', 't-centro', 't-norte'] as const
const N = 100
const AUD = 'urn:t25:borde-medida'
const WORKER = `${PREFIJO}borde`
const BUCKET = `${PREFIJO}artefactos`
const PREGUNTAS = ['conciliación de cancelaciones', '¿Qué dice la política de descuentos?'].map((texto) => ({ texto, fts: consultaFts(texto) }))
const SQL_FTS = "select tipo, titulo, snippet(indice_busqueda, 4, '[', ']', '…', 12) fragmento from indice_busqueda where indice_busqueda match ?1 order by rank limit 5"

const l = llavesIdp()
const token = (t: string) => firmaJwt(l, { iss: EMISOR_IDP, sub: `analista@${t}`, aud: AUD, tenant: t, celda: TENANTS.find((x) => x.id === t)!.celda, roles: ['analista'], tipo: 'persona', exp: Math.floor(Date.now() / 1000) + 1800 })
const out: string[] = []
let cuenta: Cuenta | undefined
let enviadas = 0
const di = (s: string) => { const m = enmascara(s, cuenta); out.push(m); console.log(m) }
const pct = (ms: number[], p: number) => { const s = [...ms].sort((a, b) => a - b); return s[Math.max(0, Math.ceil((p / 100) * s.length) - 1)]! }

interface Resp { estado: number; ms: number; colo: string; j: { impactos?: { titulo: string }[]; peticiones?: number; claves?: string[]; error?: string } }
async function pide(url: string, ruta: string, init: RequestInit = {}): Promise<Resp> {
  enviadas++
  const t0 = performance.now()
  const r = await fetch(`${url}${ruta}`, init)
  const j = (await r.json().catch(() => ({}))) as Resp['j']
  return { estado: r.status, ms: performance.now() - t0, colo: (r.headers.get('cf-ray') ?? '').split('-')[1] ?? '?', j }
}
const pregunta = (url: string, t: string, cuerpo: Record<string, unknown>, tok = token(t)) =>
  pide(url, '/preguntar', { method: 'POST', headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) })

const ranuraDe = (t: string) => { const td = dirDe(t); return enRanura(rutas(td).ranura(leeActual(td)!.version)) }

/** Una D1 por tenant, con jurisdicción `us`, cargada con el Oráculo de su ranura activa. */
async function creaBases(c: Cuenta): Promise<Record<string, string>> {
  const ids: Record<string, string> = {}
  const dir = mkdtempSync(join(tmpdir(), 't25-borde-real-'))
  for (const t of T) {
    const nombre = `${PREFIJO}${t}`
    anota('d1', nombre)
    await wrangler(c, ['d1', 'create', nombre, '--jurisdiction', JURISDICCION])
    const [base] = await api<{ uuid: string }[]>(c, `/accounts/${c.id}/d1/database?name=${nombre}`)
    if (!base) throw new Error(`la D1 ${nombre} no aparece después de crearla`)
    ids[t] = base.uuid
    const { sql, cuentas } = sqlCarga(ranuraDe(t).oraculoDb)
    writeFileSync(join(dir, `${t}.sql`), sql)
    await wrangler(c, ['d1', 'execute', nombre, '--remote', '--file', join(dir, `${t}.sql`), '-y'])
    di(`D1 ${binding(t)} (jurisdicción ${JURISDICCION}, por binding) ← SQLite del Oráculo de ${t}: ${Object.entries(cuentas).map(([k, v]) => `${k} ${v}`).join(' · ')}`)
  }
  return ids
}

/** R2 con jurisdicción `us`. Si la cuenta no tiene R2 activado (pide tarjeta), se declara no medido y se sigue. */
async function creaR2(c: Cuenta): Promise<boolean> {
  anota('r2', BUCKET)
  try { await wrangler(c, ['r2', 'bucket', 'create', BUCKET, '-J', JURISDICCION]); return true } catch (e) {
    anota('r2', BUCKET, true)
    di(`R2: NO MEDIDO — no se pudo crear el almacén (${(e as Error).message})`)
    return false
  }
}

/** El mismo `worker.mjs` de la emulación, sin registros en Cloudflare y con el Durable Object en `us`. */
async function despliega(c: Cuenta, ids: Record<string, string>, conR2: boolean, sub: string): Promise<string> {
  const dir = mkdtempSync(join(tmpdir(), 't25-borde-real-cfg-'))
  const cfg = {
    name: WORKER, main: join(DIR_BORDE, 'worker.mjs'), compatibility_date: '2026-09-01',
    workers_dev: true, preview_urls: false, observability: { enabled: false }, logpush: false,
    d1_databases: T.map((t) => ({ binding: binding(t), database_name: `${PREFIJO}${t}`, database_id: ids[t] })),
    durable_objects: { bindings: [{ name: 'COORD', class_name: 'Coordinador' }] },
    migrations: [{ tag: 'v1', new_sqlite_classes: ['Coordinador'] }],
    ...(conR2 ? { r2_buckets: [{ binding: 'ARTEFACTOS', bucket_name: BUCKET, jurisdiction: JURISDICCION }] } : {}),
    vars: { JWKS: JSON.stringify({ keys: [aJwk(l)] }), EMISOR: EMISOR_IDP, AUD, COORD_JURISDICCION: JURISDICCION },
  }
  writeFileSync(join(dir, 'wrangler.json'), JSON.stringify(cfg, null, 2))
  anota('worker', WORKER)
  await wrangler(c, ['deploy', '-c', join(dir, 'wrangler.json')], dir)
  const url = `https://${WORKER}.${sub}.workers.dev`
  for (let i = 0; i < 40; i++) {
    if ((await fetch(`${url}/preguntar`, { method: 'POST' }).catch(() => null))?.status === 401) return url
    await new Promise((ok) => setTimeout(ok, 3000))
  }
  throw new Error('el Worker desplegado no respondió 401 sin token en 2 minutos')
}

async function latencias(url: string): Promise<void> {
  const base: number[] = []
  for (let i = 0; i < N; i++) base.push((await pide(url, '/preguntar', { method: 'POST' })).ms)
  di(`\nSin token (401: solo red y Worker, sin D1 ni Durable Object): p50 ${pct(base, 50).toFixed(1)} ms · p95 ${pct(base, 95).toFixed(1)} ms · n ${N}`)
  di('\n| Tenant | primera (ms) | p50 (ms) | p95 (ms) | n | colo |\n|---|---|---|---|---|---|')
  for (const t of T) {
    const p0 = await pregunta(url, t, { pregunta: PREGUNTAS[0]!.texto })
    // Una latencia de respuestas de error no mide nada: si D1 o el Durable Object fallan, se corta aquí.
    if (p0.estado !== 200) throw new Error(`${t} respondió HTTP ${p0.estado} (${p0.j.error ?? 'sin detalle'})`)
    const primera = p0.ms
    const ms: number[] = []
    const colos = new Set<string>()
    for (let i = 0; i < N; i++) {
      const r = await pregunta(url, t, { pregunta: PREGUNTAS[i % 2]!.texto })
      if (r.estado !== 200) throw new Error(`${t} respondió HTTP ${r.estado} en la petición ${i + 1}`)
      ms.push(r.ms); colos.add(r.colo)
    }
    di(`| ${t} | ${primera.toFixed(1)} | ${pct(ms, 50).toFixed(1)} | ${pct(ms, 95).toFixed(1)} | ${N} | ${[...colos].join(', ')} |`)
  }
}

/** Las mismas comprobaciones que en la emulación, ahora contra Cloudflare. */
async function comprobaciones(url: string, conR2: boolean): Promise<void> {
  const sinAcentos = await pregunta(url, 't-golfo', { pregunta: 'conciliacion cancelaciones' })
  di(`\nFTS5 sin acentos: «conciliacion cancelaciones» → ${sinAcentos.j.impactos?.length} impactos; el primero: ${sinAcentos.j.impactos?.[0]?.titulo}`)
  const propia = await pregunta(url, 't-golfo', { pregunta: 'GOLFO-7Q3' })
  const ajenas = await Promise.all(['CENTRO-4K8', 'NORTE-9M1'].map((k) => pregunta(url, 't-golfo', { pregunta: k, tenant: 't-centro' })))
  di(`Fuga entre bases D1: t-golfo busca SU clave → ${propia.j.impactos?.length} · busca las de t-centro y t-norte (con "tenant":"t-centro" en el cuerpo) → ${ajenas.map((a) => a.j.impactos?.length).join(' · ')}`)
  const alterado = await pregunta(url, 't-golfo', { pregunta: 'x' }, token('t-golfo').replace(/.$/, (ch) => (ch === 'A' ? 'B' : 'A')))
  di(`Token con la firma alterada → HTTP ${alterado.estado}`)
  if (conR2) {
    anota('objetos', `${BUCKET}/t-golfo/radiografia.json`)
    await pide(url, '/artefacto?nombre=radiografia.json', { method: 'PUT', headers: { authorization: `Bearer ${token('t-golfo')}` }, body: '{"sintetico":true}' })
    const ve = async (t: string) => JSON.stringify((await pide(url, '/artefactos', { headers: { authorization: `Bearer ${token(t)}` } })).j.claves)
    di(`R2 por prefijo del tenant: t-golfo ve ${await ve('t-golfo')} · t-centro ve ${await ve('t-centro')}`)
  }
  const d1 = (await pregunta(url, 't-centro', { pregunta: 'x' })).j.peticiones, d2 = (await pregunta(url, 't-golfo', { pregunta: 'x' })).j.peticiones
  di(`Durable Object por tenant (contador de peticiones): t-centro ${d1} · t-golfo ${d2} — cada uno el suyo`)
}

/**
 * RF-49 en la cuenta real: las preguntas del simulacro de salida, en D1 (Cloudflare) y en SQLite (Node), desde la
 * misma ranura. Cuenta también cuántas tienen resultados: dos listas vacías iguales no prueban nada.
 */
async function mismasRespuestas(url: string): Promise<void> {
  di('')
  for (const t of T) {
    const r = ranuraDe(t)
    const fuera = titulosLocales(r.oraculoDb, PREGUNTAS_SALIDA)
    let iguales = 0
    for (const [i, q] of PREGUNTAS_SALIDA.entries()) {
      const dentro = await pregunta(url, t, { pregunta: q })
      if (dentro.estado === 200 && JSON.stringify(dentro.j.impactos?.map((x) => x.titulo)) === JSON.stringify(fuera[i])) iguales++
    }
    const sha = createHash('sha256').update(readFileSync(r.release)).digest('hex').slice(0, 12)
    di(`RF-49 · ${t} @ release ${leeActual(dirDe(t))!.version} (release.json ${sha}): ${iguales}/${PREGUNTAS_SALIDA.length} preguntas con los mismos resultados y el mismo orden en D1 (cuenta real, \`${JURISDICCION}\`) y en SQLite (Node, fuera de Cloudflare); ${fuera.filter((f) => f.length).length} de ellas con resultados`)
  }
}

interface MetaD1 { rows_read?: number; rows_written?: number; duration?: number; served_by_region?: string; served_by_primary?: boolean }
/** Unidades que factura D1, leídas de la propia base: filas leídas por pregunta, tiempo de SQL y tamaño. */
async function unidades(c: Cuenta, ids: Record<string, string>): Promise<void> {
  di('\n| Tenant | filas leídas por pregunta | SQL en D1 (ms) | región que sirvió | tamaño (KB) |\n|---|---|---|---|---|')
  for (const t of T) {
    const filas: number[] = [], dur: number[] = []
    let region = '?'
    for (const p of PREGUNTAS) {
      const [fts] = await api<{ meta: MetaD1 }[]>(c, `/accounts/${c.id}/d1/database/${ids[t]}/query`, { method: 'POST', body: JSON.stringify({ sql: SQL_FTS, params: [p.fts] }) })
      const [cnt] = await api<{ meta: MetaD1 }[]>(c, `/accounts/${c.id}/d1/database/${ids[t]}/query`, { method: 'POST', body: JSON.stringify({ sql: 'select count(*) n from reglas' }) })
      filas.push((fts?.meta.rows_read ?? NaN) + (cnt?.meta.rows_read ?? NaN))
      dur.push((fts?.meta.duration ?? NaN) + (cnt?.meta.duration ?? NaN))
      region = fts?.meta.served_by_region ?? region
    }
    const info = await api<{ file_size?: number }>(c, `/accounts/${c.id}/d1/database/${ids[t]}`)
    di(`| ${t} | ${filas.join(' y ')} | ${dur.map((d) => d.toFixed(2)).join(' y ')} | ${region} | ${info.file_size === undefined ? '?' : (info.file_size / 1024).toFixed(0)} |`)
  }
}

/** La analítica de Cloudflare tarda minutos: se espera hasta que cuente lo que se envió, o se declara no medido. */
/**
 * La analítica de Cloudflare, pedida DESPUÉS de borrar (medido el 2026-11-28): un Worker borrado aparece como
 * `__unknown__`, así que no se filtra por `scriptName` (la cuenta empezó vacía por `exigeCuentaVacia`: todo lo de la
 * ventana es de la medición); Workers muestrea (`resumeWorkers`); D1 va por minuto, que por día mezcla corridas.
 */
const cpu = (w: ResumenWorkers) => (w.grupos === 1 ? `CPU p50 ${(w.p50 / 1000).toFixed(2)} ms y p99 ${(w.p99 / 1000).toFixed(2)} ms en toda la ventana` : `CPU p50 ≤ ${(w.p50 / 1000).toFixed(2)} ms y p99 ≤ ${(w.p99 / 1000).toFixed(2)} ms (el peor de ${w.grupos} grupos)`)

async function analitica(c: Cuenta, desde: Date, enviadasYa = enviadas): Promise<void> {
  const q = `query($a:string!,$d:Time!,$h:Time!){viewer{accounts(filter:{accountTag:$a}){workersInvocationsAdaptive(limit:100,filter:{datetime_geq:$d,datetime_leq:$h}){sum{requests errors}quantiles{cpuTimeP50 cpuTimeP99}avg{sampleInterval}}d1AnalyticsAdaptiveGroups(limit:100,filter:{datetimeMinute_geq:$d,datetimeMinute_leq:$h}){sum{readQueries writeQueries rowsRead rowsWritten}avg{sampleInterval}}}}}`
  type R = { data?: { viewer: { accounts: { workersInvocationsAdaptive: GrupoWorker[]; d1AnalyticsAdaptiveGroups: { sum: Record<string, number>; avg: { sampleInterval: number } }[] }[] } }; errors?: { message: string }[] }
  let previa = -1
  for (let i = 0; i < 20; i++) {
    if (i > 0) await new Promise((ok) => setTimeout(ok, 30_000))
    const vars = { a: c.id, d: desde.toISOString(), h: new Date().toISOString() }
    const r = (await (await fetch('https://api.cloudflare.com/client/v4/graphql', { method: 'POST', headers: { authorization: `Bearer ${c.token}`, 'content-type': 'application/json' }, body: JSON.stringify({ query: q, variables: vars }) })).json()) as R
    if (r.errors?.length) return di(`\nAnalítica de Cloudflare: NO MEDIDA — ${r.errors.map((e) => e.message).join('; ')}`)
    const a = r.data?.viewer.accounts[0]
    const w = resumeWorkers(a?.workersInvocationsAdaptive ?? [], enviadasYa, previa)
    previa = w.req
    if (!w.listo) continue
    const d1 = a!.d1AnalyticsAdaptiveGroups
    const d = d1.reduce<Record<string, number>>((s, x) => { for (const [k, v] of Object.entries(x.sum)) s[k] = (s[k] ?? 0) + v; return s }, {})
    di(`\nAnalítica de Cloudflare (estable a los ${i * 30} s): Worker ~${w.req} peticiones estimadas (enviadas ${enviadasYa}; Cloudflare muestrea con intervalo ${w.muestreo.map((x) => x.toFixed(1)).join('–')}), ${w.err} errores, ${cpu(w)} (sobre la muestra; el plan gratuito corta a 10 ms)`)
    return di(`D1 en la ventana (las tres bases, con la carga; intervalo de muestreo ${[...new Set(d1.map((x) => x.avg.sampleInterval))].join('–') || '—'}): ${Object.entries(d).map(([k, v]) => `${k} ${v}`).join(' · ')}`)
  }
  di(`\nAnalítica de Cloudflare: NO MEDIDA — a los 10 minutos la cifra seguía moviéndose (${previa} de ${enviadasYa} enviadas)`)
}

const EVIDENCIA = join(DIR_EVIDENCIA, 'borde-cuenta-real.md')

/** `--analitica <desde ISO> <enviadas>`: solo lectura, no crea nada; completa la evidencia de una corrida ya hecha. */
async function analiticaAparte(c: Cuenta, desdeIso?: string, n?: string): Promise<void> {
  const desde = new Date(desdeIso ?? ''), enviadasYa = Number(n)
  if (Number.isNaN(desde.getTime()) || !Number.isInteger(enviadasYa)) throw new Error('uso: --analitica <desde ISO> <enviadas>')
  // La analítica es lo último de la evidencia: se reemplaza desde ahí, y correrlo dos veces no la duplica.
  const previa = readFileSync(EVIDENCIA, 'utf8').replace(/\nAnalítica de Cloudflare[\s\S]*$/, '\n')
  await analitica(c, desde, enviadasYa)
  di(`(Pedida aparte con \`--analitica\` el ${new Date().toISOString().slice(0, 16)} UTC, sobre la ventana de esta corrida desde ${desde.toISOString().slice(0, 16)}; no se creó nada.)`)
  writeFileSync(EVIDENCIA, `${previa.trimEnd()}\n${out.join('\n')}\n`)
}

async function principal(): Promise<void> {
  cuenta = await conoceCuenta(leeToken())
  const c = cuenta
  if (process.argv.includes('--borra')) {
    const f = await borraTodo(c)
    return console.log(f.length ? `✗ quedan: ${f.join(' · ')}` : `limpio; en la cuenta quedan de la medición: ${(await quedanDeMedida(c)).length}`)
  }
  const iA = process.argv.indexOf('--analitica')
  if (iA > 0) return analiticaAparte(c, process.argv[iA + 1], process.argv[iA + 2])
  await exigeCuentaVacia(c)
  const sub = await subdominio(c)
  const desde = new Date()
  di(`# El borde en una cuenta real de Cloudflare (§8.6, fase 14 del PRP-020)\n\nMedido el ${desde.toISOString().slice(0, 16)} UTC desde la máquina del laboratorio, con wrangler 4.143.1, cuenta nueva (plan gratuito, declarado por el laboratorio), jurisdicción \`${JURISDICCION}\` en D1, R2 y Durable Objects, y solo tenants sintéticos. El token caduca: ${c.caduca ?? 'sin fecha'}.\n`)
  let error: unknown
  let limpio = false
  let conR2 = false
  try {
    const ids = await creaBases(c)
    conR2 = await creaR2(c)
    const url = await despliega(c, ids, conR2, sub)
    await latencias(url)
    await comprobaciones(url, conR2)
    await mismasRespuestas(url)
    await unidades(c, ids)
  } catch (e) { error = e; di(`\n✗ La medición se cortó: ${(e as Error).message}`) } finally {
    const fallos = await borraTodo(c)
    const quedan = await quedanDeMedida(c).catch(() => ['(no se pudo listar)'])
    limpio = !fallos.length && !quedan.length
    di(!limpio ? `\n✗ NO QUEDÓ LIMPIO: ${[...fallos, ...quedan].join(' · ')} — corre con --borra` : `\nBorrado al terminar: el Worker y las tres D1${conR2 ? ', y el almacén R2 con su objeto' : ''}; en la cuenta no queda nada de la medición (preguntado a Cloudflare).`)
  }
  if (!error) await analitica(c, desde)
  mkdirSync(DIR_EVIDENCIA, { recursive: true })
  writeFileSync(EVIDENCIA, `${out.join('\n')}\n`)
  if (error || !limpio) process.exitCode = 1
}

await principal()
