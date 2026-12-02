/**
 * Spec 021, TAR-20: juegos sintéticos de Jira de varios tamaños, para medir lo que cuesta una actualización en la cuota
 * de Atlassian (RNF-3, D-13). Deterministas (semilla fija), con las formas del juego de `jira-juego.ts` y personas,
 * correos y sitio inventados (`.test`, `.invalid`). No sustituyen al juego de los casos límite: aquí importa el
 * VOLUMEN (proyectos, tickets, cambios, campos y estados), no los casos.
 *
 * Lo que se supone de un Jira real, y por eso se declara: dos semanas por sprint, un año de historia, entre 3 y 6
 * cambios por ticket en los campos que lee el cálculo, un 10 % sin asignar, un 15 % arrastrado, y los campos y estados
 * que tiene un sitio con años de uso (`camposExtra`, `estadosExtra`).
 */
import { CAMPO_SPRINT, juegoJira, type CampoApi, type EstadoApi, type HistoriaApi, type ItemCambio, type JuegoJira, type SprintApi, type TableroApi, type TicketJuego, type Usuario } from './jira-juego.js'

export interface Tamano {
  readonly nombre: string
  readonly proyectos: number
  readonly ticketsPorProyecto: number
  readonly personas: number
  readonly camposExtra: number
  readonly estadosExtra: number
}

/** Tamaños de partida, supuestos: un equipo, un área y una empresa. La medición dice cuánto cuesta cada uno. */
export const TAMANOS: readonly Tamano[] = [
  { nombre: 'pequeño', proyectos: 1, ticketsPorProyecto: 300, personas: 6, camposExtra: 60, estadosExtra: 10 },
  { nombre: 'mediano', proyectos: 3, ticketsPorProyecto: 1500, personas: 25, camposExtra: 200, estadosExtra: 40 },
  { nombre: 'grande', proyectos: 10, ticketsPorProyecto: 3000, personas: 120, camposExtra: 500, estadosExtra: 120 },
]

const DIA = 864e5
const PUNTOS = 'customfield_10016'
const CATEGORIA = { new: { id: 2, key: 'new', name: 'To Do' }, indeterminate: { id: 4, key: 'indeterminate', name: 'In Progress' }, done: { id: 3, key: 'done', name: 'Done' } } as const
const ESTADOS = [['10000', 'Por hacer', 'new'], ['10001', 'Haciendo', 'indeterminate'], ['10003', 'Listo', 'done']] as const
const ETIQUETAS = ['api', 'web', 'movil', 'datos', 'pagos', 'soporte', 'infra', 'seguridad']

/** Azar determinista (mulberry32). */
function azar(semilla: number): () => number {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const persona = (i: number): Usuario => ({
  accountId: `712020:00000000-0000-4000-9000-${String(i + 1).padStart(12, '0')}`,
  accountType: 'atlassian', displayName: `Persona sintética ${i + 1}`, emailAddress: `p${i + 1}@ejemplo.test`, active: true,
})

/** El juego de un tamaño, con «ahora» como fin de su año de historia. */
export function juegoEscalado(t: Tamano, ahora = Date.parse('2026-11-30T12:00:00.000Z')): JuegoJira {
  const r = azar(t.proyectos * 7919 + t.ticketsPorProyecto)
  const elige = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!
  const iso = (ms: number) => new Date(ms).toISOString()
  const gente = Array.from({ length: t.personas }, (_, i) => persona(i))
  const base = juegoJira()
  const proyectos: JuegoJira['proyectos'][number][] = []
  const tableros: TableroApi[] = []
  const configuraciones: Record<number, Record<string, unknown>> = {}
  const sprints: SprintApi[] = []
  const tickets: TicketJuego[] = []
  for (let p = 0; p < t.proyectos; p += 1) {
    const key = `PRY${p}`
    const id = String(30000 + p)
    proyectos.push({ id, key, name: `Proyecto sintético ${p}`, projectTypeKey: 'software', style: 'classic', simplified: false, isPrivate: false })
    const location = { projectId: Number(id), projectKey: key, projectName: `Proyecto sintético ${p}`, projectTypeKey: 'software' }
    const tablero = 1000 + p
    tableros.push({ id: tablero, name: `Tablero ${key}`, type: 'scrum', location })
    configuraciones[tablero] = { id: tablero, name: `Tablero ${key}`, type: 'scrum', location, estimation: { type: 'field', field: { fieldId: PUNTOS, displayName: 'Story Points' } } }
    // 26 sprints cerrados de dos semanas en el último año, y uno activo.
    const propios = Array.from({ length: 27 }, (_, s) => {
      const inicio = ahora - (27 - s) * 14 * DIA
      const cerrado = s < 26
      return { id: 100000 + p * 100 + s, name: `Sprint ${key}-${s + 1}`, state: cerrado ? 'closed' : 'active', originBoardId: tablero, startDate: iso(inicio), endDate: iso(inicio + 14 * DIA), ...(cerrado ? { completeDate: iso(inicio + 14 * DIA) } : {}), goal: '' } satisfies SprintApi
    })
    sprints.push(...propios)
    for (let i = 0; i < t.ticketsPorProyecto; i += 1) tickets.push(ticket(p, key, id, i, propios))
  }

  function ticket(p: number, key: string, idProyecto: string, i: number, propios: readonly SprintApi[]): TicketJuego {
    const n = Math.floor(r() * propios.length)
    const s1 = propios[n]!
    const inicio = Date.parse(s1.startDate!)
    const creado = inicio - Math.floor(r() * 10 + 1) * DIA
    const arrastra = r() < 0.15 && n + 1 < propios.length
    const enSprints = arrastra ? [s1, propios[n + 1]!] : [s1]
    const ultimo = enSprints.at(-1)!
    const cierre = ultimo.completeDate ? Date.parse(ultimo.completeDate) : ahora
    const asignado = r() < 0.9 ? elige(gente) : null
    const autor = () => asignado ?? elige(gente)
    const puntos = r() < 0.85 ? elige([1, 2, 3, 5, 8]) : null
    const hecho = ultimo.state === 'closed' ? r() < 0.8 : r() < 0.3
    const historias: HistoriaApi[] = []
    const cambio = (ms: number, item: ItemCambio) => historias.push({ id: `${p}${i}${historias.length}`, author: autor(), created: iso(ms), items: [item] })
    const nombres = (xs: readonly SprintApi[]) => xs.map((s) => s.name).join(', ')
    cambio(creado + DIA / 2, { field: 'Sprint', fieldtype: 'custom', fieldId: CAMPO_SPRINT, from: null, fromString: null, to: String(s1.id), toString: s1.name })
    if (arrastra) cambio(Date.parse(s1.completeDate ?? s1.endDate!), { field: 'Sprint', fieldtype: 'custom', fieldId: CAMPO_SPRINT, from: String(s1.id), fromString: s1.name, to: enSprints.map((s) => s.id).join(', '), toString: nombres(enSprints) })
    if (puntos !== null && r() < 0.15) cambio(inicio + DIA, { field: 'Story Points', fieldtype: 'custom', fieldId: PUNTOS, from: null, fromString: String(puntos + 1), to: null, toString: String(puntos) })
    const empieza = inicio + Math.floor(r() * 5 + 1) * DIA
    if (hecho || r() < 0.6) cambio(empieza, { field: 'status', fieldtype: 'jira', fieldId: 'status', from: ESTADOS[0][0], fromString: ESTADOS[0][1], to: ESTADOS[1][0], toString: ESTADOS[1][1] })
    const termina = Math.min(cierre - DIA, empieza + Math.floor(r() * 8 + 1) * DIA)
    if (hecho) cambio(termina, { field: 'status', fieldtype: 'jira', fieldId: 'status', from: ESTADOS[1][0], fromString: ESTADOS[1][1], to: ESTADOS[2][0], toString: ESTADOS[2][1] })
    historias.sort((a, b) => a.created.localeCompare(b.created))
    const estado = hecho ? ESTADOS[2] : historias.some((h) => h.items[0]?.to === ESTADOS[1][0]) ? ESTADOS[1] : ESTADOS[0]
    const actualizado = historias.at(-1)?.created ?? iso(creado)
    const etiquetas = r() < 0.5 ? [elige(ETIQUETAS)] : []
    const reporta = elige(gente)
    const fields: Record<string, unknown> = {
      summary: `Resumen sintético ${key}-${i + 1}`, issuetype: { id: '10002', name: 'Tarea' }, priority: { id: '3', name: 'Media' },
      status: { id: estado[0], name: estado[1], statusCategory: CATEGORIA[estado[2]] }, labels: etiquetas,
      assignee: asignado, reporter: reporta, creator: reporta, created: iso(creado), updated: actualizado, resolutiondate: hecho ? actualizado : null,
      project: { id: idProyecto, key, name: `Proyecto sintético ${p}`, projectTypeKey: 'software' },
      [CAMPO_SPRINT]: enSprints.map((s) => ({ ...s, boardId: s.originBoardId })), [PUNTOS]: puntos,
    }
    return {
      api: { id: String(500000 + p * 100000 + i), key: `${key}-${i + 1}`, fields },
      meta: { proyecto: key, sprints: enSprints.map((s) => s.id), categoria: estado[2], creado: iso(creado), actualizado, resuelto: hecho ? actualizado : null },
      historias,
    }
  }

  const campos: CampoApi[] = [...base.campos, ...Array.from({ length: t.camposExtra }, (_, i) => ({ id: `customfield_2${String(i).padStart(4, '0')}`, key: `customfield_2${String(i).padStart(4, '0')}`, name: `Campo sintético ${i}`, custom: true }))]
  const estados: EstadoApi[] = [
    ...ESTADOS.map(([id, name, c]) => ({ id, name, description: '', statusCategory: CATEGORIA[c] })),
    ...Array.from({ length: t.estadosExtra }, (_, i) => ({ id: String(40000 + i), name: `Estado sintético ${i}`, description: '', statusCategory: CATEGORIA[(['new', 'indeterminate', 'done'] as const)[i % 3]!] })),
  ]
  return { sitio: base.sitio, proyectos, tableros, sprints, configuraciones, campos, estados, tickets }
}
