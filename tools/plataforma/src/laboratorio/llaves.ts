/**
 * Las llaves del laboratorio, FUERA del repo (`~/.config/t25-plataforma/`): la de releases, una ajena para los
 * sabotajes y la que cifra los secretos de Jira (spec 021, D-7). El ancla (`firmas-permitidas`) autoriza solo la de
 * releases y solo en sus dos namespaces. Ninguna privada se imprime ni entra a git; quién firma los releases de verdad
 * lo decide el laboratorio (CDC).
 */
import { spawnSync } from 'node:child_process'
import { falloProceso } from '../base/proceso.js'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export const DIR_LLAVES = process.env['T25_LLAVES'] ?? join(homedir(), '.config', 't25-plataforma')
export const LLAVE_RELEASE = join(DIR_LLAVES, 'llaves', 'release_ed25519')
export const LLAVE_AJENA = join(DIR_LLAVES, 'llaves', 'ajena_ed25519')
export const ANCLA = join(DIR_LLAVES, 'firmas-permitidas')
export const LLAVE_SECRETOS_JIRA = join(DIR_LLAVES, 'llaves', 'secretos-jira.key')
export const PRINCIPAL = 'release@t25-lab'

function genera(ruta: string, comentario: string): void {
  if (existsSync(ruta)) return
  mkdirSync(join(DIR_LLAVES, 'llaves'), { recursive: true, mode: 0o700 })
  const r = spawnSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-C', comentario, '-f', ruta], { encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`ssh-keygen falló: ${falloProceso(r, 'ssh-keygen')}`)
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
  if (r.status !== 0) throw new Error(`firma falló: ${falloProceso(r, 'ssh-keygen')}`)
}

/** La verificación de OpenSSH (la de referencia): para probar que la de Node dice lo mismo. */
export function verificaConOpenssh(archivo: string, namespace: string, ancla = ANCLA): boolean {
  const r = spawnSync('ssh-keygen', ['-Y', 'verify', '-f', ancla, '-I', PRINCIPAL, '-n', namespace, '-s', `${archivo}.sig`], { input: readFileSync(archivo), encoding: 'utf8' })
  return r.status === 0
}

/**
 * La llave de los secretos de Jira (D-7): 32 bytes al azar en base64, fuera de la base y del repo, con permisos 0600.
 * Se crea si falta. Si el archivo lo puede leer alguien más que su dueño, no se usa: como hace ssh con sus llaves.
 */
export function llaveSecretosJira(ruta = LLAVE_SECRETOS_JIRA): Buffer {
  if (!existsSync(ruta)) {
    mkdirSync(dirname(ruta), { recursive: true, mode: 0o700 })
    writeFileSync(ruta, `${randomBytes(32).toString('base64')}\n`, { mode: 0o600, flag: 'wx' })
  }
  if ((statSync(ruta).mode & 0o077) !== 0) throw new Error(`${ruta} tiene permisos abiertos a otros usuarios: la llave de los secretos de Jira tiene que ser 0600.`)
  const llave = Buffer.from(readFileSync(ruta, 'utf8').trim(), 'base64')
  if (llave.length !== 32) throw new Error(`${ruta} no tiene una llave de 32 bytes.`)
  return llave
}
