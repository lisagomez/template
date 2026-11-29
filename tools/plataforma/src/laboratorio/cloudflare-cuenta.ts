/**
 * La cuenta REAL de Cloudflare donde el laboratorio mide el borde (fase 14 del PRP-020), solo con datos sintéticos.
 * El token vive en `<llaves>/cloudflare/token` (0600, fuera del repo) y no se imprime nunca: todo lo que sale a
 * pantalla o a la evidencia pasa por `enmascara`. Solo se borra lo que este guion creó y anotó en
 * `<llaves>/cloudflare/creados.json`, y siempre con el prefijo `t25-medida-`.
 */
import { execFile } from 'node:child_process'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { DIR_BORDE } from '../borde/index.js'
import { DIR_LLAVES } from './llaves.js'

const corre = promisify(execFile)
const ANSI = /\u001b\[[0-9;]*m/g
const API = 'https://api.cloudflare.com/client/v4'
export const PREFIJO = 't25-medida-'
export const JURISDICCION = 'us'
const DIR_CF = join(DIR_LLAVES, 'cloudflare')
const CREADOS = join(DIR_CF, 'creados.json')

export interface Cuenta { token: string; id: string; caduca: string | null }
export interface Creados { worker: string[]; d1: string[]; r2: string[]; objetos: string[] }

/** El token del laboratorio: tiene que existir y no ser legible por nadie más (0600). */
export function leeToken(): string {
  const ruta = join(DIR_CF, 'token')
  if (!existsSync(ruta)) throw new Error('falta el token de Cloudflare: guárdalo con `read -rsp` (no por el chat)')
  if ((statSync(ruta).mode & 0o077) !== 0) throw new Error('el token de Cloudflare es legible por otros: chmod 600')
  const t = readFileSync(ruta, 'utf8').trim()
  if (t.length < 20) throw new Error(`el token de Cloudflare parece incompleto (${t.length} car.)`)
  return t
}

/** Quita lo que identifica a la cuenta o la abre: el token, ids de 32 hex, uuids, correos, el subdominio y la carpeta personal. */
export function enmascara(texto: string, c?: Pick<Cuenta, 'token'>): string {
  let s = c ? texto.split(c.token).join('<token>') : texto
  s = s.split(homedir()).join('~')
  s = s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g, '<correo>')
  s = s.replace(/\b([0-9a-f]{4})[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g, '$1…')
  s = s.replace(/\b([0-9a-f]{4})[0-9a-f]{28}\b/g, '$1…')
  return s.replace(/(https:\/\/[a-z0-9-]+)\.[a-z0-9-]+\.workers\.dev/g, '$1.<subdominio>.workers.dev')
}

export async function api<T>(c: Pick<Cuenta, 'token'>, ruta: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`${API}${ruta}`, { ...init, headers: { authorization: `Bearer ${c.token}`, 'content-type': 'application/json', ...init.headers } })
  const j = (await r.json().catch(() => ({}))) as { success?: boolean; result?: T; errors?: { code: number; message: string }[] }
  if (!r.ok || j.success === false) throw new Error(enmascara(`Cloudflare ${ruta.replace(/accounts\/[^/]+/, 'accounts/<cuenta>')} → HTTP ${r.status}: ${(j.errors ?? []).map((e) => `${e.code} ${e.message}`).join('; ')}`, c))
  return j.result as T
}

/** Comprueba el token y saca la cuenta: el token tiene que alcanzar UNA sola cuenta, la nueva. */
export async function conoceCuenta(token: string): Promise<Cuenta> {
  const v = await api<{ status: string; expires_on?: string }>({ token }, '/user/tokens/verify')
  if (v.status !== 'active') throw new Error(`el token no está activo (${v.status})`)
  const cuentas = await api<{ id: string }[]>({ token }, '/accounts')
  if (cuentas.length !== 1) throw new Error(`el token alcanza ${cuentas.length} cuentas: tiene que ser solo la nueva`)
  return { token, id: cuentas[0]!.id, caduca: v.expires_on ?? null }
}

/**
 * La guarda contra la cuenta equivocada: si hay un Worker o una D1 que no son de esta medición, no es la cuenta
 * nueva (la de la mesa del experto tiene su Worker), y no se crea nada.
 */
export async function exigeCuentaVacia(c: Cuenta): Promise<void> {
  const scripts = await api<{ id: string }[]>(c, `/accounts/${c.id}/workers/scripts`)
  const bases = await api<{ name: string }[]>(c, `/accounts/${c.id}/d1/database`)
  const ajenos = [...scripts.map((s) => s.id), ...bases.map((b) => b.name)].filter((n) => !n.startsWith(PREFIJO))
  if (ajenos.length > 0) throw new Error(`la cuenta no está vacía (${ajenos.length} recursos ajenos a la medición): no parece la cuenta nueva, no creo nada`)
}

export async function subdominio(c: Cuenta): Promise<string> {
  const r = await api<{ subdomain?: string }>(c, `/accounts/${c.id}/workers/subdomain`).catch(() => ({ subdomain: undefined }))
  if (!r.subdomain) throw new Error('la cuenta no tiene subdominio workers.dev: abre Workers & Pages una vez en el panel')
  return r.subdomain
}

/** El wrangler pineado del borde, con el token por entorno: la sesión OAuth de la otra cuenta no se usa ni se toca. */
export async function wrangler(c: Cuenta, args: string[], cwd = DIR_BORDE): Promise<string> {
  const env = { ...process.env, CLOUDFLARE_API_TOKEN: c.token, CLOUDFLARE_ACCOUNT_ID: c.id, WRANGLER_SEND_METRICS: 'false', CI: '1' }
  try {
    const { stdout } = await corre(join(DIR_BORDE, 'node_modules', '.bin', 'wrangler'), args, { cwd, env, maxBuffer: 32 << 20 })
    return stdout
  } catch (e) {
    const x = e as { stderr?: string; stdout?: string; message: string }
    // Sin colores ANSI ni la ruta de su log, que entraría a la evidencia (medido el 2026-11-28).
    const lineas = (x.stderr || x.stdout || x.message).replace(ANSI, '').split('\n').map((l) => l.trim()).filter((l) => l && !/Logs were written|If you think this is a bug/.test(l))
    throw new Error(enmascara(`wrangler ${args[0]} ${args[1] ?? ''}: ${lineas.slice(-4).join(' | ')}`, c))
  }
}

export function leeCreados(): Creados {
  const vacio: Creados = { worker: [], d1: [], r2: [], objetos: [] }
  return existsSync(CREADOS) ? { ...vacio, ...(JSON.parse(readFileSync(CREADOS, 'utf8')) as Partial<Creados>) } : vacio
}

/** Se anota ANTES de seguir: si el guion cae a medias, `--borra` sabe qué quedó arriba. */
export function anota(tipo: keyof Creados, nombre: string, quita = false): void {
  const c = leeCreados()
  c[tipo] = quita ? c[tipo].filter((n) => n !== nombre) : [...new Set([...c[tipo], nombre])]
  writeFileSync(CREADOS, JSON.stringify(c, null, 2), { mode: 0o600 })
}

/** Lo que queda en la cuenta con el prefijo de la medición, preguntado a Cloudflare (no a la anotación). */
export async function quedanDeMedida(c: Cuenta): Promise<string[]> {
  const scripts = await api<{ id: string }[]>(c, `/accounts/${c.id}/workers/scripts`)
  const bases = await api<{ name: string }[]>(c, `/accounts/${c.id}/d1/database`)
  const r2 = await api<{ buckets?: { name: string }[] }>(c, `/accounts/${c.id}/r2/buckets`, { headers: { 'cf-r2-jurisdiction': JURISDICCION } }).catch(() => ({ buckets: [] }))
  return [...scripts.map((s) => s.id), ...bases.map((b) => b.name), ...(r2.buckets ?? []).map((b) => b.name)].filter((n) => n.startsWith(PREFIJO))
}

/**
 * El Worker se borra por la API y no con `wrangler delete`: ese, después de borrar el script, lista los KV de la
 * cuenta, el token no tiene ese permiso y sale con error aunque el Worker ya no exista (medido el 2026-11-28).
 * `force` se lleva su Durable Object; un 404 es que ya no está.
 */
async function borraWorker(c: Cuenta, nombre: string): Promise<void> {
  const r = await fetch(`${API}/accounts/${c.id}/workers/scripts/${encodeURIComponent(nombre)}?force=true`, { method: 'DELETE', headers: { authorization: `Bearer ${c.token}` } })
  if (!r.ok && r.status !== 404) throw new Error(enmascara(`borrar el Worker ${nombre} → HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`, c))
}

/** Borra solo lo anotado y con el prefijo; devuelve lo que no pudo borrar (vacío = limpio). */
export async function borraTodo(c: Cuenta): Promise<string[]> {
  const fallos: string[] = []
  const intenta = async (tipo: keyof Creados, nombre: string, borra: () => Promise<unknown>) => {
    // Un objeto se anota como `<bucket>/<clave>`: también empieza por el prefijo.
    if (!nombre.startsWith(PREFIJO)) return fallos.push(`${nombre}: sin el prefijo, no lo toco`)
    try { await borra(); anota(tipo, nombre, true) } catch (e) { fallos.push((e as Error).message) }
  }
  const creados = leeCreados()
  for (const w of creados.worker) await intenta('worker', w, () => borraWorker(c, w))
  for (const o of creados.objetos) await intenta('objetos', o, () => wrangler(c, ['r2', 'object', 'delete', o, '--remote', '-J', JURISDICCION]))
  for (const b of creados.r2) await intenta('r2', b, () => wrangler(c, ['r2', 'bucket', 'delete', b, '-J', JURISDICCION]))
  for (const d of creados.d1) await intenta('d1', d, () => wrangler(c, ['d1', 'delete', d, '-y']))
  return fallos
}

export interface GrupoWorker { sum: { requests: number; errors: number }; quantiles: { cpuTimeP50: number; cpuTimeP99: number }; avg: { sampleInterval: number } }
export interface ResumenWorkers { req: number; err: number; p50: number; p99: number; grupos: number; muestreo: [number, number]; listo: boolean }

/**
 * La analítica de Workers MUESTREA (`sampleInterval` 1.3–5.7 medido el 2026-11-28): su total es una estimación y
 * puede quedar debajo de lo enviado (contó 405 de 410). Está lista cuando alcanza lo enviado o cuando deja de
 * moverse entre dos consultas (y no en cero); esperar a que cuente todo no termina nunca. Sin dimensiones Cloudflare
 * da UN grupo, de toda la ventana; si da varios, sus cuantiles no se combinan y se da el peor, que acota por arriba
 * (en µs, como los da Cloudflare).
 */
export function resumeWorkers(g: GrupoWorker[], enviadas: number, previa: number): ResumenWorkers {
  const req = g.reduce((s, x) => s + x.sum.requests, 0)
  const intervalos = g.map((x) => x.avg.sampleInterval)
  return {
    req, err: g.reduce((s, x) => s + x.sum.errors, 0), grupos: g.length,
    p50: Math.max(0, ...g.map((x) => x.quantiles.cpuTimeP50)), p99: Math.max(0, ...g.map((x) => x.quantiles.cpuTimeP99)),
    muestreo: [Math.min(...intervalos), Math.max(...intervalos)], listo: req > 0 && (req >= enviadas || req === previa),
  }
}
