/**
 * Tokens de la plataforma: JWT ES256 con `node:crypto`, sin dependencias. Un token dice QUIÉN (sub), DE QUÉ TENANT
 * (tenant), EN QUÉ CELDA (celda), CON QUÉ ROLES y PARA QUÉ SERVIDOR (aud). Verificar exige las cuatro cosas: firma de
 * una llave conocida, no caducado, emisor esperado y audiencia = el servidor que lo recibe (RFC 8707: un token
 * emitido para otro recurso no sirve aquí, aunque la firma sea buena).
 */
import { createPublicKey, generateKeyPairSync, randomUUID, sign, verify, type KeyObject } from 'node:crypto'

export type TipoSujeto = 'persona' | 'agente' | 'breakglass'

export interface ClaimsT25 {
  readonly iss: string
  readonly sub: string
  readonly aud: string
  readonly tenant: string
  /** La agencia da el tenant; el workspace dice QUÉ CLIENTE SUYO (RF-108). Ausente = el tenant mismo. */
  readonly workspace?: string
  readonly celda: string
  readonly roles: readonly string[]
  readonly tipo: TipoSujeto
  readonly jti: string
  readonly iat: number
  readonly exp: number
  readonly scope?: string
}

export interface ParLlaves { readonly kid: string; readonly privada: KeyObject; readonly publica: KeyObject }

export function creaLlaves(kid: string): ParLlaves {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  return { kid, privada: privateKey, publica: publicKey }
}

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')

export function firmaJwt(llaves: ParLlaves, claims: Omit<ClaimsT25, 'jti' | 'iat'> & { jti?: string; iat?: number }): string {
  const ahora = Math.floor(Date.now() / 1000)
  const cuerpo = `${b64({ alg: 'ES256', typ: 'JWT', kid: llaves.kid })}.${b64({ jti: randomUUID(), iat: ahora, ...claims })}`
  const firma = sign('sha256', Buffer.from(cuerpo), { key: llaves.privada, dsaEncoding: 'ieee-p1363' })
  return `${cuerpo}.${firma.toString('base64url')}`
}

export type MotivoRechazo = 'mal_formado' | 'llave_desconocida' | 'firma' | 'caducado' | 'emisor' | 'audiencia'
export type Verificacion = { ok: true; claims: ClaimsT25 } | { ok: false; motivo: MotivoRechazo }

export interface OpcionesVerifica {
  readonly llave: (kid: string) => KeyObject | null
  readonly emisor: string
  readonly audiencia: string
  readonly ahora?: number
}

function partes(token: string): { cabecera: { kid?: string; alg?: string }; claims: ClaimsT25; firmado: string; firma: Buffer } | null {
  const [h, c, f] = token.split('.')
  if (!h || !c || !f) return null
  try {
    const cabecera: unknown = JSON.parse(Buffer.from(h, 'base64url').toString())
    const claims: unknown = JSON.parse(Buffer.from(c, 'base64url').toString())
    // `null`, un número o una lista son JSON válido: un token así es mal formado (401), no un 500 (revisor, N16).
    const obj = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v)
    if (!obj(cabecera) || !obj(claims)) return null
    return { cabecera: cabecera as { kid?: string; alg?: string }, claims: claims as ClaimsT25, firmado: `${h}.${c}`, firma: Buffer.from(f, 'base64url') }
  } catch { return null }
}

export function verificaJwt(token: string, o: OpcionesVerifica): Verificacion {
  const p = partes(token)
  if (!p || p.cabecera.alg !== 'ES256') return { ok: false, motivo: 'mal_formado' }
  const llave = p.cabecera.kid ? o.llave(p.cabecera.kid) : null
  if (!llave) return { ok: false, motivo: 'llave_desconocida' }
  if (!verify('sha256', Buffer.from(p.firmado), { key: llave, dsaEncoding: 'ieee-p1363' }, p.firma)) return { ok: false, motivo: 'firma' }
  const ahora = o.ahora ?? Math.floor(Date.now() / 1000)
  if (typeof p.claims.exp !== 'number' || p.claims.exp <= ahora) return { ok: false, motivo: 'caducado' }
  if (p.claims.iss !== o.emisor) return { ok: false, motivo: 'emisor' }
  if (p.claims.aud !== o.audiencia) return { ok: false, motivo: 'audiencia' }
  return { ok: true, claims: p.claims }
}

/** La llave pública como JWK, para el `jwks_uri` del IdP. */
export function aJwk(l: ParLlaves): Record<string, unknown> {
  return { ...l.publica.export({ format: 'jwk' }), kid: l.kid, alg: 'ES256', use: 'sig' }
}

export const llaveDeJwk = (jwk: Record<string, unknown>): KeyObject => createPublicKey({ key: jwk as never, format: 'jwk' })
