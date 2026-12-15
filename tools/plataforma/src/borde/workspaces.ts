/**
 * LA METADATA DE LOS WORKSPACES EN EL BORDE (RF-48, RF-106 a RF-116): de Postgres a la D1 de cada tenant.
 *
 * Qué resuelve: el borde atiende por binding con una D1 por tenant, pero la metadata de los workspaces (cuáles hay,
 * quién entra a cuál, su contexto estructurado y su índice) vivía solo en el plano de control. Aquí se lee de Postgres
 * POR TENANT y se convierte en el SQL que carga su D1.
 *
 * Por qué una proyección y no mover la fuente a D1: D1 es SQLite, sin roles ni RLS. La negativa a una persona de otra
 * agencia (RF-113), la asignación comprobada en la base (RF-114) y la bitácora encadenada (RF-115) viven en Postgres;
 * con D1 como fuente bajarían al código del Worker. La proyección es de solo lectura y se reconstruye entera en cada
 * carga, así que nunca diverge a medias: la fila de `proyeccion` se borra primero y se escribe al final.
 *
 * Por qué D1 y no KV: el Worker ya lee la D1 del tenant por binding, la consulta es relacional (persona → workspace →
 * índice → módulos) y la AISIA del borde cubre D1, Durable Objects y R2. KV sería un producto nuevo de Cloudflare que
 * esa AISIA no revisó.
 *
 * Solo datos sintéticos (AISIA del borde, firmada el 2026-11-28). Igual que la migración 010, no viaja el texto de la
 * entrevista ni un campo de dinero (RF-121): `documento` es solo el nombre del archivo firmado y no se proyecta.
 */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DIR_BORDE, literal } from './index.js'
import type { Base } from '../base/tipos.js'

export const DIR_MIGRACIONES_D1 = join(DIR_BORDE, 'migraciones-d1')

export interface WorkspaceProyectado { readonly id: string; readonly nombre: string; readonly estado: string; readonly cerradoEn: string | null; readonly retencionDias: number }
export interface PersonaProyectada { readonly workspace: string; readonly usuario: string; readonly asignadoPor: string; readonly asignadoEn: string }
export interface ContextoProyectado {
  readonly workspace: string
  readonly pregunta: readonly string[]
  readonly leenTableros: readonly string[]
  readonly decisionesRecurrentes: number
  readonly quiereDiagnostico: boolean
  readonly datosSalenDelPerimetro: boolean
  readonly pideAgenteSinPersona: boolean
  readonly entrevistadoEn: string
}
export interface IndiceProyectado { readonly workspace: string; readonly aplicacion: string; readonly version: string; readonly alcance: string }
export interface ModuloProyectado { readonly workspace: string; readonly aplicacion: string; readonly modulo: string; readonly encendido: boolean; readonly aprobadoPor: string | null; readonly aprobadoEn: string | null }

export interface ProyeccionWorkspaces {
  readonly tenant: string
  readonly generadaEn: string
  readonly workspaces: readonly WorkspaceProyectado[]
  readonly personas: readonly PersonaProyectada[]
  readonly contextos: readonly ContextoProyectado[]
  readonly indice: readonly IndiceProyectado[]
  readonly modulos: readonly ModuloProyectado[]
}

/** Las migraciones de D1 en orden, como las aplica `wrangler d1 migrations apply`. Para la emulación y las pruebas. */
export function migracionesD1(): { nombre: string; sql: string }[] {
  return readdirSync(DIR_MIGRACIONES_D1).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort().map((nombre) => ({ nombre, sql: readFileSync(join(DIR_MIGRACIONES_D1, nombre), 'utf8') }))
}

const iso = (v: unknown): string | null => (v === null || v === undefined ? null : v instanceof Date ? v.toISOString() : new Date(String(v)).toISOString())
const isoNoNulo = (v: unknown, campo: string): string => iso(v) ?? (() => { throw new Error(`${campo} vino vacío de Postgres`) })()

/**
 * Lee de Postgres la metadata de los workspaces de UN tenant. La corre el laboratorio con la base del plano de control,
 * no una superficie: por eso nombra el tenant, como las funciones de administración de `control/workspaces.ts`. Cada
 * consulta filtra por ese tenant; ninguna fila de otra agencia entra a su D1.
 */
export async function leeProyeccion(base: Base, tenant: string, ahora: Date = new Date()): Promise<ProyeccionWorkspaces> {
  const ws = await base.consulta<{ id: string; nombre: string; estado: string; cerrado_en: unknown; retencion_dias: number }>(
    'select id, nombre, estado, cerrado_en, retencion_dias from t25.workspaces where tenant_id = $1 order by id', [tenant])
  const personas = await base.consulta<{ workspace_id: string; usuario_id: string; asignado_por: string; asignado_en: unknown }>(
    `select wp.workspace_id, wp.usuario_id, wp.asignado_por, wp.asignado_en from t25.workspace_personas wp
       join t25.workspaces w on w.id = wp.workspace_id where w.tenant_id = $1 order by wp.workspace_id, wp.usuario_id`, [tenant])
  const contextos = await base.consulta<{ workspace_id: string; pregunta: string[]; leen_tableros: string[]; decisiones_recurrentes: number; quiere_diagnostico: boolean; datos_salen_del_perimetro: boolean; pide_agente_sin_persona: boolean; entrevistado_en: unknown }>(
    `select workspace_id, pregunta, leen_tableros, decisiones_recurrentes, quiere_diagnostico, datos_salen_del_perimetro,
            pide_agente_sin_persona, entrevistado_en from t25.workspace_contexto where tenant_id = $1 order by workspace_id`, [tenant])
  const indice = await base.consulta<{ workspace_id: string; aplicacion_id: string; version: string; alcance: string }>(
    `select workspace_id, aplicacion_id, version, alcance from t25.indice
      where tenant_id = $1 and workspace_id <> '' order by workspace_id, aplicacion_id`, [tenant])
  const modulos = await base.consulta<{ workspace_id: string; aplicacion_id: string; modulo_id: string; encendido: boolean; aprobado_por: string | null; aprobado_en: unknown }>(
    `select workspace_id, aplicacion_id, modulo_id, encendido, aprobado_por, aprobado_en from t25.indice_modulos
      where tenant_id = $1 and workspace_id <> '' order by workspace_id, aplicacion_id, modulo_id`, [tenant])
  return {
    tenant,
    generadaEn: ahora.toISOString(),
    workspaces: ws.map((w) => ({ id: w.id, nombre: w.nombre, estado: w.estado, cerradoEn: iso(w.cerrado_en), retencionDias: Number(w.retencion_dias) })),
    personas: personas.map((p) => ({ workspace: p.workspace_id, usuario: p.usuario_id, asignadoPor: p.asignado_por, asignadoEn: isoNoNulo(p.asignado_en, 'asignado_en') })),
    contextos: contextos.map((c) => ({
      workspace: c.workspace_id, pregunta: [...c.pregunta], leenTableros: [...c.leen_tableros], decisionesRecurrentes: Number(c.decisiones_recurrentes),
      quiereDiagnostico: c.quiere_diagnostico, datosSalenDelPerimetro: c.datos_salen_del_perimetro, pideAgenteSinPersona: c.pide_agente_sin_persona,
      entrevistadoEn: isoNoNulo(c.entrevistado_en, 'entrevistado_en'),
    })),
    indice: indice.map((i) => ({ workspace: i.workspace_id, aplicacion: i.aplicacion_id, version: i.version, alcance: i.alcance })),
    modulos: modulos.map((m) => ({ workspace: m.workspace_id, aplicacion: m.aplicacion_id, modulo: m.modulo_id, encendido: m.encendido, aprobadoPor: m.aprobado_por, aprobadoEn: iso(m.aprobado_en) })),
  }
}

/**
 * La huella del CONTENIDO (sin la hora en que se generó): dos cargas de lo mismo dan la misma huella, y el Worker la
 * devuelve para que quien lee sepa de qué carga vienen los datos.
 */
export function huellaProyeccion(p: ProyeccionWorkspaces): string {
  return createHash('sha256').update(JSON.stringify({ ...p, generadaEn: undefined })).digest('hex')
}

const b = (v: boolean) => (v ? 1 : 0)
const fila = (tabla: string, cols: readonly string[], vals: readonly unknown[]) => `INSERT INTO ${tabla} (${cols.join(', ')}) VALUES (${vals.map(literal).join(', ')});`

/**
 * Las sentencias que cargan la proyección en la D1 del tenant: borran lo anterior, insertan y escriben `proyeccion` al
 * FINAL. Suponen las migraciones ya aplicadas.
 */
export function sentenciasProyeccion(p: ProyeccionWorkspaces): string[] {
  const l: string[] = [
    // `proyeccion` primero: mientras la carga corre, el Worker responde 503 y no datos a medias.
    'DELETE FROM proyeccion;',
    'DELETE FROM workspace_indice_modulos;', 'DELETE FROM workspace_indice;', 'DELETE FROM workspace_contexto;',
    'DELETE FROM workspace_personas;', 'DELETE FROM workspaces;',
  ]
  for (const w of p.workspaces) l.push(fila('workspaces', ['id', 'nombre', 'estado', 'cerrado_en', 'retencion_dias'], [w.id, w.nombre, w.estado, w.cerradoEn, w.retencionDias]))
  for (const x of p.personas) l.push(fila('workspace_personas', ['workspace_id', 'usuario_id', 'asignado_por', 'asignado_en'], [x.workspace, x.usuario, x.asignadoPor, x.asignadoEn]))
  for (const c of p.contextos) {
    l.push(fila('workspace_contexto', ['workspace_id', 'pregunta', 'leen_tableros', 'decisiones_recurrentes', 'quiere_diagnostico', 'datos_salen_del_perimetro', 'pide_agente_sin_persona', 'entrevistado_en'],
      [c.workspace, JSON.stringify(c.pregunta), JSON.stringify(c.leenTableros), c.decisionesRecurrentes, b(c.quiereDiagnostico), b(c.datosSalenDelPerimetro), b(c.pideAgenteSinPersona), c.entrevistadoEn]))
  }
  for (const i of p.indice) l.push(fila('workspace_indice', ['workspace_id', 'aplicacion_id', 'version', 'alcance'], [i.workspace, i.aplicacion, i.version, i.alcance]))
  for (const m of p.modulos) l.push(fila('workspace_indice_modulos', ['workspace_id', 'aplicacion_id', 'modulo_id', 'encendido', 'aprobado_por', 'aprobado_en'], [m.workspace, m.aplicacion, m.modulo, b(m.encendido), m.aprobadoPor, m.aprobadoEn]))
  l.push(fila('proyeccion', ['unica', 'tenant_id', 'generada_en', 'huella', 'workspaces', 'personas', 'contextos', 'indice', 'modulos'],
    [1, p.tenant, p.generadaEn, huellaProyeccion(p), p.workspaces.length, p.personas.length, p.contextos.length, p.indice.length, p.modulos.length]))
  return l
}

/** El archivo para `wrangler d1 execute <base> --remote --file`: en una cuenta real no hay binding desde aquí. */
export const sqlProyeccion = (p: ProyeccionWorkspaces): string => `${sentenciasProyeccion(p).join('\n')}\n`

interface D1Carga { exec(sql: string): Promise<unknown>; prepare(sql: string): unknown; batch(st: unknown[]): Promise<unknown> }

/**
 * Lo mismo contra una D1 por binding (la emulada): migraciones y carga. La carga va en UN `batch`, que D1 corre como una
 * transacción, y con sentencias preparadas, porque un nombre con salto de línea rompería el `exec`.
 */
export async function cargaProyeccion(d1: D1Carga, p: ProyeccionWorkspaces): Promise<void> {
  for (const m of migracionesD1()) await d1.exec(unaLineaPorSentencia(m.sql))
  await d1.batch(sentenciasProyeccion(p).map((s) => d1.prepare(s)))
}

/**
 * Quita los comentarios `--` y deja una sentencia por línea: el `exec` de D1 parte por saltos de línea. Un disparador
 * (`create trigger … begin …; end;`) es UNA sentencia aunque lleve `;` adentro.
 */
export function unaLineaPorSentencia(sql: string): string {
  const plano = sql.split('\n').map((x) => x.replace(/--.*$/, '').trim()).filter(Boolean).join(' ')
  return [...plano.matchAll(/\s*(create\s+trigger\b[\s\S]*?\bend\s*;|[^;]+;)/gi)].map((m) => m[1]!.trim()).join('\n')
}
