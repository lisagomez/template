/**
 * El departamento `evolucion-paquete` del trío (spec 022, RF-8): la regla de tres, en el inquilino del laboratorio.
 * Una solicitud trae una clave de equivalencia; su `avanza`, sin modelo:
 *
 *   clave mal formada, u otro inquilino      rechazo
 *   menos de 3 clientes en el conteo central rechazo: la regla de tres no se cumple (el conteo solo da un número)
 *   menos de 3 capas dan evidencia anonimizada rechazo: una capa que no anonimiza no cuenta (C4 de la spec)
 *   lo demás                                 una tarea con las evidencias, con un solo intento
 *
 * El motor arma la propuesta con `armaPropuesta`, determinista, y la escribe en `propuesta.json`. Solo importa TIPOS
 * del trío.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Departamento, Motor, PasoDepartamento, Solicitud } from '../../../../trio/dist/index.js'
import { RE_HUELLA } from '../nucleo/esquemas.js'
import { armaPropuesta, esquemaEvidencia, type Evidencia } from '../nucleo/paquete.js'

export const DEPARTAMENTO_PAQUETE = 'evolucion-paquete'
export const ARCHIVO_PROPUESTA = 'propuesta.json'
export const INQUILINO_LABORATORIO = 'laboratorio'
export const MINIMO_CLIENTES = 3

/** De dónde sale la regla de tres: el conteo central y las capas que el laboratorio puede consultar. */
export interface FuentesPaquete {
  /** La función de solo conteos de la plataforma (`clientesConCapsula`). */
  cuentaClientes(clave: string): Promise<number>
  /** Cada capa da su evidencia anonimizada para una clave, o `null`. Una que falla cuenta como `null`. */
  readonly capas: readonly ((clave: string) => Promise<Evidencia | null>)[]
}

/** Las evidencias de las capas, una por cliente: las que no validan o se repiten no cuentan. */
export async function reuneEvidencias(f: FuentesPaquete, clave: string): Promise<Evidencia[]> {
  const dadas = await Promise.all(f.capas.map((capa) => capa(clave).catch(() => null)))
  const porCliente = new Map<string, Evidencia>()
  for (const d of dadas) {
    const r = esquemaEvidencia.safeParse(d)
    if (r.success && r.data.clave === clave && !porCliente.has(r.data.cliente)) porCliente.set(r.data.cliente, r.data)
  }
  return [...porCliente.values()]
}

const rechazo = (motivo: string): PasoDepartamento => ({ tipo: 'rechazo', motivo })

export function departamentoPaquete(f: FuentesPaquete): Departamento {
  return {
    nombre: DEPARTAMENTO_PAQUETE,
    async avanza(s: Solicitud, entrada: Record<string, unknown>): Promise<PasoDepartamento> {
      const clave = entrada['clave']
      if (typeof clave !== 'string' || !RE_HUELLA.test(clave)) return rechazo('clave inválida: sha256:<64 hex>')
      if (s.inquilino !== INQUILINO_LABORATORIO) return rechazo('la regla de tres es del laboratorio')
      const n = await f.cuentaClientes(clave)
      if (n < MINIMO_CLIENTES) return rechazo(`RF-8: ${n} clientes tienen verificada esta cápsula; hacen falta ${MINIMO_CLIENTES}`)
      const evidencias = await reuneEvidencias(f, clave)
      if (evidencias.length < MINIMO_CLIENTES) {
        return rechazo(`RF-8 y C4: ${evidencias.length} capas dieron su evidencia anonimizada; hacen falta ${MINIMO_CLIENTES}. Una capa que no anonimiza no cuenta`)
      }
      return {
        tipo: 'tareas', fase: 'en_revision', datos: { clave, clientes: evidencias.length },
        tareas: [{
          objetivo: `Propuesta de gene del paquete para la clave ${clave.slice(0, 19)}…`,
          contexto: { clave, evidencias },
          criterios_aceptacion: [
            `${ARCHIVO_PROPUESTA} es la que arman las evidencias que dan las capas, y su gene está firmado`,
            'sin código ni datos personales; tres clientes distintos; no cambia ninguna respuesta esperada del set',
          ],
          limites: { intentos_max: 1 },
        }],
      }
    },
  }
}

export function motorPaquete(): Motor {
  return {
    nombre: 'evolucion-paquete-determinista',
    async corre({ tarea, dir }) {
      const evidencias = (tarea.contexto['evidencias'] as unknown[]).map((e) => esquemaEvidencia.parse(e))
      const p = armaPropuesta(String(tarea.contexto['clave']), evidencias)
      writeFileSync(join(dir, ARCHIVO_PROPUESTA), `${JSON.stringify(p, null, 2)}\n`)
      return { artefactos: { clave: p.clave, aplicaciones: p.aplicaciones.length }, notas: 'la propuesta armada con las evidencias, sin modelo' }
    },
  }
}
