/**
 * El motor del departamento `evolucion`: determinista. Escribe en el workspace la cápsula que le llegó en la tarea, y
 * nada más. Otro intento daría los mismos bytes, por eso la tarea lleva `intentos_max: 1`. Un motor con modelo pediría
 * prompt, CDC y clase de ruteo (C8): queda fuera de esta iteración.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Motor } from '../../../../trio/dist/index.js'
import { esquemaCapsula } from '../nucleo/esquemas.js'
import { ARCHIVO_CAPSULA } from './departamento.js'

export function motorEvolucion(): Motor {
  return {
    nombre: 'evolucion-determinista',
    async corre({ tarea, dir }) {
      const c = esquemaCapsula.parse(tarea.contexto['capsula'])
      writeFileSync(join(dir, ARCHIVO_CAPSULA), `${JSON.stringify(c, null, 2)}\n`)
      return { artefactos: { capsula: c.id }, notas: 'el gene lleno con los parámetros de la cápsula, sin modelo' }
    },
  }
}
