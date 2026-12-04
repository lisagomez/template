/**
 * El subconjunto de JQL que entiende el Jira simulado: el que manda el conector de la spec 021 y nada más. Cláusulas
 * unidas por AND, sin OR ni paréntesis lógicos. Lo que no reconoce lo rechaza con su texto, para que un error del
 * conector se vea en la prueba y no se pierda como «cero tickets».
 *
 * Como el `search/jql` real, exige una consulta ACOTADA: sin proyecto ni sprint, 400 (referencia de Atlassian).
 */
import type { MetaTicket, TicketJuego } from './jira-juego.js'

export class JqlNoSoportada extends Error {}

export interface FiltroJql {
  readonly proyectos: readonly string[] | null
  readonly sprints: readonly number[] | null
  readonly hecho: boolean | null
  readonly resueltoDesde: string | null
  readonly actualizadoDesde: string | null
  readonly orden: { readonly campo: 'key' | 'created' | 'updated'; readonly asc: boolean } | null
}

const lista = (s: string) => s.split(',').map((x) => x.trim().replace(/^"|"$/g, '')).filter(Boolean)

type Parcial = { -readonly [K in keyof FiltroJql]: FiltroJql[K] }

function clausula(c: string, f: Parcial): void {
  let m: RegExpExecArray | null
  if ((m = /^project\s*=\s*"?([A-Z][A-Z0-9_]*)"?$/i.exec(c))) f.proyectos = [m[1]!.toUpperCase()]
  else if ((m = /^project\s+in\s*\(([^)]*)\)$/i.exec(c))) f.proyectos = lista(m[1]!).map((x) => x.toUpperCase())
  else if ((m = /^sprint\s*=\s*(\d+)$/i.exec(c))) f.sprints = [Number(m[1])]
  else if ((m = /^sprint\s+in\s*\(([\d,\s]+)\)$/i.exec(c))) f.sprints = lista(m[1]!).map(Number)
  else if ((m = /^statusCategory\s*(=|!=)\s*"?Done"?$/i.exec(c))) f.hecho = m[1] === '='
  else if ((m = /^resolved\s*>=\s*"(\d{4}-\d{2}-\d{2})"$/i.exec(c))) f.resueltoDesde = m[1]!
  else if ((m = /^updated\s*>=\s*"(\d{4}-\d{2}-\d{2})"$/i.exec(c))) f.actualizadoDesde = m[1]!
  else throw new JqlNoSoportada(`cláusula JQL que el simulado no entiende: «${c}»`)
}

export function parseaJql(jql: string): FiltroJql {
  const [cuerpo = '', ordenTxt] = jql.trim().split(/\s+ORDER\s+BY\s+/i)
  if (/\s+OR\s+/i.test(cuerpo)) throw new JqlNoSoportada('el simulado no acepta OR')
  const f: Parcial = { proyectos: null, sprints: null, hecho: null, resueltoDesde: null, actualizadoDesde: null, orden: null }
  for (const c of cuerpo.split(/\s+AND\s+/i).map((x) => x.trim()).filter(Boolean)) clausula(c, f)
  if (ordenTxt !== undefined) {
    const m = /^(key|created|updated)(?:\s+(ASC|DESC))?$/i.exec(ordenTxt.trim())
    if (!m) throw new JqlNoSoportada(`orden que el simulado no entiende: «${ordenTxt}»`)
    f.orden = { campo: m[1]!.toLowerCase() as 'key' | 'created' | 'updated', asc: (m[2] ?? 'ASC').toUpperCase() === 'ASC' }
  }
  return f
}

export const acotada = (f: FiltroJql): boolean => f.proyectos !== null || f.sprints !== null

export function cumple(f: FiltroJql, t: MetaTicket): boolean {
  if (f.proyectos && !f.proyectos.includes(t.proyecto)) return false
  if (f.sprints && !f.sprints.some((s) => t.sprints.includes(s))) return false
  if (f.hecho !== null && (t.categoria === 'done') !== f.hecho) return false
  if (f.resueltoDesde && (t.resuelto === null || t.resuelto.slice(0, 10) < f.resueltoDesde)) return false
  if (f.actualizadoDesde && t.actualizado.slice(0, 10) < f.actualizadoDesde) return false
  return true
}

/** Clave de Jira en orden natural: proyecto y número (ALFA-2 antes que ALFA-10). */
const porClave = (a: string, b: string) => {
  const [pa = '', na = '0'] = a.split('-')
  const [pb = '', nb = '0'] = b.split('-')
  return pa.localeCompare(pb) || Number(na) - Number(nb)
}

export function ordena(f: FiltroJql, ts: readonly TicketJuego[]): TicketJuego[] {
  const o = f.orden ?? { campo: 'key', asc: true }
  const fecha = (t: TicketJuego) => (o.campo === 'created' ? t.meta.creado : t.meta.actualizado)
  const cmp = (a: TicketJuego, b: TicketJuego) => (o.campo === 'key' ? porClave(a.api.key, b.api.key) : fecha(a).localeCompare(fecha(b)))
  return [...ts].sort((a, b) => (o.asc ? cmp(a, b) : cmp(b, a)))
}
