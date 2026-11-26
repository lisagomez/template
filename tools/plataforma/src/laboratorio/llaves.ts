/**
 * Las llaves del laboratorio, FUERA del repo (`~/.config/t25-plataforma/`): la de releases y una ajena para los
 * sabotajes. El ancla (`firmas-permitidas`) autoriza solo la de releases y solo en sus dos namespaces. La privada nunca
 * se imprime ni entra a git; quién firma los releases de verdad lo decide el laboratorio (CDC).
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const DIR_LLAVES = process.env['T25_LLAVES'] ?? join(homedir(), '.config', 't25-plataforma')
export const LLAVE_RELEASE = join(DIR_LLAVES, 'llaves', 'release_ed25519')
export const LLAVE_AJENA = join(DIR_LLAVES, 'llaves', 'ajena_ed25519')
export const ANCLA = join(DIR_LLAVES, 'firmas-permitidas')
export const PRINCIPAL = 'release@t25-lab'

function genera(ruta: string, comentario: string): void {
  if (existsSync(ruta)) return
  mkdirSync(join(DIR_LLAVES, 'llaves'), { recursive: true, mode: 0o700 })
  const r = spawnSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-C', comentario, '-f', ruta], { encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`ssh-keygen falló: ${r.stderr}`)
}

/** Crea las llaves si faltan y el ancla con la de releases. Devuelve el sha256 del ancla (lo que fija el tenant). */
export function aseguraLlaves(): { ancla: string } {
  genera(LLAVE_RELEASE, PRINCIPAL)
  genera(LLAVE_AJENA, 'ajena@sabotaje')
  if (!existsSync(ANCLA)) {
    const pub = readFileSync(`${LLAVE_RELEASE}.pub`, 'utf8').trim().split(/\s+/)
    writeFileSync(ANCLA, `# Ancla de firmas de releases del laboratorio de la plataforma t25. Fuera del repo; no se edita para que algo pase.\n${PRINCIPAL} namespaces="t25-release,t25-canal" ${pub[0]} ${pub[1]}\n`, { mode: 0o600 })
  }
  return { ancla: ANCLA }
}

/** Firma un archivo con `ssh-keygen -Y sign` y deja `<archivo>.sig`. */
export function firma(archivo: string, namespace: string, llave = LLAVE_RELEASE): void {
  const r = spawnSync('ssh-keygen', ['-q', '-Y', 'sign', '-f', llave, '-n', namespace, archivo], { encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`firma falló: ${r.stderr}`)
}

/** La verificación de OpenSSH (la de referencia): para probar que la de Node dice lo mismo. */
export function verificaConOpenssh(archivo: string, namespace: string, ancla = ANCLA): boolean {
  const r = spawnSync('ssh-keygen', ['-Y', 'verify', '-f', ancla, '-I', PRINCIPAL, '-n', namespace, '-s', `${archivo}.sig`], { input: readFileSync(archivo), encoding: 'utf8' })
  return r.status === 0
}
