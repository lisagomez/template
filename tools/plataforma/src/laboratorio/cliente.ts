/** Un cliente OAuth 2.1 + MCP del laboratorio: el flujo completo contra el IdP (código + PKCE, o credenciales). */
import { createHash, randomBytes } from 'node:crypto'
import { EMISOR_IDP } from './idp-llaves.js'

const REDIRECT = 'http://127.0.0.1:7499/callback'

/** Código + PKCE como lo haría un agente del cliente: authorize → elige usuario → código → token para `recurso`. */
export async function tokenDe(usuario: string, recurso: string): Promise<string> {
  const verificador = randomBytes(32).toString('base64url')
  const q = { response_type: 'code', client_id: 'cli-mcp', redirect_uri: REDIRECT, state: randomBytes(8).toString('hex'), code_challenge: createHash('sha256').update(verificador).digest('base64url'), code_challenge_method: 'S256', resource: recurso }
  const r = await fetch(`${EMISOR_IDP}/authorize`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...q, usuario }), redirect: 'manual' })
  const code = new URL(r.headers.get('location') ?? 'http://x/').searchParams.get('code')
  if (!code) throw new Error(`el IdP no dio código: ${r.status}`)
  const t = await fetch(`${EMISOR_IDP}/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT, client_id: 'cli-mcp', code_verifier: verificador }) })
  const j = (await t.json()) as { access_token?: string; error?: string }
  if (!j.access_token) throw new Error(`token: ${j.error}`)
  return j.access_token
}

export async function tokenDeAgente(id: string, secreto: string, recurso: string): Promise<{ estado: number; token: string | null }> {
  const t = await fetch(`${EMISOR_IDP}/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secreto, resource: recurso }) })
  return { estado: t.status, token: ((await t.json()) as { access_token?: string }).access_token ?? null }
}

export interface Respuesta { readonly estado: number; readonly cuerpo: Record<string, unknown>; readonly autenticar: string | null }

export async function mcp(url: string, token: string | null, metodo: string, params: Record<string, unknown> = {}, cab: Record<string, string> = {}): Promise<Respuesta> {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...cab }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: metodo, params }) })
  return { estado: r.status, cuerpo: (await r.json().catch(() => ({}))) as Record<string, unknown>, autenticar: r.headers.get('www-authenticate') }
}

export const herramientas = (r: Respuesta) => ((r.cuerpo['result'] as { tools?: { name: string }[] } | undefined)?.tools ?? []).map((t) => t.name)
export const textoDe = (r: Respuesta) => ((r.cuerpo['result'] as { content?: { text: string }[] } | undefined)?.content?.[0]?.text ?? JSON.stringify(r.cuerpo['error'] ?? r.cuerpo))
