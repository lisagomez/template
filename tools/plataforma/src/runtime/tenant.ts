/**
 * El runtime de UN tenant: carga el Oráculo y el Estudio DE SU RANURA (import dinámico de la versión instalada, no de
 * la del repo), mantiene MetricFlow caliente y expone las herramientas del contrato. Todo lo que hace lo hace sobre la
 * base y la capa de ese tenant: no hay forma de nombrar otro tenant desde aquí (aislamiento por base).
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { HerramientaMcp } from '../contrato/tipos.js'
import { canonico, sha256, sinPrefijo } from '../contrato/generadores.js'
import { abrePuerto, type Puerto } from '../semantica/capa.js'
import { sinObs, type Obs } from '../obs/traza.js'
import { enRanura } from '../sync/ranuras.js'

type ResultadoMcp = { content: { type: 'text'; text: string }[]; isError?: boolean }
interface ModuloOraculoMcp { ejecutarHerramientaMcp(almacen: unknown, nombre: string, args: Record<string, unknown>): Promise<ResultadoMcp> }
interface ModuloAlmacen { AlmacenSqliteLocal: new (o: { rutaDb: string; rutaBlobs?: string }) => { cerrar?: () => void; close?: () => void } }
interface ModuloEstudio {
  cargaCatalogo(p: unknown): Promise<unknown>
  consultor(p: unknown, cat: unknown): unknown
  ejecutaHerramienta(ctx: unknown, nombre: string, entrada: Record<string, unknown>): Promise<unknown>
  interpreta(c: unknown, d: unknown, version: number, instruccion: string): Promise<{ resultado?: { aplicado?: { dashboard: unknown; tocados?: string[] }; parche?: unknown }; entendi?: string; texto: string; error?: string; modelo?: string; costoUsd: number | null; intentos?: number }>
  versionActual(h: unknown): { dashboard: unknown }
  nuevoHistorial(t: string, d: unknown, cuando: string): { actual: number }
  registra(h: unknown, v: Record<string, unknown>): unknown
}
interface Modelo { readonly id: string; completa(p: unknown): Promise<{ uso?: { entrada?: number; salida?: number } }> }
interface ModuloOpenRouter { modeloOpenRouter(o: { llave: string; modelo: string; fetch: typeof fetch }): Modelo }
interface Versiones { lee(t: string): Promise<{ actual: number } | null>; guarda(h: unknown, previo: number | null): Promise<void> }
interface ModuloArchivo { archivoVersiones(d: string): unknown; archivoAlertas(d: string): unknown }

export interface Contratos { readonly oraculo: readonly HerramientaMcp[]; readonly estudio: readonly HerramientaMcp[]; readonly plataforma: readonly HerramientaMcp[]; readonly huellas: Record<string, string> }

export interface Runtime {
  readonly ranura: string
  readonly contratos: Contratos
  herramientas(): HerramientaMcp[]
  ejecuta(nombre: string, args: Record<string, unknown>): Promise<ResultadoMcp>
  cierra(): Promise<void>
}

const importa = async <T>(ruta: string) => (await import(pathToFileURL(ruta).href)) as T
const texto = (d: unknown, error = false): ResultadoMcp => ({ content: [{ type: 'text', text: typeof d === 'string' ? d : JSON.stringify(d) }], ...(error ? { isError: true } : {}) })

export function leeContratos(ranura: string): Contratos {
  const r = enRanura(ranura)
  const o = JSON.parse(readFileSync(join(r.oraculo, 'src', 'contrato.generado.json'), 'utf8')) as { huella: string; herramientas: HerramientaMcp[] }
  const e = JSON.parse(readFileSync(join(r.estudio, 'contrato.generado.json'), 'utf8')) as { huella: string; herramientas: HerramientaMcp[] }
  // La plataforma no traía contrato antes de 0.2.0: una ranura vieja anuncia cero herramientas de plataforma.
  const rp = join(r.plataforma, 'contrato.generado.json')
  const p = existsSync(rp) ? (JSON.parse(readFileSync(rp, 'utf8')) as { huella: string; herramientas: HerramientaMcp[] }) : { huella: sha256(canonico({ producto: 'plataforma', herramientas: [] })), herramientas: [] }
  return { oraculo: o.herramientas, estudio: e.herramientas, plataforma: p.herramientas, huellas: { oraculo: sinPrefijo(o.huella), estudio: sinPrefijo(e.huella), plataforma: sinPrefijo(p.huella) } }
}

export interface OpcionesRuntime { readonly datos: string; readonly procesos: number; readonly tableros: Record<string, unknown>; readonly corte: string; readonly obs?: Obs }

/** Abre el runtime de la ranura. `procesos` sale del release (runtime.metricflow.procesos). */
export async function abreRuntime(ranura: string, o: OpcionesRuntime): Promise<Runtime & { puerto: Puerto }> {
  const r = enRanura(ranura)
  const contratos = leeContratos(ranura)
  const { ejecutarHerramientaMcp } = await importa<ModuloOraculoMcp>(join(r.oraculo, 'src', 'mcp.ts'))
  const { AlmacenSqliteLocal } = await importa<ModuloAlmacen>(join(r.oraculo, 'src', 'almacen', 'sqlite-local.ts'))
  const almacen = new AlmacenSqliteLocal({ rutaDb: r.oraculoDb, rutaBlobs: join(r.oraculoHome, 'blobs') })
  const estudio = await importa<ModuloEstudio>(join(r.estudio, 'dist', 'index.js'))
  const archivo = await importa<ModuloArchivo>(join(r.estudio, 'dist', 'almacenes', 'archivo.js'))
  const obs = o.obs ?? sinObs
  const crudo = await abrePuerto(r.estudio, r.semantica, { datos: o.datos, duckdb: r.warehouse }, o.procesos)
  await crudo.listo
  // La capa semántica, trazada: un span por consulta a MetricFlow, que compila y corre el SQL en DuckDB.
  const puerto: Puerto = { ...crudo, consulta: (c) => obs.span('metricflow query', { 'db.system.name': 'duckdb', 'db.operation.name': 'SELECT', 't25.metricas': c.metricas.length }, () => crudo.consulta(c), { tipo: 3 }), cierra: () => crudo.cierra?.(), listo: crudo.listo }
  const ctx = { consultor: estudio.consultor(puerto, await estudio.cargaCatalogo(puerto)), versiones: archivo.archivoVersiones(r.estudioAlmacen) as Versiones, alertas: archivo.archivoAlertas(r.estudioAlmacen), fechaCorte: o.corte, tablerosBase: o.tableros }
  const rel = JSON.parse(readFileSync(r.release, 'utf8')) as { modelos: Record<string, string> }
  const { modeloOpenRouter } = await importa<ModuloOpenRouter>(join(r.estudio, 'dist', 'openrouter.js'))
  /** `agente_tablero`: el agente del Estudio con el modelo pineado del release (nivel «voz» del routing, C8). */
  const agente = async (a: Record<string, unknown>): Promise<ResultadoMcp> => {
    const llave = process.env['OPENROUTER_API_KEY'] ?? ''
    const modelo = rel.modelos['voz']
    if (!llave || !modelo) return texto({ error: 'modelo no disponible', costoUsd: null }, true)
    const tablero = String(a['tablero'])
    const base = o.tableros[tablero]
    if (!base) return texto({ error: `no existe el tablero «${tablero}»`, costoUsd: null }, true)
    const h = (await ctx.versiones.lee(tablero)) ?? estudio.nuevoHistorial(tablero, base, new Date().toISOString())
    const m = modeloOpenRouter({ llave, modelo, fetch })
    const trazado: Modelo = { id: m.id, completa: (p) => obs.span(`chat ${modelo}`, { 'gen_ai.operation.name': 'chat', 'gen_ai.request.model': modelo, 'gen_ai.provider.name': 'openrouter' }, async (_c, s) => { const r = await m.completa(p); s.atributos({ 'gen_ai.usage.input_tokens': r.uso?.entrada, 'gen_ai.usage.output_tokens': r.uso?.salida }); return r }, { tipo: 3 }) }
    const v = await obs.span('invoke_agent estudio', { 'gen_ai.operation.name': 'invoke_agent', 'gen_ai.agent.name': 'estudio-dashboards', 'gen_ai.request.model': modelo }, () => estudio.interpreta({ consultor: ctx.consultor, modelo: trazado, corte: o.corte, contexto: 'empresa ficticia del laboratorio' }, estudio.versionActual(h).dashboard, h.actual, String(a['instruccion'])))
    const aplicado = a['aplicar'] === true && !!v.resultado?.aplicado && !v.error
    if (aplicado) await ctx.versiones.guarda(estudio.registra(h, { dashboard: v.resultado!.aplicado!.dashboard, autor: 'agente', instruccion: String(a['instruccion']), parche: v.resultado!.parche, resumen: v.texto.slice(0, 300), cuando: new Date().toISOString() }), (await ctx.versiones.lee(tablero))?.actual ?? null)
    return texto({ aplicado, entendi: v.entendi, texto: v.texto, tocados: v.resultado?.aplicado?.tocados ?? [], error: v.error ?? null, modelo: v.modelo ?? modelo, costoUsd: v.costoUsd, intentos: v.intentos ?? 1 }, !!v.error)
  }
  const delOraculo = new Set(contratos.oraculo.map((h) => h.name))
  const delEstudio = new Set(contratos.estudio.map((h) => h.name))
  return {
    ranura, contratos, puerto,
    herramientas: () => [...contratos.oraculo, ...contratos.estudio, ...contratos.plataforma],
    async ejecuta(nombre, args) {
      if (nombre === 'agente_tablero' && contratos.plataforma.some((h) => h.name === nombre)) return agente(args)
      if (delOraculo.has(nombre)) return obs.span('sqlite oraculo', { 'db.system.name': 'sqlite', 'gen_ai.tool.name': nombre }, () => ejecutarHerramientaMcp(almacen, nombre, args), { tipo: 3 })
      if (delEstudio.has(nombre)) {
        try { return texto(await estudio.ejecutaHerramienta(ctx, nombre, args)) } catch (e) { return texto(e instanceof Error ? e.message : String(e), true) }
      }
      return texto(`no existe la herramienta ${nombre} en el contrato de esta versión`, true)
    },
    async cierra() { await puerto.cierra?.(); (almacen.cerrar ?? almacen.close)?.call(almacen) },
  }
}

export const hayRanura = (ranura: string) => existsSync(enRanura(ranura).release)
