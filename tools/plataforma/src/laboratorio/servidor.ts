/**
 * El laboratorio de la pool en marcha, TODO en 127.0.0.1:
 *   7401 IdP sintético · 7410 MCP remoto (pool) · 7430 web por rol · 7440 colector OTLP
 * y un runtime por tenant de pool y silo, cada uno en su proceso, reiniciado por el orquestador de celda cuando el
 * sync de ese tenant cambia `actual.json` (aplicar o revertir). Ingiere los reportes del sync al plano de control como
 * `t25_sync`. Nada escucha fuera de loopback: exponer cualquiera de estos puertos es gate humano (C3 + C4).
 *
 * La fuente Jira (spec 021) corre contra el Jira SIMULADO, en un puerto libre de 127.0.0.1: el MCP remoto, el A2A y la
 * web la reciben, y la diaria se revisa cada 5 minutos (cada tenant actualiza a su hora fija, una vez al día).
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { basePglite, migra } from '../base/pglite.js'
import { comoRol, type Base } from '../base/tipos.js'
import { altaCelda, altaTenant, altaUsuario, emiteCredencial, fijaPresupuesto, secretoDeCredencial, siembraCatalogo } from '../control/plano.js'
import { ponEnIndice, ponModulo, siembraAplicaciones } from '../control/indice.js'
import { APLICACIONES_LAB, INDICE_LAB, MODULOS_LAB } from './indice-lab.js'
import { servidorColector } from '../obs/colector.js'
import { trazador } from '../obs/traza.js'
import { servidorIdp } from '../superficies/idp.js'
import { servidorMcpRemoto, type DestinoTenant } from '../superficies/mcp-remoto.js'
import { servidorWeb } from '../superficies/web.js'
import { servidorA2A } from '../superficies/a2a.js'
import type { Sala } from '../superficies/a2a-solucion.js'
import { leeSpans } from '../obs/colector.js'
import { registraIncidente } from '../grafo/soluciones.js'
import { salaVacia, type EstadoSala } from '../../../sala-a2a/dist/index.js'
import { createPrivateKey, createPublicKey, randomBytes } from 'node:crypto'
import { creaLlaves, type ParLlaves } from '../control/tokens.js'
import { leeActual, rutas } from '../sync/ranuras.js'
import { arrancaRuntime, type RuntimeVivo } from '../sync/slo.js'
import { EMISOR_IDP, llavesIdp } from './idp-llaves.js'
import { actualizaDiarias, type DepsActualiza } from '../fuentes/jira/actualiza.js'
import { almacenEnCarpeta } from '../fuentes/jira/almacen.js'
import { arrancaJiraSimulado } from './jira-simulado.js'
import { llaveSecretosJira } from './llaves.js'
import { dirDe, DIR_LAB, DIR_TOOLS, TENANTS } from './tenants.js'

export const PUERTOS = { idp: 7401, mcp: 7410, a2a: 7420, web: 7430, colector: 7440 } as const
export const RECURSO_MCP = `http://127.0.0.1:${PUERTOS.mcp}/mcp`
export const RECURSO_A2A = `http://127.0.0.1:${PUERTOS.a2a}/a2a`
const COLECTOR = `http://127.0.0.1:${PUERTOS.colector}`
/** El secreto del colector: uno por arranque del laboratorio, lo reciben los emisores (frentes y runtimes) y nadie más. */
const SECRETO_COLECTOR = randomBytes(24).toString('hex')
const ROLES = ['admin_org', 'admin_datos', 'analista', 'direccion', 'aprobador', 'auditor'] as const
const NOMBRES: Record<string, string> = { admin_org: 'Ada (admin de organización)', admin_datos: 'Bruno (admin de datos)', analista: 'Carla (analista)', direccion: 'Diego (dirección)', aprobador: 'Elena (aprobadora)', auditor: 'Fer (auditor)' }
const ANILLO: Record<string, 'canario' | 'anillo-1' | 'anillo-2' | 'lts'> = { 'pool-1': 'anillo-1', 'pool-2': 'anillo-2', 'silo-occidente': 'lts', 'red-sureste': 'anillo-2' }
const TOPE_AGENTE: Record<string, number> = { 't-centro': 0.006 }

/** Lo que el índice dice antes de que un release se aplique: la versión la fija el sync, no la siembra. */
const VERSION_EN_INDICE = '0.0.0'

export async function siembra(base: Base): Promise<{ credencial: { id: string; secreto: string } }> {
  await migra(base)
  await siembraCatalogo(base)
  // El índice, de la MISMA constante con la que `alta` escribió la instantánea de cada tenant (RF-60 a RF-64). La
  // versión de cada aplicación la pone el release al aplicarse; aquí entra la del índice declarado.
  await siembraAplicaciones(base, APLICACIONES_LAB, MODULOS_LAB)
  for (const t of TENANTS) {
    await altaCelda(base, { id: t.celda, region: 'mx-lab', modo: t.modo, anillo: ANILLO[t.celda] ?? 'anillo-2' })
    await altaTenant(base, { id: t.id, nombre: t.nombre, modo: t.modo, celda: t.celda, rfc: t.rfc })
    for (const r of ROLES) await altaUsuario(base, { id: `${r}@${t.id}`, tenant: t.id, nombre: `${NOMBRES[r]} · ${t.id}`, roles: [r] })
    await fijaPresupuesto(base, t.id, 'agente-estudio-dashboards', TOPE_AGENTE[t.id] ?? 0.05)
    for (const a of INDICE_LAB[t.id] ?? []) {
      await ponEnIndice(base, { tenant: t.id, aplicacion: a.aplicacion, version: VERSION_EN_INDICE, alcance: a.alcance })
      for (const m of a.encendidos) await ponModulo(base, { tenant: t.id, aplicacion: a.aplicacion, modulo: m, encendido: true })
    }
  }
  // Un agente de soporte por tenant de pool: puede leer y PROPONER (cambio:proponer), nunca aprobar ni aplicar solo.
  for (const t of TENANTS.filter((x) => x.modo === 'pool')) {
    const r = join(DIR_LAB, 'credenciales', `agente-soporte-${t.id}.json`)
    if (existsSync(r)) continue
    const c = await emiteCredencial(base, { tenant: t.id, tipo: 'agente', sujeto: `agente-soporte@${t.id}`, alcance: ['datos:leer', 'cambio:proponer'], caduca: new Date(Date.now() + 30 * 864e5), motivo: 'agente de soporte del partner (laboratorio, F3)' })
    mkdirSync(join(DIR_LAB, 'credenciales'), { recursive: true, mode: 0o700 })
    writeFileSync(r, JSON.stringify({ id: c.id, secreto: await secretoDeCredencial(base, c.id) }), { mode: 0o600 })
  }
  const ruta = join(DIR_LAB, 'credenciales', 'agente-conciliador.json')
  if (existsSync(ruta)) return { credencial: JSON.parse(readFileSync(ruta, 'utf8')) as { id: string; secreto: string } }
  const c = await emiteCredencial(base, { tenant: 't-norte', tipo: 'agente', sujeto: 'agente-conciliador@t-norte', alcance: ['datos:leer'], caduca: new Date(Date.now() + 30 * 864e5), motivo: 'agente de conciliación del cliente (laboratorio)' })
  const secreto = await secretoDeCredencial(base, c.id)
  mkdirSync(join(DIR_LAB, 'credenciales'), { recursive: true, mode: 0o700 })
  writeFileSync(ruta, JSON.stringify({ id: c.id, secreto }), { mode: 0o600 })
  return { credencial: { id: c.id, secreto } }
}

/** Ingiere los reportes del sync (solo conteos y huellas) al plano de control, como el rol `t25_sync`. */
export async function ingiereReportes(base: Base): Promise<number> {
  const dir = join(DIR_LAB, 'reportes')
  const hechos = join(dir, '.ingeridos.json')
  const ya = new Set<string>(existsSync(hechos) ? (JSON.parse(readFileSync(hechos, 'utf8')) as string[]) : [])
  let n = 0
  for (const t of existsSync(dir) ? readdirSync(dir).filter((x) => x.startsWith('t-')) : []) {
    for (const a of readdirSync(join(dir, t)).sort()) {
      const clave = `${t}/${a}`
      if (ya.has(clave)) continue
      const r = JSON.parse(readFileSync(join(dir, t, a), 'utf8')) as { tenant: string; estado: string; version: string | null; informe: string | null; doradas: unknown; slo: unknown; motivo: string | null }
      const estado = r.estado === 'ancla_cambiada' ? 'firma_rechazada' : r.estado
      if (r.version && ['aplicado', 'revertido', 'preflight_rechazado', 'esperando_aprobacion', 'firma_rechazada', 'anillo_congelado'].includes(estado)) {
        await comoRol(base, 't25_sync', { tenant: r.tenant, roles: [] }, (s) => s.consulta('insert into t25.estado_release (tenant_id, version, canal, estado, informe) values ($1, $2, $3, $4, $5)', [r.tenant, r.version, 'reporte', estado, { informe: r.informe, doradas: r.doradas, slo: r.slo, motivo: r.motivo }]))
        n++
      }
      ya.add(clave)
    }
  }
  writeFileSync(hechos, JSON.stringify([...ya]))
  return n
}

/** El orquestador de celda: un runtime por tenant, reiniciado cuando su sync cambia la versión instalada. */
function orquestador(): { destino: (t: string) => DestinoTenant | null; vigila: () => Promise<string[]>; detiene: () => void } {
  const vivos = new Map<string, { rt: RuntimeVivo; version: string; dir: string }>()
  let ocupado = false
  const entorno = { T25_COLECTOR: COLECTOR, T25_COLECTOR_SECRETO: SECRETO_COLECTOR, ...(process.env['OPENROUTER_API_KEY'] ? { OPENROUTER_API_KEY: process.env['OPENROUTER_API_KEY'] } : {}) }
  return {
    destino: (t) => { const v = vivos.get(t); return v ? { url: v.rt.url, secreto: v.rt.secreto } : null },
    async vigila() {
      // Una vigilancia a la vez: dos solapadas arrancaban dos runtimes por tenant y uno quedaba huérfano (hallazgo 2026-11-21).
      if (ocupado) return []
      ocupado = true
      try { return await revisa() } finally { ocupado = false }
    },
    detiene: () => { for (const v of vivos.values()) v.rt.detiene() },
  }
  async function revisa(): Promise<string[]> {
      const cambios: string[] = []
      for (const t of TENANTS.filter((x) => x.modo !== 'en_su_red')) {
        const dir = dirDe(t.id)
        const a = leeActual(dir)
        const v = vivos.get(t.id)
        // Se reinicia si cambió la versión O la ubicación (mover de celda): el runtime corre del disco donde vive hoy.
        if (!a || (v?.version === a.version && v.dir === dir)) continue
        v?.rt.detiene()
        vivos.set(t.id, { rt: await arrancaRuntime(dir, rutas(dir).ranura(a.version), entorno), version: a.version, dir })
        cambios.push(`${t.id}@${a.version}`)
      }
      return cambios
  }
}

/** La estimación de una llamada del agente: el precio pineado del nivel «voz» × los tokens típicos de una vuelta. */
export function costeEstimado(entrada = 6000, salida = 1500): number {
  const r = JSON.parse(readFileSync(join(DIR_TOOLS, '..', '.claude', 'routing-modelos.json'), 'utf8')) as { niveles: Record<string, { precio: { entrada: number; salida: number } }> }
  const p = r.niveles['voz']!.precio
  return (entrada * p.entrada + salida * p.salida) / 1e6
}

/** La sala de aprobaciones, persistida en disco (append de decisiones: el estado entero se reescribe al cambiar). */
export function salaEnDisco(): Sala {
  const ruta = join(DIR_LAB, 'a2a', 'sala.json')
  mkdirSync(join(DIR_LAB, 'a2a'), { recursive: true })
  const sala: Sala = { estado: existsSync(ruta) ? (JSON.parse(readFileSync(ruta, 'utf8')) as EstadoSala) : salaVacia(), guarda: () => writeFileSync(ruta, JSON.stringify(sala.estado, null, 1)) }
  return sala
}

/** La llave que firma la Agent Card: distinta de la del IdP (un JWS de tarjeta no es un token). Fuera del repo. */
export function llavesTarjeta(): ParLlaves {
  const ruta = join(DIR_LAB, 'a2a', 'firma.json')
  if (!existsSync(ruta)) { const l = creaLlaves('a2a-tarjeta-1'); mkdirSync(join(DIR_LAB, 'a2a'), { recursive: true }); writeFileSync(ruta, JSON.stringify({ kid: l.kid, privada: l.privada.export({ format: 'jwk' }) }), { mode: 0o600 }) }
  const g = JSON.parse(readFileSync(ruta, 'utf8')) as { kid: string; privada: Record<string, unknown> }
  const privada = createPrivateKey({ key: g.privada as never, format: 'jwk' })
  return { kid: g.kid, privada, publica: createPublicKey(privada) }
}

/** Incidentes desde las trazas: cada span con error y huella es un incidente del grafo (tenant, huella, traza). */
export async function ingiereIncidentes(base: Base, desde: number): Promise<{ nuevos: number; hasta: number }> {
  const spans = leeSpans(join(DIR_LAB, 'obs', 'trazas.jsonl'))
  let nuevos = 0
  for (const s of spans.slice(desde)) {
    const a = (k: string): string | undefined => { const v = s.attributes.find((x) => x.key === k)?.value['stringValue']; return typeof v === 'string' ? v : undefined }
    const huella = a('t25.error.huella'); const tenant = a('t25.tenant')
    if (huella && tenant) { await registraIncidente(base, { tenant, huella, codigo: a('t25.error.codigo') ?? '', traza: s.traceId }); nuevos++ }
  }
  return { nuevos, hasta: spans.length }
}

export async function arranca(): Promise<void> {
  mkdirSync(join(DIR_LAB, 'control'), { recursive: true })
  const base = await basePglite({ dataDir: join(DIR_LAB, 'control', 'pg') })
  const { credencial } = await siembra(base)
  const llaves = llavesIdp()
  const llave = (kid: string) => (kid === llaves.kid ? llaves.publica : null)
  const orq = orquestador()
  console.log(`runtimes: ${(await orq.vigila()).join(' · ')}`)
  const jiraSimulado = await arrancaJiraSimulado({ vuelta: `http://127.0.0.1:${PUERTOS.web}/jira/vuelta` })
  // El freno de un 429 de cuota global lo comparten la diaria y las actualizaciones a mano de todas las superficies.
  const jira: DepsActualiza = { base, config: { auth: jiraSimulado.url, api: jiraSimulado.url, cliente: jiraSimulado.cliente }, llave: llaveSecretosJira(), almacen: almacenEnCarpeta((t) => dirDe(t)), freno: { hasta: 0 } }
  const colector = servidorColector({ archivo: join(DIR_LAB, 'obs', 'trazas.jsonl'), secreto: SECRETO_COLECTOR })
  colector.listen(PUERTOS.colector, '127.0.0.1')
  servidorIdp({ base, llaves, emisor: EMISOR_IDP, recursos: [RECURSO_MCP, RECURSO_A2A], clientes: [{ id: 'web-pool', nombre: 'Web de la pool', redirects: [`http://127.0.0.1:${PUERTOS.web}/callback`] }, { id: 'cli-mcp', nombre: 'Agente del cliente (MCP)', redirects: ['http://127.0.0.1:7499/callback'] }] }).listen(PUERTOS.idp, '127.0.0.1')
  servidorMcpRemoto({ base, emisor: EMISOR_IDP, recurso: RECURSO_MCP, llave, destino: orq.destino, costeEstimadoAgente: costeEstimado(), jira, obs: trazador({ servicio: 't25-mcp-remoto', colector: COLECTOR, secreto: SECRETO_COLECTOR }) }).listen(PUERTOS.mcp, '127.0.0.1')
  servidorWeb({ base, emisor: EMISOR_IDP, recursoMcp: RECURSO_MCP, origen: `http://127.0.0.1:${PUERTOS.web}`, llave, jira, obs: trazador({ servicio: 't25-web', colector: COLECTOR, secreto: SECRETO_COLECTOR }) }).listen(PUERTOS.web, '127.0.0.1')
  servidorA2A({ base, emisor: EMISOR_IDP, recurso: RECURSO_A2A, llaveIdp: llave, firma: llavesTarjeta(), destino: orq.destino, sala: salaEnDisco(), jira, obs: trazador({ servicio: 't25-a2a', colector: COLECTOR, secreto: SECRETO_COLECTOR }) }).listen(PUERTOS.a2a, '127.0.0.1')
  let leidos = 0
  const tic = setInterval(async () => {
    const inc = await ingiereIncidentes(base, leidos).catch(() => ({ nuevos: 0, hasta: leidos }))
    leidos = inc.hasta
    if (inc.nuevos) console.log(`incidentes desde las trazas: ${inc.nuevos}`)
    const c = await orq.vigila().catch((e: Error) => [`error: ${e.message}`])
    if (c.length) console.log(`orquestador: ${c.join(' · ')}`)
    const n = await ingiereReportes(base).catch(() => 0)
    if (n) console.log(`reportes del sync ingeridos: ${n}`)
  }, 2000)
  // La diaria de Jira: una revisión a la vez; a cada tenant le toca una vez al día, a su hora fija (D-13).
  let diariaEnCurso = false
  const diaria = setInterval(async () => {
    if (diariaEnCurso) return
    diariaEnCurso = true
    try {
      const hechas = await actualizaDiarias(jira)
      if (hechas.length) console.log(`jira, diaria: ${hechas.map((h) => `${h.tenant} ${h.resultado.estado}`).join(' · ')}`)
    } catch (e) {
      console.log(`jira, diaria: fallo interno (${e instanceof Error ? e.name : 'desconocido'})`)
    } finally { diariaEnCurso = false }
  }, 5 * 60_000)
  const fin = () => { clearInterval(tic); clearInterval(diaria); orq.detiene(); void jiraSimulado.cierra(); void base.cierra().then(() => process.exit(0)) }
  process.on('SIGTERM', fin); process.on('SIGINT', fin)
  console.log(JSON.stringify({ listo: true, puertos: PUERTOS, jiraSimulado: jiraSimulado.url, credencialAgente: credencial.id, reportes: await ingiereReportes(base) }))
}

if (process.argv[1]?.endsWith('servidor.js')) await arranca()
