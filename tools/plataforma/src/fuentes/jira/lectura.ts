/**
 * Spec 021, RF-10 a RF-13: de lo que se lee de Jira, lo único que entra al cálculo. De cada ticket quedan su clave, su
 * proyecto, sus etiquetas, su creación, sus líneas de estado (por categoría), de sprints y de estimación, y un ordinal de
 * la persona asignada hoy que solo sirve para contar personas distintas dentro de este cálculo (D-4). El ordinal nace y
 * muere en una llamada: no es un id de cuenta ni se puede volver a él. Ni nombres, ni correos, ni ids de cuenta, ni texto
 * libre: lo que un ticket traiga de más lo quita el esquema zod al leerlo, y los autores del changelog no se leen nunca.
 *
 * La categoría de un estado pasado no viene en el changelog, solo su id: el cálculo recibe el mapa id → categoría
 * aparte. Sale de `GET /rest/api/3/status` (comprobado el 2026-12-02 en el OpenAPI de Atlassian), que pide
 * `read:jira-work`. Esa ruta da solo los estados de flujos activos: un estado que ya no está en ninguno llega sin
 * categoría, no cuenta como ninguna y se avisa. `/rest/api/3/statuses/search` no se usa: exige
 * `manage:jira-configuration`, un permiso de administración.
 */
import { z } from 'zod'

export type Categoria = 'new' | 'indeterminate' | 'done'
const CATEGORIAS: readonly string[] = ['new', 'indeterminate', 'done'] satisfies Categoria[]

/** Un cambio de un campo, con la forma del changelog de Jira. `toString` se lee solo si es texto propio del objeto. */
export interface ItemCrudo { readonly fieldId?: string; readonly from?: string | null; readonly to?: string | null; readonly fromString?: string | null; readonly toString?: string | null }
export interface HistoriaCruda { readonly created: string; readonly items: readonly ItemCrudo[] }
export interface TicketCrudo { readonly id: string; readonly key: string; readonly fields: Readonly<Record<string, unknown>> }
export interface ProyectoCrudo { readonly key: string; readonly name: string; readonly projectTypeKey: string }
export interface TableroCrudo { readonly id: number; readonly name: string; readonly type: string; readonly location: { readonly projectKey: string } }
export interface SprintCrudo { readonly id: number; readonly name: string; readonly state: string; readonly originBoardId: number; readonly startDate?: string; readonly completeDate?: string }

/** Todo lo que una actualización leyó de Jira, tal como llegó. El cálculo lo descarta al terminar (D-1). */
export interface LecturaJira {
  /** El instante del cálculo, ISO 8601: fija la ventana (D-2) y la antigüedad del backlog. */
  readonly ahora: string
  /** La zona IANA del tenant: en ella se cuentan los meses naturales (D-5) y la ventana. */
  readonly zona: string
  /** Los proyectos que eligió el admin (RF-6). Lo de cualquier otro proyecto se ignora y se cuenta. */
  readonly proyectos: readonly ProyectoCrudo[]
  readonly tableros: readonly TableroCrudo[]
  readonly sprints: readonly SprintCrudo[]
  /** El campo de estimación de cada tablero, de su configuración; `null` si no estima o no se pudo leer (RF-24). */
  readonly campoPuntos: Readonly<Record<number, string | null>>
  /** El id del campo Sprint en este sitio (cambia entre sitios). */
  readonly campoSprint: string
  /** La categoría de cada estado, por id. */
  readonly categorias: Readonly<Record<string, string>>
  readonly tickets: readonly TicketCrudo[]
  /** El changelog de cada ticket, por id de ticket. */
  readonly historias: Readonly<Record<string, readonly HistoriaCruda[]>>
}

/** Un valor que cambia en el tiempo: el que tenía al crearse y cada cambio con su instante, en orden. */
export interface Linea<T> { readonly inicial: T; readonly cambios: readonly (readonly [ms: number, valor: T])[] }

export function valorEn<T>(l: Linea<T>, ms: number): T {
  let v = l.inicial
  for (const [cuando, x] of l.cambios) {
    if (cuando > ms) break
    v = x
  }
  return v
}

export interface TicketLeido {
  readonly clave: string
  readonly proyecto: string
  readonly etiquetas: readonly string[]
  readonly creado: number
  /** Ordinal de la persona asignada hoy, solo para contar (D-4). `null`: sin asignar, no cuenta como persona. */
  readonly persona: number | null
  /** `null` en un instante: un estado sin categoría conocida, que no cuenta como ninguna. */
  readonly estado: Linea<Categoria | null>
  readonly sprints: Linea<readonly number[]>
  /** `null` si el proyecto no tiene campo de estimación: «sin estimación», nunca cero (RF-24). */
  readonly puntos: Linea<number | null> | null
}

export interface Leidos {
  readonly tickets: readonly TicketLeido[]
  /** Tickets de proyectos no elegidos o con una forma que no se entiende: no entran, y se dice cuántos. */
  readonly ignorados: number
  /** Estados por los que pasó algún ticket sin categoría en el mapa. */
  readonly estadosSinCategoria: number
}

// Solo lo que el cálculo usa (RF-10). zod quita el resto: título, descripción, comentarios, autores, correos (RF-11, RF-12).
const Campos = z.object({
  project: z.object({ key: z.string() }),
  status: z.object({ id: z.string(), statusCategory: z.object({ key: z.string() }).optional() }),
  labels: z.array(z.string()).default([]),
  created: z.string().refine((s) => Number.isFinite(Date.parse(s))),
  assignee: z.object({ accountId: z.string() }).nullable().optional(),
})
const SprintDelCampo = z.array(z.object({ id: z.number() })).nullable().optional()

const texto = (v: unknown): string | null => (typeof v === 'string' ? v : null)
const numero = (v: unknown): number | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  const s = texto(v)?.trim()
  return s && Number.isFinite(Number(s)) ? Number(s) : null
}
const idsDeSprint = (v: unknown): number[] => (texto(v) ?? '').split(',').map((x) => Number(x.trim())).filter((n) => Number.isInteger(n) && n > 0)

/** Una línea a partir de los cambios de un campo: el inicial es el «desde» del primer cambio; sin cambios, el actual. */
function linea<T>(hs: readonly HistoriaCruda[], campo: string, valor: (i: ItemCrudo, lado: 'desde' | 'hasta') => T, actual: T): Linea<T> {
  const cambios = hs
    .flatMap((h) => h.items.filter((i) => i.fieldId === campo).map((i) => [Date.parse(h.created), i] as const))
    .filter(([ms]) => Number.isFinite(ms))
    .sort((a, b) => a[0] - b[0])
  const primero = cambios[0]
  return { inicial: primero ? valor(primero[1], 'desde') : actual, cambios: cambios.map(([ms, i]) => [ms, valor(i, 'hasta')] as const) }
}

/** El campo de estimación de un proyecto: el de sus tableros si todos dicen el mismo; si no hay o no coinciden, ninguno. */
function campoDelProyecto(l: LecturaJira, proyecto: string): string | null {
  const campos = new Set(l.tableros.filter((t) => t.location.projectKey === proyecto).map((t) => l.campoPuntos[t.id] ?? null))
  const [unico] = campos
  return campos.size === 1 && unico ? unico : null
}

/** De la lectura cruda a los tickets del cálculo, sin identidades. */
export function leeTickets(l: LecturaJira): Leidos {
  const elegidos = new Set(l.proyectos.map((p) => p.key))
  const ordinales = new Map<string, number>()
  const sinCategoria = new Set<string>()
  /** El respaldo es la categoría que trae el propio ticket para su estado de hoy. */
  const categoria = (id: string | null | undefined, respaldo?: string): Categoria | null => {
    const c = (id ? l.categorias[id] : undefined) ?? respaldo
    if (c && CATEGORIAS.includes(c)) return c as Categoria
    if (id) sinCategoria.add(id)
    return null
  }
  const tickets: TicketLeido[] = []
  for (const t of l.tickets) {
    const f = Campos.safeParse(t.fields)
    if (!f.success || !elegidos.has(f.data.project.key)) continue
    const hs = l.historias[t.id] ?? []
    const cuenta = f.data.assignee?.accountId
    if (cuenta && !ordinales.has(cuenta)) ordinales.set(cuenta, ordinales.size + 1)
    const campo = campoDelProyecto(l, f.data.project.key)
    const sprintsHoy = (SprintDelCampo.safeParse(t.fields[l.campoSprint]).data ?? []).map((s) => s.id)
    tickets.push({
      clave: t.key, proyecto: f.data.project.key, etiquetas: [...new Set(f.data.labels)], creado: Date.parse(f.data.created),
      persona: cuenta ? (ordinales.get(cuenta) ?? null) : null,
      estado: linea(hs, 'status', (i, lado) => categoria(texto(lado === 'desde' ? i.from : i.to)), categoria(f.data.status.id, f.data.status.statusCategory?.key)),
      sprints: linea(hs, l.campoSprint, (i, lado) => idsDeSprint(lado === 'desde' ? i.from : i.to), sprintsHoy),
      puntos: campo ? linea(hs, campo, (i, lado) => numero(lado === 'desde' ? i.fromString : i.toString), numero(t.fields[campo])) : null,
    })
  }
  return { tickets, ignorados: l.tickets.length - tickets.length, estadosSinCategoria: sinCategoria.size }
}
