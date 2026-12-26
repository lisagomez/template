/**
 * La declaración del índice de aplicaciones del LABORATORIO: el catálogo (qué aplicaciones y módulos existen) y qué
 * recibe cada tenant sintético.
 *
 * Por qué vive aquí y no en dos sitios: el índice de verdad está en el plano de control (`t25.indice`), pero el
 * preflight corre EN EL TENANT, que en su red no alcanza esa base — necesita una instantánea declarada, igual que el
 * ancla y las doradas. Dos copias se desincronizan en silencio, así que las dos salen de ESTA constante: `alta` escribe
 * la instantánea del tenant y la siembra del plano de control lee lo mismo. `pruebas/indice.ts` lo comprueba.
 *
 * Los dos módulos marcados exigen la aprobación del admin del tenant para encenderse (RF-65): `sincroniza_fuera` saca
 * datos del perímetro y `agente_tablero` actúa sin una persona. Aquí van DECLARADOS, no encendidos.
 */
import type { Aplicacion, Modulo } from '../control/indice.js'

export const APLICACIONES_LAB: readonly Aplicacion[] = [
  { id: 'oraculo', nombre: 'Oráculo Empresarial' },
  // El Estudio lee el paquete semántico (`abreRuntime` le pasa el puerto de `abrePuerto(estudio, semantica, …)`); el
  // Oráculo va contra su propio almacén SQLite. Por eso un cambio de la capa TOCA al Estudio y al Oráculo no (RF-66).
  { id: 'estudio', nombre: 'Estudio de dashboards', usaSemantica: true },
]

export const MODULOS_LAB: readonly Modulo[] = [
  { aplicacion: 'oraculo', id: 'preguntar', nombre: 'Preguntar a la empresa' },
  { aplicacion: 'oraculo', id: 'radiografia', nombre: 'Radiografía de la empresa' },
  { aplicacion: 'oraculo', id: 'sincroniza_fuera', nombre: 'Sincronizar fuera del perímetro', sacaDatos: true },
  { aplicacion: 'estudio', id: 'tableros', nombre: 'Tableros y sus versiones' },
  { aplicacion: 'estudio', id: 'metricas', nombre: 'Catálogo de métricas' },
  { aplicacion: 'estudio', id: 'agente_tablero', nombre: 'Agente de tableros', sinPersona: true },
]

export interface AplicacionDelTenant {
  readonly aplicacion: string
  readonly alcance: string
  /** Solo los módulos ENCENDIDOS. Lo que no se nombra aquí está apagado: el defecto es apagado. */
  readonly encendidos: readonly string[]
}

/** Qué recibe cada tenant sintético. Las diferencias entre clientes viven AQUÍ, no en el release (RF-64). */
export const INDICE_LAB: Readonly<Record<string, readonly AplicacionDelTenant[]>> = {
  't-golfo': [
    { aplicacion: 'oraculo', alcance: 'toda la empresa', encendidos: ['preguntar', 'radiografia'] },
    { aplicacion: 'estudio', alcance: 'dirección y analistas', encendidos: ['tableros', 'metricas'] },
  ],
  't-centro': [
    { aplicacion: 'oraculo', alcance: 'toda la empresa', encendidos: ['preguntar'] },
    { aplicacion: 'estudio', alcance: 'solo dirección', encendidos: ['tableros'] },
  ],
  't-norte': [{ aplicacion: 'estudio', alcance: 'dirección y analistas', encendidos: ['tableros', 'metricas'] }],
  't-occidente': [{ aplicacion: 'oraculo', alcance: 'toda la empresa', encendidos: ['preguntar'] }],
  't-sureste': [
    { aplicacion: 'oraculo', alcance: 'toda la empresa', encendidos: ['preguntar', 'radiografia'] },
    { aplicacion: 'estudio', alcance: 'solo dirección', encendidos: ['tableros'] },
  ],
}
