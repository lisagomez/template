/**
 * El constructor de releases del laboratorio: empaqueta cada producto AUTOCONTENIDO (su código y sus dependencias
 * pineadas, para que el tenant en su red no necesite red), el paquete semántico versionado, las migraciones, el SBOM
 * (CycloneDX 1.6) y la procedencia (in-toto + SLSA v1), escribe `release.json`, lo firma y mueve el puntero del canal.
 *
 * Honesto con lo que es: un builder LOCAL, no hermético ni aislado. La procedencia lo dice (SLSA Build L1 a lo sumo).
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { clasifica, saltoCubre } from '../contrato/compara.js'
import { aArchivoGenerado, canonico, sha256, sinPrefijo } from '../contrato/generadores.js'
import type { HerramientaMcp } from '../contrato/tipos.js'
import { CONTRATO_ESTUDIO } from '../contratos/estudio.js'
import { CONTRATO_PLATAFORMA } from '../contratos/plataforma.js'
import { comparaVersion, type Artefacto, type Canal, type Release } from '../release/manifiesto.js'
import { NS_CANAL, NS_CELDA, NS_RELEASE } from '../release/verifica.js'
import { firma, LLAVE_RELEASE } from './llaves.js'
import { defRelease, type DefRelease } from './releases.js'
import { DIR_GN, DIR_LAB, DIR_TOOLS } from './tenants.js'

const RAIZ = join(DIR_TOOLS, '..')
const MIGRACIONES = join(DIR_TOOLS, 'plataforma', 'laboratorio', 'migraciones-tenant')
export const DIR_REGISTRO = join(DIR_LAB, 'registro')

const sinBasura = (src: string) => !/(^|\/)(node_modules|target|logs|\.oraculo|\.user\.yml|package-lock\.json)(\/|$)/.test(src)
const leeJson = <T>(ruta: string): T => JSON.parse(readFileSync(ruta, 'utf8')) as T

/** tar.gz determinista: mismo contenido, mismos bytes (orden, fechas y dueños fijos; gzip sin nombre ni hora). */
function tgz(dir: string, destino: string): Artefacto {
  const tar = execFileSync('tar', ['--sort=name', '--mtime=@0', '--owner=0', '--group=0', '--numeric-owner', '-cf', '-', '-C', dir, '.'], { maxBuffer: 512 * 1024 * 1024 })
  const gz = spawnSync('gzip', ['-n', '-9'], { input: tar, maxBuffer: 512 * 1024 * 1024 }).stdout
  writeFileSync(destino, gz)
  return { archivo: destino.split('/').pop()!, sha256: sha256(gz), bytes: gz.length }
}

function conZod(staging: string): void {
  cpSync(join(RAIZ, 'node_modules', 'zod'), join(staging, 'node_modules', 'zod'), { recursive: true })
}

function stagingOraculo(st: string, d: DefRelease): { version: string; huella: string; herramientas: number } {
  const src = join(DIR_TOOLS, 'oraculo-empresarial')
  for (const x of ['src', 'package.json', 'README.md', 'CAMBIOS.md']) cpSync(join(src, x), join(st, x), { recursive: true, filter: sinBasura })
  const ruta = join(st, 'src', 'contrato.generado.json')
  const c = leeJson<{ producto: string; version: string; huella: string; herramientas: { name: string }[] }>(ruta)
  if (d.contratoRoto) {
    c.herramientas = c.herramientas.filter((h) => h.name !== d.contratoRoto!.quita)
    c.version = d.contratoRoto.versionDeclarada
    c.huella = `sha256:${sha256(canonico({ producto: c.producto, herramientas: c.herramientas }))}`
    writeFileSync(ruta, `${JSON.stringify(c, null, 2)}\n`)
    const pkg = leeJson<Record<string, unknown>>(join(st, 'package.json'))
    writeFileSync(join(st, 'package.json'), `${JSON.stringify({ ...pkg, version: d.contratoRoto.versionDeclarada }, null, 2)}\n`)
  }
  return { version: leeJson<{ version: string }>(join(st, 'package.json')).version, huella: sinPrefijo(c.huella), herramientas: c.herramientas.length }
}

function stagingEstudio(st: string): { version: string; huella: string; herramientas: number } {
  const src = join(DIR_TOOLS, 'estudio-dashboards')
  cpSync(join(src, 'dist'), join(st, 'dist'), { recursive: true })
  for (const x of ['servidor_mf.py', 'requirements.in', 'requirements.lock']) cpSync(join(src, 'semantica', x), join(st, 'semantica', x))
  for (const x of ['package.json', 'README.md']) cpSync(join(src, x), join(st, x))
  conZod(st)
  const g = aArchivoGenerado(CONTRATO_ESTUDIO) as { huella: string; herramientas: unknown[] }
  writeFileSync(join(st, 'contrato.generado.json'), `${JSON.stringify(g, null, 2)}\n`)
  return { version: leeJson<{ version: string }>(join(st, 'package.json')).version, huella: sinPrefijo(g.huella), herramientas: g.herramientas.length }
}

function stagingPlataforma(st: string): { version: string; huella: string; herramientas: number } {
  const src = join(DIR_TOOLS, 'plataforma')
  for (const x of ['dist', 'migraciones', 'package.json']) cpSync(join(src, x), join(st, x), { recursive: true })
  conZod(st)
  const version = leeJson<{ version: string }>(join(st, 'package.json')).version
  if (version !== CONTRATO_PLATAFORMA.version) throw new Error(`plataforma ${version} y su contrato ${CONTRATO_PLATAFORMA.version} no coinciden`)
  const g = aArchivoGenerado(CONTRATO_PLATAFORMA) as { huella: string; herramientas: unknown[] }
  writeFileSync(join(st, 'contrato.generado.json'), `${JSON.stringify(g, null, 2)}\n`)
  return { version, huella: sinPrefijo(g.huella), herramientas: g.herramientas.length }
}

function stagingSemantica(st: string, d: DefRelease): void {
  cpSync(join(DIR_GN, 'golfo_norte'), st, { recursive: true, filter: sinBasura })
  for (const p of d.semantica.parches) {
    const ruta = join(st, p.archivo)
    const t = readFileSync(ruta, 'utf8')
    if (!t.includes(p.busca)) throw new Error(`parche de ${d.version}: no encuentro el ancla en ${p.archivo}`)
    writeFileSync(ruta, t.replace(p.busca, p.pon))
  }
  if (d.semantica.archivos) {
    const origen = join(DIR_TOOLS, 'plataforma', 'laboratorio', d.semantica.archivos)
    for (const a of readdirSync(origen, { recursive: true, withFileTypes: true }).filter((x) => x.isFile())) {
      const rel = join(a.parentPath, a.name).slice(origen.length + 1)
      if (existsSync(join(st, rel))) throw new Error(`paquete de ${d.version}: ${rel} ya existe en la base; los archivos del release solo añaden`)
      mkdirSync(join(st, rel, '..'), { recursive: true })
      cpSync(join(origen, rel), join(st, rel))
    }
  }
  writeFileSync(join(st, 'PAQUETE.json'), `${JSON.stringify({ paquete: 'golfo-norte-base', version: d.semantica.version }, null, 2)}\n`)
}

function lockPython(): { name: string; version: string; hashes: string[] }[] {
  const out: { name: string; version: string; hashes: string[] }[] = []
  for (const l of readFileSync(join(DIR_TOOLS, 'estudio-dashboards', 'semantica', 'requirements.lock'), 'utf8').split('\n')) {
    const m = l.match(/^([A-Za-z0-9_.-]+)==([^\s\\]+)/)
    if (m) out.push({ name: m[1]!, version: m[2]!, hashes: [] })
    const h = l.match(/--hash=sha256:([0-9a-f]{64})/)
    if (h && out.length) out[out.length - 1]!.hashes.push(h[1]!)
  }
  return out
}

function sbom(dir: string, version: string, productos: Record<string, { version: string; artefacto: Artefacto }>): Artefacto {
  const zod = leeJson<{ version: string }>(join(RAIZ, 'node_modules', 'zod', 'package.json')).version
  const componentes = [
    ...Object.entries(productos).map(([n, p]) => ({ type: 'application', name: `@tu-scope/${n}`, version: p.version, hashes: [{ alg: 'SHA-256', content: p.artefacto.sha256 }] })),
    { type: 'library', name: 'zod', version: zod, purl: `pkg:npm/zod@${zod}` },
    ...lockPython().map((p) => ({ type: 'library', name: p.name, version: p.version, purl: `pkg:pypi/${p.name.toLowerCase()}@${p.version}`, hashes: p.hashes.slice(0, 1).map((content) => ({ alg: 'SHA-256', content })) })),
  ]
  const doc = { bomFormat: 'CycloneDX', specVersion: '1.6', version: 1, metadata: { component: { type: 'application', name: 't25-release', version } }, components: componentes }
  const ruta = join(dir, 'sbom.cdx.json')
  writeFileSync(ruta, `${JSON.stringify(doc, null, 1)}\n`)
  return { archivo: 'sbom.cdx.json', sha256: sha256(readFileSync(ruta)), bytes: statSync(ruta).size }
}

function procedencia(dir: string, d: DefRelease, commit: string, sujetos: Artefacto[], inicio: string): Artefacto {
  const doc = {
    _type: 'https://in-toto.io/Statement/v1',
    subject: sujetos.map((a) => ({ name: a.archivo, digest: { sha256: a.sha256 } })),
    predicateType: 'https://slsa.dev/provenance/v1',
    predicate: {
      buildDefinition: { buildType: 'https://t25.lab/build/release/v1', externalParameters: { version: d.version, defecto: d.defecto ?? null, arbolLimpio: !execFileSync('git', ['-C', RAIZ, 'status', '--porcelain', '--', 'tools/'], { encoding: 'utf8' }).trim() }, resolvedDependencies: [{ uri: 'git+file://template', digest: { gitCommit: commit } }] },
      runDetails: { builder: { id: 't25-lab-builder: local, no hermético, sin aislamiento (SLSA Build L1 a lo sumo)' }, metadata: { startedOn: inicio, finishedOn: new Date().toISOString() } },
    },
  }
  const ruta = join(dir, 'procedencia.intoto.json')
  writeFileSync(ruta, `${JSON.stringify(doc, null, 1)}\n`)
  return { archivo: 'procedencia.intoto.json', sha256: sha256(readFileSync(ruta)), bytes: statSync(ruta).size }
}

function migraciones(dir: string, ids: readonly string[]): Release['migraciones'] {
  return ids.map((id) => {
    const archivo = `${id}.sql`
    cpSync(join(MIGRACIONES, archivo), join(dir, archivo))
    const fase = id.includes('_contract_') ? 'contract' : 'expand'
    return { id, fase, objeto: id.replace(/^\d{3}_(expand|contract)_/, ''), sha256: sha256(readFileSync(join(dir, archivo))), archivo }
  })
}

function modelosPineados(): Record<string, string> {
  const r = leeJson<{ niveles: Record<string, { modelo: string }> }>(join(RAIZ, '.claude', 'routing-modelos.json'))
  return Object.fromEntries(Object.entries(r.niveles).map(([n, v]) => [n, v.modelo]))
}

export interface OpcionesConstruye {
  readonly registro?: string; readonly canales?: readonly Canal[]; readonly llave?: string; readonly validate?: 'verde' | 'no_corrido'; readonly expiraDias?: number
  /** Una variante declarada fuera del catálogo (pruebas): por omisión, la del catálogo para `version`. */
  readonly def?: DefRelease
}

/** Dónde lleva cada producto su contrato generado, dentro de su staging y de su tgz. */
const CONTRATO_EN: Readonly<Record<string, string>> = { oraculo: 'src/contrato.generado.json', estudio: 'contrato.generado.json', plataforma: 'contrato.generado.json' }
interface ContratoProducto { readonly version: string; readonly herramientas: readonly HerramientaMcp[] }

/** El contrato de cada producto de un release publicado, leído de su tgz. Falla CERRADO: si no se puede leer, lanza. */
export function contratosDe(registro: string, version: string): Record<string, ContratoProducto> {
  const dir = join(registro, 'releases', version)
  const out: Record<string, ContratoProducto> = {}
  for (const [p, prod] of Object.entries(leeJson<Release>(join(dir, 'release.json')).productos)) {
    const r = spawnSync('tar', ['-xzOf', join(dir, prod.artefacto.archivo), `./${CONTRATO_EN[p]}`], { maxBuffer: 64 * 1024 * 1024 })
    if (r.status === 0) out[p] = { version: prod.version, herramientas: (JSON.parse(r.stdout.toString('utf8')) as { herramientas: HerramientaMcp[] }).herramientas }
    // La plataforma no traía contrato antes de 0.2.0 (como `leeContratos`): cero herramientas. Cualquier otro fallo, cerrado.
    else if (p === 'plataforma' && comparaVersion(prod.version, '0.2.0') < 0) out[p] = { version: prod.version, herramientas: [] }
    else throw new Error(`no se puede leer el contrato de ${p} en el release ${version}: ${r.stderr.toString('utf8').trim().slice(0, 160) || `estado ${r.status}`}`)
  }
  return out
}

/**
 * Los productos de un release publicado que NO sirven de base: los de un defecto de contrato sembrado (su procedencia
 * firmada lo dice). Ningún tenant lo tiene instalado, porque el preflight lo rechaza, y como base bloqueaba todo lo que
 * viniera con un Oráculo más bajo: el 1.4.0 declara 1.7.0 (revisor fresco, 2026-11-25).
 */
function sinBase(registro: string, version: string): readonly string[] {
  const dir = join(registro, 'releases', version)
  const proc = leeJson<{ procedencia: { archivo: string } }>(join(dir, 'release.json')).procedencia.archivo
  const defecto = leeJson<{ predicate?: { buildDefinition?: { externalParameters?: { defecto?: string | null } } } }>(join(dir, proc)).predicate?.buildDefinition?.externalParameters?.defecto
  return defecto === 'contrato' ? ['oraculo'] : []
}

/** Los releases publicados desde los que un tenant puede llegar a `version`: los anteriores, desde `minimo` si lo hay. */
function alcanzables(registro: string, version: string, minimo: string | null): string[] {
  const dir = join(registro, 'releases')
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((v) => existsSync(join(dir, v, 'release.json')) && comparaVersion(v, version) < 0 && (!minimo || comparaVersion(v, minimo) >= 0))
}

/**
 * Ningún release declara menos cambio de contrato del que trae frente a CUALQUIER release desde el que un tenant puede
 * llegar a él: el preflight de ese tenant lo rechazaría, y un release publicado ya no se rehace (el 1.9.0 del 2026-11-24
 * declaró como parche un cambio mayor). No basta el que sirve hoy el canal: un tenant puede seguir en uno anterior
 * (revisor fresco, 2026-11-25). Con las MISMAS funciones que el preflight. `omite`: los productos de un defecto de
 * contrato SEMBRADO, que tiene que parar el preflight del tenant y no el constructor.
 */
export function revisaSaltos(registro: string, version: string, minimo: string | null, nuevos: Record<string, ContratoProducto>, omite: readonly string[] = []): void {
  for (const v of alcanzables(registro, version, minimo)) {
    const viejos = contratosDe(registro, v)
    const fuera = sinBase(registro, v)
    for (const [p, n] of Object.entries(nuevos)) {
      const x = viejos[p]
      if (!x || omite.includes(p) || fuera.includes(p)) continue
      const { cambio, motivos } = clasifica(x.herramientas, n.herramientas)
      if (!saltoCubre(x.version, n.version, cambio)) throw new Error(`${p}: cambio ${cambio} frente al release ${v} (${motivos.join('; ')}) y ${version} declara ${x.version} → ${n.version}: sube la versión`)
    }
  }
}

const PRODUCTO_EN_NOTAS: Readonly<Record<string, string>> = { 'oráculo': 'oraculo', estudio: 'estudio', plataforma: 'plataforma' }

/**
 * Las notas las lee el admin en el informe antes de aprobar. Las escribe una persona, pero las versiones de los productos
 * las pone el código de `tools/` al construir: si las notas nombran «Oráculo 1.6.0» y el release lleva el 2.0.0, el
 * informe miente (pasó al construir el 1.0.0 en un laboratorio nuevo). Falla cerrado antes de escribir nada.
 */
export function revisaNotas(version: string, notas: string, productos: Readonly<Record<string, string>>): void {
  for (const [, nombre, v] of notas.matchAll(/\b(Oráculo|Estudio|Plataforma)\s+(\d+\.\d+\.\d+)/giu)) {
    const p = PRODUCTO_EN_NOTAS[nombre!.toLowerCase()]!
    if (productos[p] !== v) throw new Error(`las notas de ${version} dicen «${nombre} ${v}» y el release lleva ${p}@${productos[p] ?? '—'}: corrige las notas, que el admin las lee antes de aprobar`)
  }
}

/** Monta cada producto en `tmp` y revisa sus saltos de contrato y sus notas ANTES de escribir nada en el registro. */
function montaProductos(tmp: string, d: DefRelease, registro: string, omite: readonly string[]) {
  const meta = { oraculo: stagingOraculo, estudio: (st: string) => stagingEstudio(st), plataforma: (st: string) => stagingPlataforma(st) } as const
  const montados = Object.entries(meta).map(([n, f]) => { const st = join(tmp, n); mkdirSync(st, { recursive: true }); return { n, st, m: f(st, d) } })
  revisaSaltos(registro, d.version, d.minimoInstalado, Object.fromEntries(montados.map(({ n, st, m }) => [n, { version: m.version, herramientas: leeJson<{ herramientas: HerramientaMcp[] }>(join(st, CONTRATO_EN[n]!)).herramientas }])), omite)
  revisaNotas(d.version, d.notas, Object.fromEntries(montados.map(({ n, m }) => [n, m.version])))
  return montados
}

/** Escribe y firma `release.json` con sus artefactos en `dir`. */
function escribeRelease(dir: string, tmp: string, d: DefRelease, montados: ReturnType<typeof montaProductos>, o: OpcionesConstruye, inicio: string): Release {
  const productos: Release['productos'] = {}
  for (const { n, st, m } of montados) productos[n] = { version: m.version, contrato: { huella: m.huella, herramientas: m.herramientas }, artefacto: tgz(st, join(dir, `${n}-${m.version}.tgz`)) }
  stagingSemantica(join(tmp, 'semantica'), d)
  const sem = tgz(join(tmp, 'semantica'), join(dir, `semantica-${d.semantica.version}.tgz`))
  const migs = migraciones(dir, d.migraciones)
  const commit = execFileSync('git', ['-C', RAIZ, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  const sujetos = [...Object.values(productos).map((p) => p.artefacto), sem]
  const release: Release = {
    esquema: 't25.release/v1', version: d.version, publicado: new Date().toISOString(), minimoInstalado: d.minimoInstalado, productos,
    semantica: { paquete: 'golfo-norte-base', version: d.semantica.version, artefacto: sem, explicaciones: d.semantica.explicaciones ?? {} },
    migraciones: migs,
    runtime: { metricflow: { procesos: d.procesos }, slo: { errorMax: 0.01, p95Ms: null, memoriaMb: 1536 } },
    modelos: modelosPineados(),
    protocolos: { mcp: ['2025-06-18', '2026-07-28'], a2a: ['1.0'] },
    validate: { commit, gates: sha256(readFileSync(join(RAIZ, '.claude', 'gates.json'))), resultado: o.validate ?? 'no_corrido', fecha: null },
    sbom: sbom(dir, d.version, productos),
    procedencia: procedencia(dir, d, commit, sujetos, inicio),
    notas: d.notas,
    ...(d.arreglo ? { tipo: 'arreglo' as const } : {}),
  }
  writeFileSync(join(dir, 'release.json'), `${JSON.stringify(release, null, 1)}\n`)
  firma(join(dir, 'release.json'), NS_RELEASE, o.llave ?? LLAVE_RELEASE)
  return release
}

/** Construye, firma y publica un release en el registro; mueve los punteros de `canales`. Devuelve el manifiesto. */
export function construyeRelease(version: string, o: OpcionesConstruye = {}): Release {
  const d = o.def ?? defRelease(version)
  if (d.version !== version) throw new Error(`la variante declarada es ${d.version}, no ${version}`)
  const registro = o.registro ?? DIR_REGISTRO
  const dir = join(registro, 'releases', d.version)
  // Un release publicado es INMUTABLE: misma versión, mismos bytes. Rehacerlo en el mismo número cambia lo que un tenant
  // ya verificó (hallazgo del goal: durante el desarrollo se rehicieron versiones publicadas).
  if (existsSync(join(dir, 'release.json'))) throw new Error(`${d.version} ya está publicado en el registro: un release no se rehace en el mismo número; sube la versión`)
  // La procedencia apunta a un commit: con cambios sin commit en tools/, mentiría (hallazgo: 1.7.1 se construyó así).
  const sucio = execFileSync('git', ['-C', RAIZ, 'status', '--porcelain', '--', 'tools/'], { encoding: 'utf8' }).trim()
  if (sucio && process.env['T25_PERMITE_SUCIO'] !== '1') throw new Error(`hay cambios sin commit en tools/: la procedencia apuntaría a un commit que no es este código\n${sucio.split('\n').slice(0, 5).join('\n')}`)
  // El defecto de contrato sembrado solo toca el Oráculo (`contratoRoto`): los otros productos se siguen revisando.
  const omite = d.defecto === 'contrato' && d.contratoRoto ? ['oraculo'] : []
  const inicio = new Date().toISOString()
  const tmp = mkdtempSync(join(tmpdir(), `t25-build-${d.version}-`))
  let release: Release
  try {
    const montados = montaProductos(tmp, d, registro, omite)
    mkdirSync(dir, { recursive: true })
    // Un fallo a media escritura (sin llaves, sin disco) no deja un release a medias que bloquee su número.
    try { release = escribeRelease(dir, tmp, d, montados, o, inicio) } catch (e) { rmSync(dir, { recursive: true, force: true }); throw e }
  } finally { rmSync(tmp, { recursive: true, force: true }) }
  for (const c of o.canales ?? []) publicaCanal(registro, c, d.version, o.llave, o.expiraDias, omite)
  return release
}

/** Publica el estado FIRMADO de una celda (congelada o no). Descongelar es una persona con la llave: gate humano. */
export function publicaCelda(registro: string, celda: string, congelada: boolean, motivo: string, llave = LLAVE_RELEASE, dias = 30): void {
  mkdirSync(join(registro, 'celdas'), { recursive: true })
  const ruta = join(registro, 'celdas', `${celda}.json`)
  const ahora = new Date()
  writeFileSync(ruta, `${JSON.stringify({ esquema: 't25.celda/v1', celda, congelada, motivo, desde: ahora.toISOString(), expira: new Date(ahora.getTime() + dias * 864e5).toISOString() }, null, 1)}\n`)
  rmSync(`${ruta}.sig`, { force: true })
  firma(ruta, NS_CELDA, llave)
}

/**
 * Mueve el puntero de un canal a `version` (firmado, con caducidad). Es el ÚNICO punto que mueve punteros, así que el salto
 * de contrato se revisa también aquí: construir sin canal y promover después no lo esquiva (revisor fresco, 2026-11-25).
 */
export function publicaCanal(registro: string, canal: Canal, version: string, llave = LLAVE_RELEASE, dias = 7, omite: readonly string[] = []): void {
  const rel = join(registro, 'releases', version, 'release.json')
  if (!existsSync(rel)) throw new Error(`no existe ${version} en el registro`)
  revisaSaltos(registro, version, leeJson<Release>(rel).minimoInstalado, contratosDe(registro, version), omite)
  mkdirSync(join(registro, 'canales'), { recursive: true })
  const ruta = join(registro, 'canales', `${canal}.json`)
  const ahora = new Date()
  writeFileSync(ruta, `${JSON.stringify({ esquema: 't25.canal/v1', canal, version, release: sha256(readFileSync(rel)), publicado: ahora.toISOString(), expira: new Date(ahora.getTime() + dias * 864e5).toISOString() }, null, 1)}\n`)
  rmSync(`${ruta}.sig`, { force: true })
  firma(ruta, NS_CANAL, llave)
}

export const versionesPublicadas = (registro = DIR_REGISTRO) => (existsSync(join(registro, 'releases')) ? readdirSync(join(registro, 'releases')).sort() : [])
