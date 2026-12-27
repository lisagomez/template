/**
 * La estrategia del cliente y los topes de radio (spec 022, RF-9, RF-10, RF-20 a RF-22).
 *
 * - Solo `balanced` y `harden`; sin declarar, `balanced`. Una estrategia que no es una de las dos no se adivina: lanza.
 * - En `harden` solo entra lo de categoría reparación.
 * - El tope del paquete lo fija el laboratorio: es el `limites` del gene, que va firmado. El admin del cliente puede
 *   declarar uno menor; si cualquiera de sus campos es mayor, se rechaza su tope ENTERO y queda el del paquete.
 */
import { ESTRATEGIA_DEFAULT, esquemaEstrategia, type Estrategia, type Gene } from './esquemas.js'

export type Topes = Gene['limites']
export const CAMPOS_TOPE = ['metricas', 'tableros', 'procesos', 'vueltas'] as const satisfies readonly (keyof Topes)[]

/** El radio de impacto en números: cuántas métricas, tableros, procesos y vueltas mueve. */
export type Conteos = Readonly<Record<keyof Topes, number>>

export class EstrategiaInvalida extends Error {
  override readonly name = 'EstrategiaInvalida'
}

/** RF-10 y RF-20: `undefined` o `null` es `balanced`; cualquier otra cosa que no sea de la lista lanza. */
export function estrategiaDe(declarada: unknown): Estrategia {
  if (declarada === undefined || declarada === null) return ESTRATEGIA_DEFAULT
  const r = esquemaEstrategia.safeParse(declarada)
  if (!r.success) throw new EstrategiaInvalida(`estrategia «${String(declarada)}»: solo hay balanced y harden`)
  return r.data
}

/** RF-9: en `harden`, solo reparación. */
export const admiteCategoria = (e: Estrategia, categoria: Gene['categoria']): boolean => e === 'balanced' || categoria === 'reparacion'

export type TopeEfectivo = { readonly tope: Topes; readonly rechazado: null } | { readonly tope: Topes; readonly rechazado: string }

/** RF-21 y RF-22: el del admin si no sube ningún campo; si sube uno, el del paquete y el motivo. */
export function topeEfectivo(paquete: Topes, admin?: Partial<Topes> | null): TopeEfectivo {
  if (!admin) return { tope: paquete, rechazado: null }
  const malos = CAMPOS_TOPE.filter((c) => admin[c] !== undefined && !(Number.isInteger(admin[c]) && admin[c] >= 0))
  if (malos.length) return { tope: paquete, rechazado: `el tope del admin trae ${malos.join(', ')} que no son enteros ≥ 0: se rechaza` }
  const mayores = CAMPOS_TOPE.filter((c) => admin[c] !== undefined && admin[c] > paquete[c])
  if (mayores.length) return { tope: paquete, rechazado: `el tope del admin sube ${mayores.join(', ')} sobre el del paquete: se rechaza y queda el del paquete` }
  return { tope: { ...paquete, ...admin }, rechazado: null }
}

/** Los campos del radio que pasan el tope. Vacío = dentro. */
export const excede = (radio: Conteos, tope: Topes): string[] => CAMPOS_TOPE.filter((c) => radio[c] > tope[c]).map((c) => `${c} ${radio[c]} > ${tope[c]}`)
