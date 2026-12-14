/**
 * El preflight EN SOMBRA: todo lo que el release haría, hecho sobre una copia, con el código de la versión nueva. Nada
 * de esto toca la ranura que corre. El resultado es un informe con veredicto y huella; la aprobación del admin firma
 * ESA huella, así que aprobar un informe no aprueba otro.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { canonico, sha256 } from '../contrato/generadores.js'
import { clasifica, saltoCubre } from '../contrato/compara.js'
import type { Release } from '../release/manifiesto.js'
import type { Verificado } from '../release/verifica.js'
import { abrePuerto, componeProyecto, construyeCapa, manifiestoSemantico, type Construccion } from '../semantica/capa.js'
import { diffSemantico, type DiffSemantico } from '../semantica/diff.js'
import { evaluaDoradas, type DoradasTenant, type FilaDorada } from '../semantica/doradas.js'
import type { IndiceInstantanea } from '../control/indice.js'
import { abreRuntime, leeContratos } from '../runtime/tenant.js'
import { aplicaMigraciones, planMigraciones, type Plan } from './migraciones.js'
import { enRanura, leeActual, leeConfig, rutas } from './ranuras.js'
import { regresion, type ResultadoRegresion } from './regresion.js'

export const DIR_PRODUCTO: Readonly<Record<string, string>> = { oraculo: 'oraculo-empresarial', estudio: 'estudio-dashboards', plataforma: 'plataforma' }

export interface Informe {
  readonly tenant: string
  readonly desde: string | null
  readonly hacia: string
  readonly firmante: string
  readonly notas: string
  readonly migraciones: Pick<Plan, 'saltadas' | 'rechazo'> & { aplicar: string[] }
  readonly capa: Construccion | null
  readonly diff: DiffSemantico | null
  readonly doradas: readonly FilaDorada[]
  readonly contrato: Record<string, { cambio: string; motivos: string[]; desde: string | null; hasta: string; cubre: boolean; huellaCoincide: boolean }>
  /** RF-66: las aplicaciones y módulos del índice del tenant frente a este release. `null`: el tenant no lo declaró. */
  readonly indice: {
    readonly tomada: string
    readonly aplicaciones: readonly {
      aplicacion: string; encendidos: readonly string[]; desde: string | null; hasta: string | null; tocada: boolean
      /** Por qué la toca: su versión cambia, o cambia el paquete semántico que esa aplicación consume. */
      porque: 'version' | 'semantica' | null
      semantica: { desde: string | null; hasta: string } | null
    }[]
  } | null
  readonly regresion: ResultadoRegresion | null
  readonly runtime: Release['runtime']
  readonly limites: readonly string[]
  readonly veredicto: 'aplicable' | 'rechazado'
  readonly motivos: readonly string[]
  readonly sha256: string
}

/**
 * RF-66: cruza el índice del tenant con los productos del release. «Tocada» es que el release trae esa aplicación con
 * una versión distinta de la instalada. Una aplicación del índice que este release NO trae sale con `hasta: null`: el
 * tenant tiene encendido algo que esta versión no entrega, y el admin tiene que verlo antes de aprobar.
 * Si el tenant no declaró su índice, devuelve `null` — el informe dirá «sin índice declarado», nunca «ninguna».
 */
function indiceFrenteAlRelease(dirTenant: string, release: Release, instalado: Release | null): Informe['indice'] {
  const ruta = rutas(dirTenant).indice
  if (!existsSync(ruta)) return null
  const snap = JSON.parse(readFileSync(ruta, 'utf8')) as IndiceInstantanea
  return {
    tomada: snap.tomada,
    aplicaciones: snap.aplicaciones.map((a) => {
      const desde = instalado?.productos[a.aplicacion]?.version ?? null
      const hasta = release.productos[a.aplicacion]?.version ?? null
      const porVersion = hasta !== null && hasta !== desde
      // La capa semántica va versionada APARTE: un release puede dejar la versión del Estudio igual y aun así cambiar
      // lo que responde. Quien la consume lo declara su catálogo; aquí solo se lee.
      const semDesde = instalado?.semantica.version ?? null
      const porSemantica = a.usaSemantica && hasta !== null && release.semantica.version !== semDesde
      return {
        aplicacion: a.aplicacion, encendidos: [...a.encendidos], desde, hasta,
        tocada: porVersion || porSemantica,
        porque: porVersion ? ('version' as const) : porSemantica ? ('semantica' as const) : null,
        semantica: porSemantica ? { desde: semDesde, hasta: release.semantica.version } : null,
      }
    }),
  }
}

const LIMITES = [
  'El preflight comprueba CORRECCIÓN (cifras, contrato, migraciones, conducta) sobre una copia, sin la carga real: la latencia y la memoria bajo carga las vigila el SLO después de aplicar.',
  'Las consultas doradas cubren seis cifras de ventas y pedidos; una métrica que ninguna toca solo aparece en el diff semántico.',
]

const leeTableros = (dir: string): Record<string, unknown> => (existsSync(dir) ? Object.fromEntries(readdirSync(dir).filter((a) => a.endsWith('.json')).map((a) => [a.replace(/\.json$/, ''), JSON.parse(readFileSync(join(dir, a), 'utf8'))])) : {})

/** Extrae los productos y el manifiesto en la sombra; copia el estado de la ranura actual (o lo ingiere si es la primera). */
async function preparaSombra(dirTenant: string, v: Verificado, sombra: string, actual: string | null): Promise<void> {
  rmSync(sombra, { recursive: true, force: true })
  const r = enRanura(sombra)
  for (const [n, p] of Object.entries(v.release.productos)) {
    const destino = join(r.productos, DIR_PRODUCTO[n] ?? n)
    mkdirSync(destino, { recursive: true })
    const tgz = join(sombra, `${n}.tgz`)
    writeFileSync(tgz, v.artefactos.get(p.artefacto.archivo)!)
    const { execFileSync } = await import('node:child_process')
    execFileSync('tar', ['-xzf', tgz, '-C', destino])
    rmSync(tgz)
  }
  writeFileSync(r.release, v.bytes)
  if (actual) {
    const a = enRanura(actual)
    cpSync(a.oraculoHome, r.oraculoHome, { recursive: true })
    if (existsSync(a.estudioAlmacen)) cpSync(a.estudioAlmacen, r.estudioAlmacen, { recursive: true })
    return
  }
  const cfg = leeConfig(dirTenant)
  const { pathToFileURL } = await import('node:url')
  const { ejecutarHerramientaMcp } = (await import(pathToFileURL(join(r.oraculo, 'src', 'mcp.ts')).href)) as { ejecutarHerramientaMcp: (a: unknown, n: string, x: Record<string, unknown>) => Promise<{ isError?: boolean; content: { text: string }[] }> }
  const { AlmacenSqliteLocal } = (await import(pathToFileURL(join(r.oraculo, 'src', 'almacen', 'sqlite-local.ts')).href)) as { AlmacenSqliteLocal: new (o: object) => unknown }
  const res = await ejecutarHerramientaMcp(new AlmacenSqliteLocal({ rutaDb: r.oraculoDb, rutaBlobs: join(r.oraculoHome, 'blobs') }), 'oraculo_ingestar_carpeta', { rutaCarpeta: rutas(dirTenant).oraculoFuente, rfcEmpresa: cfg.rfc })
  if (res.isError) throw new Error(`ingesta inicial del Oráculo: ${res.content[0]?.text}`)
}

function revisaContratos(rel: Release, sombra: string, actual: string | null, instalado: Release | null): Informe['contrato'] {
  const nuevos = leeContratos(sombra)
  const viejos = actual ? leeContratos(actual) : null
  const out: Informe['contrato'] = {}
  for (const p of ['oraculo', 'estudio', 'plataforma'] as const) {
    const c = viejos ? clasifica(viejos[p], nuevos[p]) : { cambio: 'ninguno' as const, motivos: ['instalación inicial'] }
    const desde = instalado?.productos[p]?.version ?? null
    const hasta = rel.productos[p]!.version
    const huellaReal = sha256(canonico({ producto: p, herramientas: nuevos[p] }))
    out[p] = { ...c, desde, hasta, cubre: desde ? saltoCubre(desde, hasta, c.cambio) : true, huellaCoincide: huellaReal === rel.productos[p]!.contrato.huella && huellaReal === nuevos.huellas[p] }
  }
  return out
}

function veredicto(i: Omit<Informe, 'veredicto' | 'motivos' | 'sha256'>): string[] {
  const m: string[] = []
  if (i.migraciones.rechazo) m.push(`migraciones: ${i.migraciones.rechazo}`)
  if (i.capa && !i.capa.dbt.ok) m.push(`dbt build/test: ${i.capa.dbt.resumen}`)
  if (i.capa && !i.capa.mf.ok) m.push(`MetricFlow: ${i.capa.mf.resumen}`)
  for (const d of i.doradas.filter((x) => x.veredicto === 'distinta')) m.push(`consulta dorada ${d.id}: esperado ${d.esperado}, obtenido ${d.obtenido ?? 'sin dato'}, sin explicación en el release`)
  for (const [p, c] of Object.entries(i.contrato)) {
    if (!c.huellaCoincide) m.push(`contrato de ${p}: la huella del release no es la del artefacto`)
    if (!c.cubre) m.push(`contrato de ${p}: cambio ${c.cambio} (${c.motivos.join('; ')}) y el release declara ${c.desde} → ${c.hasta}`)
  }
  if (i.regresion && !i.regresion.ok) m.push(...i.regresion.fallas.map((f) => `regresión: ${f}`))
  return m
}

export async function preflight(dirTenant: string, v: Verificado, o: { corte: string; datosTenant?: string } = { corte: '2026-09' }): Promise<Informe> {
  const cfg = leeConfig(dirTenant)
  const actual = leeActual(dirTenant)
  const ranuraActual = actual ? rutas(dirTenant).ranura(actual.version) : null
  const instalado = ranuraActual ? (JSON.parse(readFileSync(enRanura(ranuraActual).release, 'utf8')) as Release) : null
  const sombra = rutas(dirTenant).sombra(v.release.version)
  await preparaSombra(dirTenant, v, sombra, ranuraActual)
  const r = enRanura(sombra)
  const sql = (archivo: string) => v.artefactos.get(archivo)!.toString('utf8')
  const plan = planMigraciones(r.oraculoDb, v.release, { inicial: !actual })
  if (!plan.rechazo) aplicaMigraciones(r.oraculoDb, v.release, plan, sql)
  const semTgz = join(sombra, 'semantica.tgz')
  writeFileSync(semTgz, v.artefactos.get(v.release.semantica.artefacto.archivo)!)
  componeProyecto(semTgz, rutas(dirTenant).overlay, r.semantica)
  rmSync(semTgz)
  const datos = o.datosTenant ?? rutas(dirTenant).datos
  const capa = await construyeCapa(r.estudio, r.semantica, { datos, duckdb: r.warehouse })
  const tableros = leeTableros(rutas(dirTenant).tableros)
  const diff = capa.dbt.ok && ranuraActual ? diffSemantico(manifiestoSemantico(enRanura(ranuraActual).semantica), manifiestoSemantico(r.semantica), tableros) : capa.dbt.ok ? diffSemantico({}, manifiestoSemantico(r.semantica), tableros) : null
  const doradasTenant = JSON.parse(readFileSync(rutas(dirTenant).doradas, 'utf8')) as DoradasTenant
  let doradas: FilaDorada[] = []
  let reg: ResultadoRegresion | null = null
  if (capa.dbt.ok && capa.mf.ok) {
    const puerto = await abrePuerto(r.estudio, r.semantica, { datos, duckdb: r.warehouse }, 1)
    try { await puerto.listo; doradas = await evaluaDoradas(puerto, doradasTenant, v.release.semantica.explicaciones) } finally { await puerto.cierra?.() }
    const rt = await abreRuntime(sombra, { datos, procesos: 1, tableros, corte: o.corte })
    try { reg = await regresion(rt, doradasTenant) } finally { await rt.cierra() }
  }
  const base = {
    tenant: cfg.tenant, desde: actual?.version ?? null, hacia: v.release.version, firmante: v.principal, notas: v.release.notas,
    migraciones: { aplicar: plan.aplicar.map((m) => m.id), saltadas: plan.saltadas, rechazo: plan.rechazo },
    capa, diff, doradas, contrato: revisaContratos(v.release, sombra, ranuraActual, instalado), indice: indiceFrenteAlRelease(dirTenant, v.release, instalado), regresion: reg, runtime: v.release.runtime, limites: LIMITES,
  }
  const motivos = veredicto(base)
  const sinHuella = { ...base, veredicto: motivos.length ? ('rechazado' as const) : ('aplicable' as const), motivos }
  const informe: Informe = { ...sinHuella, sha256: sha256(canonico(sinHuella)) }
  mkdirSync(join(dirTenant, 'sync', 'informes'), { recursive: true })
  writeFileSync(rutas(dirTenant).informe(v.release.version), `${JSON.stringify(informe, null, 1)}\n`)
  return informe
}
