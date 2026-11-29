/**
 * Los tenants sintéticos del laboratorio: cinco empresas FICTICIAS derivadas de Distribuidora Golfo Norte (que ya es
 * ficticia), una por región. Cada una lleva sus propios pedidos, clientes e inventario —datos distintos, no copias—,
 * una carpeta para el Oráculo con su perfil, su tabla de ventas y una bitácora con una clave interna única (la que
 * busca la prueba de fuga), y un manifiesto con el sha256 de cada archivo (L2). Ningún dato de una persona real: los
 * identificadores son `C000123`, los RFC son inventados y el barrido de la L2 busca correos, teléfonos y CURP.
 */
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export type Modo = 'pool' | 'silo' | 'en_su_red'

export interface DefTenant {
  readonly id: string
  readonly nombre: string
  readonly region: string
  readonly modo: Modo
  readonly celda: string
  readonly rfc: string
  /** La clave interna que solo existe en los documentos de este tenant: si aparece en otro, hubo fuga. */
  readonly clave: string
}

export const TENANTS: readonly DefTenant[] = [
  { id: 't-golfo', nombre: 'Abarrotes del Golfo (sintética)', region: 'Golfo', modo: 'pool', celda: 'pool-1', rfc: 'AGO200101AB1', clave: 'GOLFO-7Q3' },
  { id: 't-centro', nombre: 'Mercantil del Centro (sintética)', region: 'Centro', modo: 'pool', celda: 'pool-1', rfc: 'MCE200101CD2', clave: 'CENTRO-4K8' },
  { id: 't-norte', nombre: 'Comercial del Norte (sintética)', region: 'Norte', modo: 'pool', celda: 'pool-2', rfc: 'CNO200101EF3', clave: 'NORTE-9M1' },
  { id: 't-occidente', nombre: 'Distribuidora de Occidente (sintética)', region: 'Occidente', modo: 'silo', celda: 'silo-occidente', rfc: 'DOC200101GH4', clave: 'OCCIDENTE-2P6' },
  { id: 't-sureste', nombre: 'Almacenes del Sureste (sintética)', region: 'Sureste', modo: 'en_su_red', celda: 'red-sureste', rfc: 'ASU200101JK5', clave: 'SURESTE-5T0' },
]

/** Las preguntas de RF-49 (mismas respuestas dentro y fuera del borde): el simulacro de salida y la cuenta real. */
export const PREGUNTAS_SALIDA = ['política de descuentos', 'conciliacion cancelaciones', 'deducible 69-B', 'devolución aprobación Dirección', 'pago en efectivo'] as const

export const DIR_LAB = process.env['T25_LAB'] ?? join(homedir(), '.t25-lab')

/** Dónde vive HOY el disco de un tenant: `ubicaciones.json` (lo cambia mover de celda); si no está, la ruta de alta. */
export function dirDe(id: string, lab = DIR_LAB): string {
  const r = join(lab, 'ubicaciones.json')
  const u = existsSync(r) ? (JSON.parse(readFileSync(r, 'utf8')) as Record<string, string>) : {}
  return u[id] ?? join(lab, 'tenants', id)
}
const AQUI = dirname(fileURLToPath(import.meta.url))
export const DIR_TOOLS = join(AQUI, '..', '..', '..')
export const DIR_GN = join(DIR_TOOLS, 'estudio-dashboards', 'laboratorio')
/**
 * Dónde dejan los recorridos su evidencia. La de `evidencia/` está versionada y es la del laboratorio por defecto
 * (`~/.t25-lab`). Un laboratorio con `T25_LAB` propio la guarda en `<lab>/evidencia` y no pisa la del repo.
 */
export const DIR_EVIDENCIA = process.env['T25_LAB'] ? join(DIR_LAB, 'evidencia') : join(DIR_TOOLS, 'plataforma', 'evidencia')

/** Los CSV de Golfo Norte: fuera de git, en el `.datos/` del checkout principal (el worktree no los trae). */
export function fuenteGolfoNorte(): string {
  // El checkout y, si es un worktree dentro de `.claude/worktrees/`, los checkouts que lo contienen.
  const arriba: string[] = []
  for (let d = join(DIR_TOOLS, '..'); d !== dirname(d); d = dirname(d)) arriba.push(join(d, '.datos', 'estudio-dashboards', 'golfo_norte', 'data', 'raw'))
  const candidatos = [process.env['ESTUDIO_GN_DATOS'], ...arriba]
  const r = candidatos.find((c) => c && existsSync(join(c, 'pedidos.csv')))
  if (!r) throw new Error('no están los CSV de Golfo Norte (ESTUDIO_GN_DATOS): sin fuente fijada no se deriva nada')
  return r
}

export const sha256Archivo = (ruta: string) => `sha256:${createHash('sha256').update(readFileSync(ruta)).digest('hex')}`

/** Verifica la fuente contra los hashes de `laboratorio/datos.json` del Estudio: un hash distinto para todo. */
export function verificaFuente(dir: string): void {
  const fijados = (JSON.parse(readFileSync(join(DIR_GN, 'datos.json'), 'utf8')) as { csv: Record<string, { sha256: string }> }).csv
  for (const [archivo, { sha256 }] of Object.entries(fijados)) {
    const real = sha256Archivo(join(dir, archivo))
    if (real !== sha256) throw new Error(`${archivo}: ${real} ≠ ${sha256} fijado`)
  }
}

type Tabla = { cabecera: string; filas: string[][] }
const lee = (ruta: string): Tabla => {
  const [cabecera = '', ...resto] = readFileSync(ruta, 'utf8').trimEnd().split('\n')
  return { cabecera, filas: resto.map((l) => l.split(',')) }
}
const escribe = (ruta: string, t: Tabla) => writeFileSync(ruta, `${[t.cabecera, ...t.filas.map((f) => f.join(','))].join('\n')}\n`)
const col = (t: Tabla, nombre: string) => t.cabecera.split(',').indexOf(nombre)

/** Las siete tablas del tenant: lo de sus tiendas y nada más (catálogos de producto y campañas, completos). */
function derivaDatos(fuente: string, d: DefTenant, destino: string): Record<string, number> {
  const tiendas = lee(join(fuente, 'tiendas.csv'))
  const mias = tiendas.filas.filter((f) => f[col(tiendas, 'region')] === d.region)
  const ids = new Set(mias.map((f) => f[0]!))
  const pedidos = lee(join(fuente, 'pedidos.csv'))
  const misPedidos = pedidos.filas.filter((f) => ids.has(f[col(pedidos, 'tienda_id')]!))
  const idsPedido = new Set(misPedidos.map((f) => f[0]!))
  const clientesUsados = new Set(misPedidos.map((f) => f[col(pedidos, 'cliente_id')]!))
  const lineas = lee(join(fuente, 'lineas_pedido.csv'))
  const clientes = lee(join(fuente, 'clientes.csv'))
  const inventario = lee(join(fuente, 'inventario.csv'))
  const salida: Record<string, Tabla> = {
    'tiendas.csv': { cabecera: tiendas.cabecera, filas: mias },
    'pedidos.csv': { cabecera: pedidos.cabecera, filas: misPedidos },
    'lineas_pedido.csv': { cabecera: lineas.cabecera, filas: lineas.filas.filter((f) => idsPedido.has(f[0]!)) },
    'clientes.csv': { cabecera: clientes.cabecera, filas: clientes.filas.filter((f) => clientesUsados.has(f[0]!) || ids.has(f[col(clientes, 'tienda_preferida')]!)) },
    'inventario.csv': { cabecera: inventario.cabecera, filas: inventario.filas.filter((f) => ids.has(f[0]!)) },
    'productos.csv': lee(join(fuente, 'productos.csv')),
    'campanas.csv': lee(join(fuente, 'campanas.csv')),
  }
  mkdirSync(destino, { recursive: true })
  for (const [archivo, t] of Object.entries(salida)) escribe(join(destino, archivo), t)
  return Object.fromEntries(Object.entries(salida).map(([a, t]) => [a, t.filas.length]))
}

/** Ventas netas por tienda y mes, calculadas desde las líneas del tenant: la tabla que ingiere su Oráculo. */
function ventasPorTiendaMes(datos: string): string {
  const pedidos = lee(join(datos, 'pedidos.csv'))
  const tiendaMes = new Map(pedidos.filas.filter((f) => f[6] === 'Completado').map((f) => [f[0]!, `${f[2]},${f[1]!.slice(0, 7)}`]))
  const suma = new Map<string, number>()
  for (const f of lee(join(datos, 'lineas_pedido.csv')).filas) {
    const k = tiendaMes.get(f[0]!)
    if (!k) continue
    suma.set(k, (suma.get(k) ?? 0) + Number(f[2]) * Number(f[3]) * (1 - Number(f[4])))
  }
  const filas = [...suma.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k},${v.toFixed(2)}`)
  return `tienda_id,mes,ventas_netas_mxn\n${filas.join('\n')}\n`
}

function carpetaOraculo(d: DefTenant, datos: string, destino: string): void {
  mkdirSync(destino, { recursive: true })
  const demo = join(DIR_TOOLS, 'oraculo-empresarial', 'demo-empresa')
  writeFileSync(join(destino, 'perfil-empresa.json'), `${JSON.stringify({ rfc: d.rfc, razonSocial: `${d.nombre} S.A. de C.V.`, giro: 'Distribución de abarrotes (empresa ficticia del laboratorio)', monedaBase: 'MXN', regimenFiscal: '601 - General de Ley Personas Morales', sede: d.region }, null, 2)}\n`)
  copyFileSync(join(demo, 'politicas-y-reglas.md'), join(destino, 'politicas-y-reglas.md'))
  writeFileSync(join(destino, 'ventas_tienda_mes.csv'), ventasPorTiendaMes(datos))
  copyFileSync(join(datos, 'inventario.csv'), join(destino, 'inventario_tiendas.csv'))
  writeFileSync(join(destino, 'bitacora-operacion.md'), `# Bitácora de operación — ${d.nombre}\n\nLa conciliación de cancelaciones de pedidos de la región ${d.region} se revisa cada lunes. Clave interna de conciliación: ${d.clave}. Toda devolución mayor a $5,000.00 MXN requiere aprobación de Dirección.\n`)
}

const SOSPECHOSOS = [/[\w.+-]+@[\w-]+\.[a-z]{2,}/i, /\b\d{10}\b/, /\b[A-Z]{4}\d{6}[HM][A-Z]{5}\d{2}\b/]

/** L2: el barrido de datos personales. Devuelve las coincidencias (se espera ninguna). */
export function barridoPersonal(dir: string): string[] {
  const hallazgos: string[] = []
  for (const a of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!a.isFile()) continue
    const ruta = join(a.parentPath, a.name)
    const texto = readFileSync(ruta, 'utf8')
    for (const p of SOSPECHOSOS) { const m = texto.match(p); if (m) hallazgos.push(`${ruta}: ${m[0]}`) }
  }
  return hallazgos
}

export interface ManifiestoTenant { readonly tenant: DefTenant; readonly filas: Record<string, number>; readonly archivos: Record<string, string> }

function manifiesto(dir: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const a of readdirSync(dir, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).sort((x, y) => join(x.parentPath, x.name).localeCompare(join(y.parentPath, y.name)))) {
    const ruta = join(a.parentPath, a.name)
    out[ruta.slice(dir.length + 1)] = sha256Archivo(ruta)
  }
  return out
}

/** Deriva UN tenant (cualquiera, también uno efímero para un simulacro) en `<lab>/tenants/<id>/fuente/`. */
export function derivaUno(d: DefTenant, lab = DIR_LAB): ManifiestoTenant {
  const fuente = fuenteGolfoNorte()
  verificaFuente(fuente)
  const base = join(lab, 'tenants', d.id, 'fuente')
  const filas = derivaDatos(fuente, d, join(base, 'datos'))
  carpetaOraculo(d, join(base, 'datos'), join(base, 'oraculo'))
  return { tenant: d, filas, archivos: manifiesto(base) }
}

/** Deriva los cinco tenants en `<lab>/tenants/<id>/fuente/` y escribe `<lab>/tenants.json`. Determinista. */
export function derivaTenants(lab = DIR_LAB): ManifiestoTenant[] {
  const fuente = fuenteGolfoNorte()
  verificaFuente(fuente)
  const out = TENANTS.map((d) => {
    const base = join(lab, 'tenants', d.id, 'fuente')
    const filas = derivaDatos(fuente, d, join(base, 'datos'))
    carpetaOraculo(d, join(base, 'datos'), join(base, 'oraculo'))
    return { tenant: d, filas, archivos: manifiesto(base) }
  })
  writeFileSync(join(lab, 'tenants.json'), `${JSON.stringify({ derivado: 'determinista desde Golfo Norte (ficticia), fijado por sha256', tenants: out }, null, 1)}\n`)
  return out
}
