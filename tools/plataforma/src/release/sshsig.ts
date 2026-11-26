/**
 * Verificar una firma SSH (formato SSHSIG de OpenSSH, `ssh-keygen -Y sign`) en Node puro: el tenant no necesita
 * `ssh-keygen` para comprobar un release, y la verificación es la misma en su red, en la pool o en la prueba.
 *
 * Formato (OpenSSH PROTOCOL.sshsig): "SSHSIG" · uint32 versión · string llave · string namespace · string reservado ·
 * string hash · string firma. Lo firmado: "SSHSIG" · string namespace · string reservado · string hash · string H(m).
 * Solo ed25519: el ancla del laboratorio no autoriza otro tipo de llave.
 */
import { createHash, createPublicKey, verify } from 'node:crypto'
import { readFileSync } from 'node:fs'

class Lector {
  private i = 0
  private readonly b: Buffer
  constructor(b: Buffer) { this.b = b }
  bytes(n: number): Buffer { const r = this.b.subarray(this.i, this.i + n); if (r.length !== n) throw new Error('firma truncada'); this.i += n; return r }
  u32(): number { return this.bytes(4).readUInt32BE(0) }
  str(): Buffer { return this.bytes(this.u32()) }
  fin(): boolean { return this.i === this.b.length }
}

const cadena = (b: Buffer | string) => { const x = Buffer.isBuffer(b) ? b : Buffer.from(b); const l = Buffer.alloc(4); l.writeUInt32BE(x.length); return Buffer.concat([l, x]) }

export interface Firmante { readonly principal: string; readonly namespaces: readonly string[] | null; readonly llave: Buffer }

/** Lee un `allowed_signers`: `principal [namespaces="a,b"] ssh-ed25519 <base64>`. Las líneas de otro tipo se ignoran. */
export function leeAncla(texto: string): Firmante[] {
  const out: Firmante[] = []
  for (const linea of texto.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))) {
    const m = linea.match(/^(\S+)\s+(?:(namespaces="([^"]*)")\s+)?(ssh-ed25519)\s+(\S+)/)
    if (!m) continue
    out.push({ principal: m[1]!, namespaces: m[3] ? m[3].split(',') : null, llave: Buffer.from(m[5]!, 'base64') })
  }
  return out
}

export type ResultadoFirma = { ok: true; principal: string } | { ok: false; motivo: string }

/** ¿`armadura` es una firma válida de `mensaje` en `namespace`, hecha por una llave del ancla? */
export function verificaSshsig(mensaje: Buffer, armadura: string, ancla: readonly Firmante[], namespace: string): ResultadoFirma {
  let r: Lector
  try {
    const b64 = armadura.replace(/-----(BEGIN|END) SSH SIGNATURE-----/g, '').replace(/\s+/g, '')
    r = new Lector(Buffer.from(b64, 'base64'))
    if (r.bytes(6).toString() !== 'SSHSIG' || r.u32() !== 1) return { ok: false, motivo: 'no es una firma SSHSIG v1' }
  } catch { return { ok: false, motivo: 'firma ilegible' } }
  const llave = r.str(); const ns = r.str().toString(); const reservado = r.str(); const hash = r.str().toString(); const firma = new Lector(r.str())
  if (ns !== namespace) return { ok: false, motivo: `namespace «${ns}» ≠ «${namespace}»` }
  if (hash !== 'sha512' && hash !== 'sha256') return { ok: false, motivo: `hash ${hash} no admitido` }
  const firmante = ancla.find((f) => f.llave.equals(llave))
  if (!firmante) return { ok: false, motivo: 'la llave que firmó no está en el ancla' }
  if (firmante.namespaces && !firmante.namespaces.includes(namespace)) return { ok: false, motivo: `el ancla no autoriza a ${firmante.principal} en ${namespace}` }
  const tipo = firma.str().toString(); const crudo = firma.str()
  const llaveLector = new Lector(llave); const tipoLlave = llaveLector.str().toString(); const pk = llaveLector.str()
  if (tipo !== 'ssh-ed25519' || tipoLlave !== 'ssh-ed25519' || pk.length !== 32) return { ok: false, motivo: 'solo ed25519' }
  const firmado = Buffer.concat([Buffer.from('SSHSIG'), cadena(namespace), cadena(reservado), cadena(hash), cadena(createHash(hash).update(mensaje).digest())])
  const publica = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: pk.toString('base64url') }, format: 'jwk' })
  return verify(null, firmado, publica, crudo) ? { ok: true, principal: firmante.principal } : { ok: false, motivo: 'la firma no corresponde al contenido' }
}

export const huellaArchivo = (ruta: string) => createHash('sha256').update(readFileSync(ruta)).digest('hex')
