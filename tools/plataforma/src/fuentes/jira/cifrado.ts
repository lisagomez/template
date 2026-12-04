/**
 * Spec 021, D-7 y RF-4: el refresh token de Atlassian de cada tenant se guarda cifrado con AES-256-GCM. La llave vive
 * fuera de la base y del repo, y llega inyectada: este módulo no lee archivos ni entorno.
 *
 * El sobre es `v1.<huella de la llave>.<iv>.<etiqueta>.<cifrado>`, en base64url. La huella (16 hex del sha256 de la
 * llave) solo sirve para decir «esta no es la llave que lo cifró» sin probar a ciegas; no protege nada por sí misma.
 * Lo que protege es la etiqueta del GCM, que además va atada al tenant por los datos asociados: el sobre de un tenant,
 * copiado en la fila de otro, no abre.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

export const LARGO_LLAVE = 32
const VERSION = 'v1'
const ALGORITMO = 'aes-256-gcm'

/** El sobre no abre. El mensaje nunca lleva el sobre ni nada de lo que contiene. */
export class SobreNoAbre extends Error {
  constructor(motivo: string) {
    super(`El secreto de Jira no se pudo abrir: ${motivo}.`)
    this.name = 'SobreNoAbre'
  }
}

export const huellaLlave = (llave: Buffer): string => createHash('sha256').update(llave).digest('hex').slice(0, 16)
const asociados = (tenant: string): Buffer => Buffer.from(`t25-jira:${VERSION}:${tenant}`, 'utf8')

function exigeLlave(llave: Buffer): void {
  if (llave.length !== LARGO_LLAVE) throw new Error(`La llave de los secretos de Jira tiene que ser de ${LARGO_LLAVE} bytes.`)
}

export function cifra(llave: Buffer, tenant: string, texto: string): string {
  exigeLlave(llave)
  const iv = randomBytes(12)
  const c = createCipheriv(ALGORITMO, llave, iv)
  c.setAAD(asociados(tenant))
  const cifrado = Buffer.concat([c.update(texto, 'utf8'), c.final()])
  return [VERSION, huellaLlave(llave), iv.toString('base64url'), c.getAuthTag().toString('base64url'), cifrado.toString('base64url')].join('.')
}

export function descifra(llave: Buffer, tenant: string, sobre: string): string {
  exigeLlave(llave)
  const partes = sobre.split('.')
  const [version, huella, iv, etiqueta, cifrado] = partes
  if (partes.length !== 5 || version !== VERSION || !huella || !iv || !etiqueta || !cifrado) throw new SobreNoAbre('el formato no es el esperado')
  if (huella !== huellaLlave(llave)) throw new SobreNoAbre('la llave no es la que lo cifró')
  try {
    const d = createDecipheriv(ALGORITMO, llave, Buffer.from(iv, 'base64url'), { authTagLength: 16 })
    d.setAAD(asociados(tenant))
    d.setAuthTag(Buffer.from(etiqueta, 'base64url'))
    return Buffer.concat([d.update(Buffer.from(cifrado, 'base64url')), d.final()]).toString('utf8')
  } catch {
    throw new SobreNoAbre('no es de este tenant, o se alteró')
  }
}
