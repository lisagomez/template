/**
 * Spec 021, RF-21, RF-22 y D-3: el mínimo de 3 personas, por nivel y contra la resta. Un grupo se ve solo si tuvieron
 * tickets asignados en él 3 personas distintas o más. Y nada de lo que se ve puede, restando, despejar a 1 o 2 personas:
 * los totales de tablero se arman solo con sus sprints visibles (en `metricas.ts`), y una etiqueta se ve solo si su
 * proyecto, partido por las etiquetas visibles, no deja ningún trozo de 1 o 2 personas (aquí).
 *
 * El 3 es una constante del código, no configuración: ninguna superficie la recibe ni la puede cambiar (RF-22). No es
 * un riesgo que se acepte rebajando: el daño de medir a una persona recae sobre empleados del cliente que no firmaron.
 */
import type { TicketLeido } from './lectura.js'

export const MINIMO_PERSONAS = 3

/** Por qué no se ve un grupo (RF-21: «y dirá por qué»). */
export const MOTIVOS = {
  'menos-de-3-personas': 'Menos de 3 personas tuvieron tickets asignados en este grupo y periodo, así que no se muestra.',
  'la-resta-despejaria': 'Mostrarla dejaría sacar, restando del total de su proyecto, un grupo de menos de 3 personas.',
  'ningun-sprint-visible': 'Ninguno de sus sprints cerrados en la ventana tiene 3 personas o más.',
  'no-aplica-kanban': 'Tablero kanban: sin sprints, la velocidad, lo comprometido y el arrastre no aplican.',
} as const
export type Motivo = keyof typeof MOTIVOS

/** Personas distintas con algún ticket asignado del grupo. «Sin asignar» no cuenta (D-4). */
export const personas = (ts: readonly TicketLeido[]): number => new Set(ts.flatMap((t) => (t.persona === null ? [] : [t.persona]))).size
export const alcanza = (ts: readonly TicketLeido[]): boolean => personas(ts) >= MINIMO_PERSONAS
const restoAdmisible = (n: number): boolean => n === 0 || n >= MINIMO_PERSONAS

/**
 * Parte el total en átomos: los tickets que comparten la misma combinación de etiquetas visibles. Todo lo que se muestra
 * (el total y cada etiqueta) es una suma de átomos enteros, así que ninguna cuenta con lo visible baja de un átomo. Si
 * cada átomo tiene 0 personas o 3 o más, ninguna resta despeja a 1 o 2. Cubre la regla de D-3 (el total menos una
 * etiqueta, o menos todas) y también el cruce: dos etiquetas que, sumadas y restadas del total, dejarían solo su
 * intersección.
 */
function atomosAdmisibles(total: readonly TicketLeido[], visibles: readonly string[]): boolean {
  const atomos = new Map<string, Set<number>>()
  for (const t of total) {
    const firma = JSON.stringify(visibles.filter((e) => t.etiquetas.includes(e)))
    const quien = atomos.get(firma) ?? new Set<number>()
    if (t.persona !== null) quien.add(t.persona)
    atomos.set(firma, quien)
  }
  return [...atomos.values()].every((s) => restoAdmisible(s.size))
}

/**
 * Qué etiquetas de un total se ven (motivo `null`) y cuáles no, con su motivo. Se deciden de una en una, en orden de
 * nombre, que es estable: cada una entra solo si, con las ya visibles, todos los átomos siguen siendo admisibles.
 */
export function etiquetasVisibles(total: readonly TicketLeido[], porEtiqueta: ReadonlyMap<string, readonly TicketLeido[]>): Map<string, Motivo | null> {
  const decision = new Map<string, Motivo | null>()
  const visibles: string[] = []
  for (const [etiqueta, ts] of [...porEtiqueta].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    if (!alcanza(ts)) decision.set(etiqueta, 'menos-de-3-personas')
    else if (!atomosAdmisibles(total, [...visibles, etiqueta])) decision.set(etiqueta, 'la-resta-despejaria')
    else {
      visibles.push(etiqueta)
      decision.set(etiqueta, null)
    }
  }
  return decision
}
