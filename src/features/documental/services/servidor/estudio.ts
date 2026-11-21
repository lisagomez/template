/**
 * El almacén del estudio (fuera del repo) y el lanzamiento del trabajador: un proceso de Node por encargo, separado
 * del servidor web, para que un render de minutos no viva dentro de una petición.
 */
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { creaAlmacen, type Almacen } from '../../../../../tools/documental/dist/node/almacen.js'

let almacen: Almacen | null = null

export function almacenDocumental(): Almacen {
  almacen ??= creaAlmacen(join(/*turbopackIgnore: true*/ process.env.DOCUMENTAL_CARPETA || join(homedir(), '.documental'), 'a2a'))
  return almacen
}

/** El trabajador corre aparte (detached) y escribe su progreso en el almacén; la petición A2A no lo espera. */
export function lanzaTrabajador(id: string): void {
  // Las pruebas de la superficie no lanzan un trabajador real: produciría (y gastaría) de verdad.
  if (process.env.DOCUMENTAL_SIN_TRABAJADOR === '1') return
  const guion = join(/*turbopackIgnore: true*/ process.cwd(), 'scripts', 'documental', 'trabajador.ts')
  const p = spawn(process.execPath, [/*turbopackIgnore: true*/ guion, id], { cwd: process.cwd(), detached: true, stdio: 'ignore', env: process.env })
  p.unref()
}

export function detieneTrabajador(id: string): void {
  try {
    const pid = Number(readFileSync(join(/*turbopackIgnore: true*/ almacenDocumental().base, 'tareas', `${id}.pid`), 'utf8'))
    if (pid > 0) process.kill(pid, 'SIGTERM')
  } catch { /* ya terminó o no arrancó */ }
}
