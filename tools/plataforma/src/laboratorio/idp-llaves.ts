/** Las llaves del IdP sintético del laboratorio: fuera del repo (`<lab>/idp/llaves.json`, 0600). */
import { createPrivateKey, createPublicKey } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aJwk, creaLlaves, type ParLlaves } from '../control/tokens.js'
import { DIR_LAB } from './tenants.js'

export const EMISOR_IDP = 'http://127.0.0.1:7401'
const RUTA = join(DIR_LAB, 'idp', 'llaves.json')

export function llavesIdp(): ParLlaves {
  if (!existsSync(RUTA)) {
    const l = creaLlaves('idp-lab-1')
    mkdirSync(join(DIR_LAB, 'idp'), { recursive: true, mode: 0o700 })
    writeFileSync(RUTA, JSON.stringify({ kid: l.kid, privada: l.privada.export({ format: 'jwk' }) }), { mode: 0o600 })
  }
  const g = JSON.parse(readFileSync(RUTA, 'utf8')) as { kid: string; privada: Record<string, unknown> }
  const privada = createPrivateKey({ key: g.privada as never, format: 'jwk' })
  return { kid: g.kid, privada, publica: createPublicKey(privada) }
}

export const jwkPublica = (): Record<string, unknown> => aJwk(llavesIdp())
