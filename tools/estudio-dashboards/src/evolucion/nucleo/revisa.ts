/**
 * Lo que el esquema no puede saber: que cada nombre exista en el dominio, que cada `$parametro` esté declarado, que un
 * literal no traiga código y que la cápsula cuadre con su gene. Devuelve TODOS los errores, no el primero: quien
 * corrige un gene a mano necesita la lista entera.
 *
 * La firma del laboratorio va atada a la huella del gene sin su campo `firma`: cambiar un byte del gene firmado la
 * invalida, y entonces el gene no carga.
 */
import { createHash } from 'node:crypto'
import {
  erroresZod, esLiteralSeguro, esquemaCapsula, esquemaGene, esTerminoValido, RE_PARAMETRO,
  type Capsula, type Dominio, type ErrorFormato, type Gene, type Revision,
} from './esquemas.js'

const RE_METRICA = /^[a-z_][a-z0-9_]{0,79}$/

export const sha256 = (texto: string): string => createHash('sha256').update(texto, 'utf8').digest('hex')

/** JSON con las claves ordenadas a cualquier profundidad: la misma entrada da los mismos bytes. */
export function canonico(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonico).join(',')}]`
  if (v && typeof v === 'object') {
    const pares = Object.entries(v as Record<string, unknown>).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    return `{${pares.map(([k, x]) => `${JSON.stringify(k)}:${canonico(x)}`).join(',')}}`
  }
  return JSON.stringify(v)
}

export function huellaGene(g: Gene): string {
  const sinFirma = Object.fromEntries(Object.entries(g).filter(([k]) => k !== 'firma'))
  return `sha256:${sha256(canonico(sinFirma))}`
}

export const firmado = (g: Gene): boolean => g.firma !== null && g.firma.huella === huellaGene(g)
export const idGene = (g: Pick<Gene, 'id' | 'version'>): string => `${g.id}@${g.version}`

function revisaValor(v: string, ruta: string, parametros: Readonly<Record<string, string>>, errores: ErrorFormato[]): void {
  const m = RE_PARAMETRO.exec(v)
  if (m) {
    if (!(m[1]! in parametros)) errores.push({ ruta, mensaje: `parámetro sin declarar: ${v}` })
  } else if (!esLiteralSeguro(v)) {
    errores.push({ ruta, mensaje: 'literal con código o con caracteres que un literal no admite' })
  }
}

function revisaNombres(g: Gene, d: Dominio, errores: ErrorFormato[]): void {
  const faltan = (lista: readonly string[], conocidos: readonly string[], ruta: string, que: string) => lista.forEach((x, i) => {
    if (!conocidos.includes(x)) errores.push({ ruta: `${ruta}.${i}`, mensaje: `${que} desconocida en el dominio ${d.nombre}: ${x}` })
  })
  faltan(g.senales.razon, d.razones, 'senales.razon', 'razón')
  faltan(g.precondiciones, d.precondiciones, 'precondiciones', 'precondición')
  faltan(g.validaciones, d.validaciones, 'validaciones', 'validación')
  g.entidad.forEach((p, i) => revisaValor(p, `entidad.${i}`, g.parametros, errores))
}

function revisaPasos(g: Gene, d: Dominio, errores: ErrorFormato[]): void {
  g.pasos.forEach((p, i) => {
    const admite = d.operaciones[p.op]
    if (!admite) errores.push({ ruta: `pasos.${i}.op`, mensaje: `operación desconocida: ${p.op}` })
    for (const [k, v] of Object.entries(p)) {
      if (k === 'op') continue
      if (admite && !admite.includes(k)) errores.push({ ruta: `pasos.${i}.${k}`, mensaje: `la operación ${p.op} no admite el argumento ${k}` })
      revisaValor(v, `pasos.${i}.${k}`, g.parametros, errores)
    }
  })
}

/** Un gene del paquete contra su dominio (RF-1). */
export function revisaGene(crudo: unknown, d: Dominio): Revision<Gene> {
  const r = esquemaGene.safeParse(crudo)
  if (!r.success) return { ok: false, errores: erroresZod(r.error) }
  const g = r.data
  const errores: ErrorFormato[] = []
  revisaNombres(g, d, errores)
  revisaPasos(g, d, errores)
  if (g.firma && g.firma.huella !== huellaGene(g)) {
    errores.push({ ruta: 'firma.huella', mensaje: 'el gene cambió después de firmarse: la firma ya no vale' })
  }
  return errores.length ? { ok: false, errores } : { ok: true, valor: g }
}

/** La entidad del paquete que el gene arma con los parámetros de una cápsula (RF-19). */
export function entidadDe(g: Gene, parametros: Readonly<Record<string, string>>): string {
  return g.entidad.map((p) => parametros[p.slice(1)] ?? '').join('→')
}

/** Los parámetros que llenan un gene: los que pide, con su tipo, y la entidad que arman (RF-19). Vacío = bien. */
export function erroresDeParametros(parametros: Readonly<Record<string, string>>, entidad: string | null, g: Gene, ruta = 'parametros'): ErrorFormato[] {
  const esperados = Object.keys(g.parametros).sort()
  const dados = Object.keys(parametros).sort()
  if (canonico(esperados) !== canonico(dados)) return [{ ruta, mensaje: `el gene ${idGene(g)} pide ${esperados.join(', ')}; llegaron ${dados.join(', ') || 'ninguno'}` }]
  const errores: ErrorFormato[] = []
  for (const [k, v] of Object.entries(parametros)) {
    const ok = g.parametros[k] === 'metrica' ? RE_METRICA.test(v) : esTerminoValido(v)
    if (!ok || !esLiteralSeguro(v)) errores.push({ ruta: `${ruta}.${k}`, mensaje: `valor inválido para un parámetro de tipo ${g.parametros[k]}` })
  }
  if (entidad !== entidadDe(g, parametros)) errores.push({ ruta: 'entidad', mensaje: `no es la que arma el gene: ${entidadDe(g, parametros)}` })
  return errores
}

function revisaParametros(c: Capsula, g: Gene, errores: ErrorFormato[]): void {
  errores.push(...erroresDeParametros(c.parametros, c.entidad, g))
}

function revisaEvidencia(c: Capsula, errores: ErrorFormato[]): void {
  for (const lado of ['antes', 'despues'] as const) {
    for (const [k, xs] of Object.entries(c.evidencia[lado])) {
      xs.forEach((x, i) => { if (!esLiteralSeguro(x)) errores.push({ ruta: `evidencia.${lado}.${k}.${i}`, mensaje: 'literal con código o caracteres no admitidos' }) })
    }
  }
}

export interface OpcionesCapsula {
  /** Para activar: el gene tiene que llevar la firma vigente del laboratorio. */
  readonly exigeFirma?: boolean
}

/** Una cápsula contra el dominio y los genes del paquete (RF-2, RF-14, RF-23). */
export function revisaCapsula(crudo: unknown, genes: ReadonlyMap<string, Gene>, d: Dominio, o: OpcionesCapsula = {}): Revision<Capsula> {
  const r = esquemaCapsula.safeParse(crudo)
  if (!r.success) return { ok: false, errores: erroresZod(r.error) }
  const c = r.data
  const errores: ErrorFormato[] = []
  if (!d.razones.includes(c.razon)) errores.push({ ruta: 'razon', mensaje: `código de razón fuera de la lista del dominio ${d.nombre}` })
  revisaEvidencia(c, errores)
  if (c.gene === null) {
    if (c.activable) errores.push({ ruta: 'activable', mensaje: 'sin gene que la cubra no es activable' })
    return errores.length ? { ok: false, errores } : { ok: true, valor: c }
  }
  const g = genes.get(c.gene)
  if (!g) return { ok: false, errores: [...errores, { ruta: 'gene', mensaje: `gene desconocido en el paquete: ${c.gene}` }] }
  if (!g.senales.razon.includes(c.razon)) errores.push({ ruta: 'razon', mensaje: `el gene ${c.gene} no se dispara con ${c.razon}` })
  revisaParametros(c, g, errores)
  if (o.exigeFirma && c.activable && !firmado(g)) errores.push({ ruta: 'gene', mensaje: `el gene ${c.gene} no tiene la firma vigente del laboratorio` })
  return errores.length ? { ok: false, errores } : { ok: true, valor: c }
}
