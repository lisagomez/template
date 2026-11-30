/**
 * El estatus ante el SAT que el despacho consultó por sus medios (spec 015, enmienda del 2026-11-28: RF-31 a RF-43).
 * Puro: leer el archivo, casarlo con el buzón y decir qué se muestra. Lo prueba `prueba:buzon`.
 *
 * RF-32: aquí no se consulta nada; esto solo lee lo que el despacho trajo. RF-40: ningún estatus es veredicto: el
 * texto dice qué contestó el SAT, cuándo y según qué fuente, y nada más.
 */
import { filasCsv } from './csv.ts'

export const ESTATUS = ['vigente', 'cancelado', 'no_encontrado'] as const
export type Estatus = (typeof ESTATUS)[number]
const BLOQUEAN: readonly Estatus[] = ['cancelado', 'no_encontrado']

export interface FilaDeEstatus { readonly fila: number; readonly folio: string; readonly estatus: Estatus; readonly consultadoEl: string | null }
export interface Descartada { readonly fila: number; readonly motivo: string }
export interface EstatusLeido { readonly filas: FilaDeEstatus[]; readonly descartadas: Descartada[] }

const FOLIO = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/
const FECHA = /^\d{4}-\d{2}-\d{2}$/

/**
 * El vocabulario del SAT a uno solo: el `Estado` del verificador («Vigente», «Cancelado», «No Encontrado») y el
 * `Estatus` de los metadatos de la descarga masiva (`1` y `0`, medido el 2026-11-28 en TAR-25). Lo desconocido no
 * se adivina: `null`.
 */
export function normalizaEstatus(valor: string): Estatus | null {
  const v = valor.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_]+/g, ' ')
  if (v === 'vigente' || v === '1') return 'vigente'
  if (v === 'cancelado' || v === '0') return 'cancelado'
  if (v === 'no encontrado') return 'no_encontrado'
  return null
}

const COLUMNAS_MINIMAS = { folio: ['folio_fiscal', 'folio fiscal', 'uuid'], estatus: ['estatus', 'estado'], fecha: ['fecha_consulta', 'fecha de consulta'] }
const columna = (cabecera: string[], nombres: string[]) => cabecera.findIndex((c) => nombres.includes(c.trim().toLowerCase()))

/**
 * El CSV mínimo: folio fiscal, estatus y fecha de consulta (AAAA-MM-DD). Lo llena cualquier herramienta o una
 * consulta a mano en el verificador del SAT. La fecha puede faltar en todo el archivo: entonces la declara quien
 * importa, y se ve que es declarada.
 */
export function leeCsvMinimo(texto: string): EstatusLeido {
  const filas = filasCsv(texto.replace(/^\uFEFF/, ''))
  const cabecera = filas[0] ?? []
  const [cFolio, cEstatus, cFecha] = [columna(cabecera, COLUMNAS_MINIMAS.folio), columna(cabecera, COLUMNAS_MINIMAS.estatus), columna(cabecera, COLUMNAS_MINIMAS.fecha)]
  if (cFolio < 0 || cEstatus < 0) throw new Error('no es un archivo de estatus: faltan las columnas «folio_fiscal» y «estatus»')
  const leidas: FilaDeEstatus[] = []
  const descartadas: Descartada[] = []
  filas.slice(1).forEach((f, i) => {
    const fila = i + 2
    const folio = (f[cFolio] ?? '').trim().toUpperCase()
    const crudo = (f[cEstatus] ?? '').trim()
    const fecha = cFecha < 0 ? '' : (f[cFecha] ?? '').trim()
    if (!folio && !crudo) return
    if (!FOLIO.test(folio)) return void descartadas.push({ fila, motivo: 'el folio fiscal no tiene formato de folio' })
    const estatus = normalizaEstatus(crudo)
    if (!estatus) return void descartadas.push({ fila, motivo: `estatus desconocido: «${crudo.slice(0, 40)}»` })
    if (fecha && !FECHA.test(fecha)) return void descartadas.push({ fila, motivo: 'la fecha de consulta no tiene forma AAAA-MM-DD' })
    leidas.push({ fila, folio, estatus, consultadoEl: fecha || null })
  })
  return { filas: leidas, descartadas }
}

/**
 * Los metadatos de la descarga masiva del SAT (WS v1.5), medidos el 2026-11-28 (TAR-25): separador `~` sin
 * entrecomillado, encabezado `Uuid~RfcEmisor~…~Estatus~FechaCancelacion`, fin de línea CRLF y saltos de línea sueltos
 * DENTRO de los nombres, que no cortan el renglón. `Estatus` 1 es vigente y 0 cancelado; otro valor se descarta.
 *
 * El archivo no dice cuándo se hizo la solicitud: la fecha de consulta la declara quien importa. Y si la solicitud
 * no pidió los cancelados, el SAT entrega solo vigentes: lo que no viene no prueba nada, y aquí no se asigna.
 */
export function leeMetadatos(texto: string): EstatusLeido {
  const renglones = texto.replace(/^\uFEFF/, '').split('\r\n').map((r) => r.replace(/\n/g, ' '))
  const cabecera = (renglones[0] ?? '').split('~').map((c) => c.trim())
  const [cUuid, cEstatus] = [cabecera.indexOf('Uuid'), cabecera.indexOf('Estatus')]
  if (cUuid < 0 || cEstatus < 0) throw new Error('no son metadatos de la descarga masiva: faltan las columnas «Uuid» y «Estatus»')
  const leidas: FilaDeEstatus[] = []
  const descartadas: Descartada[] = []
  renglones.slice(1).forEach((r, i) => {
    const fila = i + 2
    if (!r.trim()) return
    const celdas = r.split('~')
    const folio = (celdas[cUuid] ?? '').trim().toUpperCase()
    const crudo = (celdas[cEstatus] ?? '').trim()
    if (!FOLIO.test(folio)) return void descartadas.push({ fila, motivo: 'el folio fiscal no tiene formato de folio' })
    const estatus = crudo === '1' ? 'vigente' : crudo === '0' ? 'cancelado' : null
    if (!estatus) return void descartadas.push({ fila, motivo: `estatus desconocido: «${crudo.slice(0, 40)}»` })
    leidas.push({ fila, folio, estatus, consultadoEl: null })
  })
  return { filas: leidas, descartadas }
}

/** Metadatos del SAT si empiezan como tales; si no, el CSV mínimo. */
export const leeArchivoDeEstatus = (texto: string): EstatusLeido =>
  /^\uFEFF?Uuid~RfcEmisor~/.test(texto) ? leeMetadatos(texto) : leeCsvMinimo(texto)

export interface DocumentoParaCasar { readonly id: string; readonly uuid: string | null; readonly emitido: string | null }
export interface Asignada { readonly documento_id: string; readonly estatus: Estatus; readonly consultado_el: string }
export interface Casado { readonly asignadas: Asignada[]; readonly sinAsignar: Descartada[]; readonly fechaDeclarada: boolean }

/**
 * Casa cada fila con su CFDI por folio fiscal EXACTO (RF-33). Lo que no casa (RF-34), lo de antes de la emisión
 * (RF-35), lo del futuro y lo que no trae fecha sin una declarada no se asigna, y se cuenta.
 *
 * Un folio repetido en el archivo: manda la consulta más reciente (RF-41), y la más vieja con otro estatus se cuenta
 * como no asignada, con su motivo, para que la discrepancia se vea. Dos estatus distintos con la MISMA fecha no se
 * asignan: no se sabe cuál dijo el SAT. Repetido igual, entra una vez.
 *
 * El estatus es del CFDI, no de un buzón: si el mismo folio está en el buzón de dos pymes (el suyo y, como
 * «receptor ajeno», el de otra), va a los dos. Lo cazó el recorrido del 2026-11-28: con un documento por folio, el
 * estatus caía en el de la otra pyme y el CFDI confirmado seguía diciendo «estatus no consultado». Quien llama deja
 * fuera la impresa ya emparejada, que es copia de su XML.
 */
export function casa(leido: EstatusLeido, documentos: readonly DocumentoParaCasar[], hoy: string, fechaDeclarada: string | null = null): Casado {
  const porFolio = new Map<string, DocumentoParaCasar[]>()
  for (const d of documentos) {
    if (!d.uuid) continue
    const folio = d.uuid.toUpperCase()
    porFolio.set(folio, [...(porFolio.get(folio) ?? []), d])
  }
  const filasPorFolio = new Map<string, FilaDeEstatus[]>()
  for (const f of leido.filas) filasPorFolio.set(f.folio, [...(filasPorFolio.get(f.folio) ?? []), f])
  const sinAsignar: Descartada[] = [...leido.descartadas]
  const asignadas: Asignada[] = []
  let usaDeclarada = false
  for (const [folio, filas] of filasPorFolio) {
    const docs = porFolio.get(folio) ?? []
    if (docs.length === 0) { sinAsignar.push({ fila: filas[0].fila, motivo: 'el folio no está en el buzón' }); continue }
    const emitido = docs.map((d) => d.emitido?.slice(0, 10)).find(Boolean)
    const validas: { f: FilaDeEstatus; fecha: string }[] = []
    for (const f of filas) {
      const fecha = f.consultadoEl ?? fechaDeclarada
      if (!fecha) sinAsignar.push({ fila: f.fila, motivo: 'sin fecha de consulta' })
      else if (fecha > hoy) sinAsignar.push({ fila: f.fila, motivo: 'la fecha de consulta es del futuro' })
      else if (emitido && fecha < emitido) sinAsignar.push({ fila: f.fila, motivo: 'la consulta es anterior a la emisión del CFDI' })
      else validas.push({ f, fecha })
    }
    if (validas.length === 0) continue
    validas.sort((a, b) => b.fecha.localeCompare(a.fecha))
    const [manda] = validas
    if (validas.some((v) => v.fecha === manda.fecha && v.f.estatus !== manda.f.estatus)) {
      sinAsignar.push({ fila: manda.f.fila, motivo: 'el archivo trae dos estatus distintos para este folio con la misma fecha de consulta' })
      continue
    }
    for (const v of validas) {
      if (v.f.estatus !== manda.f.estatus) sinAsignar.push({ fila: v.f.fila, motivo: `en el mismo archivo hay una consulta más reciente de este folio: manda la del ${manda.fecha}` })
    }
    if (!manda.f.consultadoEl) usaDeclarada = true
    for (const doc of docs) asignadas.push({ documento_id: doc.id, estatus: manda.f.estatus, consultado_el: manda.fecha })
  }
  return { asignadas, sinAsignar: sinAsignar.sort((a, b) => a.fila - b.fila), fechaDeclarada: usaDeclarada }
}

export interface EstatusDelDocumento {
  readonly id: string
  readonly estatus: Estatus
  readonly consultado_el: string
  readonly revisado_en: string | null
  readonly fuente: string
  readonly fecha_declarada: boolean
  readonly importada_en: string
}

/** El que manda: la consulta más reciente y, a igual fecha, el último importado (RF-36, RF-41). */
export function ultimoEstatus(lista: readonly EstatusDelDocumento[]): EstatusDelDocumento | null {
  return [...lista].sort((a, b) => b.consultado_el.localeCompare(a.consultado_el) || b.importada_en.localeCompare(a.importada_en))[0] ?? null
}

export interface LoQueSeVe {
  readonly texto: string
  readonly alerta: boolean
  readonly porRevisar: boolean
  readonly discrepancia: string | null
}

const NOMBRE: Record<Estatus, string> = { vigente: 'vigente', cancelado: 'cancelado', no_encontrado: 'no encontrado' }
const SIN_VEREDICTO = 'No es un veredicto sobre el CFDI ni sobre la operación que ampara.'

/**
 * Lo que ve el contador del estatus de un CFDI. Sin estatus, «estatus no consultado» y nada más (RF-37): no bloquea
 * (RF-38). Con estatus, el del SAT con su fecha y su fuente (RF-36). Si dos no coinciden, se dice (RF-41).
 */
export function loQueSeVe(lista: readonly EstatusDelDocumento[]): LoQueSeVe {
  const ultimo = ultimoEstatus(lista)
  if (!ultimo) return { texto: 'Estatus no consultado: el despacho no ha importado el estatus de este CFDI ante el SAT.', alerta: false, porRevisar: false, discrepancia: null }
  const fecha = ultimo.fecha_declarada ? `${ultimo.consultado_el} (fecha declarada por quien importó)` : ultimo.consultado_el
  const texto = `Estatus ante el SAT: ${NOMBRE[ultimo.estatus]}, según ${ultimo.fuente}, consulta del ${fecha}. ${SIN_VEREDICTO}`
  const distintos = [...new Set(lista.map((e) => e.estatus))]
  const discrepancia = distintos.length > 1
    ? `Hay estatus distintos para este CFDI (${distintos.map((e) => NOMBRE[e]).join(' y ')}): se muestra el de la consulta más reciente.`
    : null
  const bloquea = BLOQUEAN.includes(ultimo.estatus)
  return { texto, alerta: bloquea, porRevisar: bloquea && !ultimo.revisado_en, discrepancia }
}

export const bloquea = (lista: readonly EstatusDelDocumento[]): boolean => loQueSeVe(lista).porRevisar

/** La fecha de emisión que leyó el extractor (`fecha`), o `null`. */
export const emitidoDe = (campos: readonly { clave: string; valor: string }[]): string | null => {
  const v = campos.find((c) => c.clave === 'fecha')?.valor.trim().slice(0, 10) ?? ''
  return FECHA.test(v) ? v : null
}
