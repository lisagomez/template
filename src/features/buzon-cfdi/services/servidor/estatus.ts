/**
 * El estatus ante el SAT, la lista del art. 49 Bis y los avisos contra el Supabase del despacho (spec 015, enmienda
 * del 2026-11-28). Siempre con la sesión de quien llama: el RLS y los disparadores deciden (C7). Lo puro vive en
 * `../estatus.ts`, `../lista-49bis.ts` y `../avisos.ts`.
 *
 * RF-32: nada de esto llama al SAT ni al DOF. Entra lo que el despacho trajo, y no sale nada.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { casa, emitidoDe, leeArchivoDeEstatus, ultimoEstatus, type EstatusDelDocumento, type EstatusLeido } from '../estatus.ts'
import { decodifica } from '../lista-69b.ts'
import { alcance, bandera49Bis, type AltaDePublicacion, type Bandera49Bis, type Publicacion49Bis } from '../lista-49bis.ts'
import { avisosDe49Bis, avisosDeEstatus, type AvisoDe49Bis, type AvisoDeEstatus, type ConfirmadoDelBuzon } from '../avisos.ts'
import type { CampoLeido } from '../../types/index.ts'
import { huellaDe, type Resultado } from './buzon.ts'
import { enTandas, todas } from './paginas.ts'

const falla = (estado: number, aviso: string): Resultado<never> => ({ ok: false, estado, aviso })
const hoy = () => new Date().toISOString().slice(0, 10)
const emisorDe = (campos: readonly CampoLeido[]) => campos.find((c) => c.clave === 'rfc_emisor')?.valor.trim().toUpperCase() ?? ''

export interface ImportacionDeEstatus { readonly asignados: number; readonly sinAsignar: readonly { fila: number; motivo: string }[]; readonly fechaDeclarada: boolean }

/**
 * Importa el estatus que el despacho consultó por sus medios (RF-31). Casa por folio exacto (RF-33) y deja fuera, con
 * su motivo, lo que no casa o tiene una fecha imposible (RF-34, RF-35). Una sola llamada a la base: todo o nada.
 */
export async function importaEstatus(supabase: SupabaseClient, d: { bytes: Uint8Array; fuente: string; fechaDeclarada: string | null; leer?: (texto: string) => EstatusLeido }):
  Promise<Resultado<ImportacionDeEstatus>> {
  let leido: EstatusLeido
  try {
    leido = (d.leer ?? leeArchivoDeEstatus)(decodifica(d.bytes))
  } catch (e) {
    return falla(400, e instanceof Error ? e.message : 'no se pudo leer el archivo de estatus')
  }
  // Sin la impresa ya emparejada: es copia de su XML, que es el que lleva el estatus. TODOS los documentos: con el tope
  // de 1000 filas, un folio de más allá salía como «no está en el buzón» y su «cancelado» no bloqueaba nada (RF-39).
  let docs: { id: string; uuid: string; campos: CampoLeido[] }[]
  try {
    docs = await todas(() => supabase.from('buzon_documentos').select('id, uuid, campos').not('uuid', 'is', null).neq('estado', 'emparejada'))
  } catch {
    return falla(500, 'no se pudieron leer los CFDI del buzón: no se importa nada')
  }
  const documentos = docs.map((x) => ({ id: String(x.id), uuid: String(x.uuid), emitido: emitidoDe(x.campos) }))
  const casado = casa(leido, documentos, hoy(), d.fechaDeclarada)
  if (casado.asignadas.length === 0) {
    return falla(400, `ningún estatus casó con un CFDI del buzón (${casado.sinAsignar.length} fila(s) sin asignar): no se importa nada`)
  }
  const { error } = await supabase.rpc('buzon_importa_estatus', {
    fuente: d.fuente, fecha_declarada: casado.fechaDeclarada, huella: huellaDe(d.bytes), sin_asignar: casado.sinAsignar.length, filas: casado.asignadas,
  })
  if (error?.code === '23505') return falla(409, 'ese mismo archivo de estatus ya está importado')
  if (error?.code === 'P0001') return falla(422, error.message)
  if (error) return falla(500, 'la base no pudo guardar el estatus')
  return { ok: true, datos: { asignados: casado.asignadas.length, sinAsignar: casado.sinAsignar, fechaDeclarada: casado.fechaDeclarada } }
}

type FilaDeEstatus = { id: string; documento_id: string; estatus: EstatusDelDocumento['estatus']; consultado_el: string; revisado_en: string | null;
  buzon_importaciones_estatus: { fuente: string; fecha_declarada: boolean; importada_en: string } | null }

/**
 * Los estatus importados de cada documento, con la fuente y la fecha de su importación. Los ids van en tandas: todos en
 * una URL la rebasaban, el error se perdía y un CFDI cancelado se veía como «estatus no consultado».
 */
export async function estatusDe(supabase: SupabaseClient, documentoIds: readonly string[]): Promise<Map<string, EstatusDelDocumento[]>> {
  const por = new Map<string, EstatusDelDocumento[]>()
  // supabase-js tipa el embebido como lista; PostgREST lo da como objeto, porque cada estatus es de UNA importación.
  const filas = await enTandas([...new Set(documentoIds)], (tanda) => todas(() => supabase.from('buzon_estatus')
    .select('id, documento_id, estatus, consultado_el, revisado_en, buzon_importaciones_estatus(fuente, fecha_declarada, importada_en)')
    .in('documento_id', tanda))) as unknown as FilaDeEstatus[]
  for (const f of filas) {
    const imp = f.buzon_importaciones_estatus
    if (!imp) continue
    const e: EstatusDelDocumento = { id: f.id, estatus: f.estatus, consultado_el: f.consultado_el, revisado_en: f.revisado_en,
      fuente: imp.fuente, fecha_declarada: imp.fecha_declarada, importada_en: imp.importada_en }
    por.set(f.documento_id, [...(por.get(f.documento_id) ?? []), e])
  }
  return por
}

/** RF-39: la persona marca como revisado el último estatus. La fecha la pone la base, y la marca no dice quién. */
export async function marcaEstatusRevisado(supabase: SupabaseClient, documentoId: string): Promise<Resultado<{ id: string }>> {
  const ultimo = ultimoEstatus((await estatusDe(supabase, [documentoId])).get(documentoId) ?? [])
  if (!ultimo) return falla(404, 'este CFDI no tiene estatus importado que revisar')
  if (ultimo.revisado_en) return falla(409, 'el último estatus de este CFDI ya se revisó')
  const { error } = await supabase.from('buzon_estatus').update({ revisado_en: new Date().toISOString() }).eq('id', ultimo.id)
  if (error?.code === 'P0001') return falla(422, error.message)
  return error ? falla(500, 'la base no pudo guardar la revisión') : { ok: true, datos: { id: ultimo.id } }
}

// --- La lista del art. 49 Bis --------------------------------------------------------------------------------------

/**
 * A cuánto alcanza la captura antes de guardarla (TAR-30): cuántos CFDI de cuántas pymes llevarían la bandera. Sin la
 * impresa ya emparejada, que es copia de su XML: contarla daba un mismo CFDI dos veces.
 */
export async function alcanceDe49Bis(supabase: SupabaseClient, rfcs: readonly string[]): Promise<{ cfdi: number; pymes: number }> {
  const docs = await todas(() => supabase.from('buzon_documentos').select('id, pyme_id, campos').neq('estado', 'emparejada'))
  return alcance(rfcs, docs.map((x) => ({ pyme_id: String(x.pyme_id), rfc_emisor: emisorDe(x.campos as CampoLeido[]) })))
}

/** Guarda una publicación del DOF: una fila por RFC, todas juntas o ninguna (una sola inserción). */
export async function altaDe49Bis(supabase: SupabaseClient, alta: AltaDePublicacion): Promise<Resultado<{ registrados: number }>> {
  const filas = alta.rfcs.map((rfc) => ({ oficio: alta.oficio, publicada_el: alta.publicada_el, fuente: alta.fuente, rfc }))
  const { error } = await supabase.from('buzon_publicaciones_49bis').insert(filas)
  if (error?.code === '23505') return falla(409, 'ese oficio ya está capturado para alguno de esos RFC')
  if (error?.code === 'P0001' || error?.code === '23514') return falla(422, error.message)
  return error ? falla(500, 'la base no pudo guardar la publicación') : { ok: true, datos: { registrados: filas.length } }
}

export async function publicaciones49Bis(supabase: SupabaseClient): Promise<{ oficio: string; publicada_el: string; rfcs: number }[]> {
  const filas = await todas(() => supabase.from('buzon_publicaciones_49bis').select('id, oficio, publicada_el, rfc'))
  const por = new Map<string, { oficio: string; publicada_el: string; rfcs: number }>()
  for (const f of [...filas].sort((a, b) => String(b.publicada_el).localeCompare(String(a.publicada_el)))) {
    const clave = `${f.oficio}|${f.publicada_el}`
    const previa = por.get(clave)
    por.set(clave, { oficio: String(f.oficio), publicada_el: String(f.publicada_el), rfcs: (previa?.rfcs ?? 0) + 1 })
  }
  return [...por.values()]
}

/** Las banderas del art. 49 Bis de los emisores de un grupo de CFDI (RF-44). */
export async function banderas49BisDe(supabase: SupabaseClient, rfcs: readonly string[]): Promise<Map<string, Bandera49Bis>> {
  const unicos = [...new Set(rfcs.map((r) => r.trim().toUpperCase()).filter(Boolean))]
  const banderas = new Map<string, Bandera49Bis>()
  if (unicos.length === 0) return banderas
  const filas = await enTandas(unicos, (tanda) => todas(() => supabase.from('buzon_publicaciones_49bis').select('id, rfc, oficio, publicada_el, fuente').in('rfc', tanda)))
  const por = new Map<string, Publicacion49Bis[]>()
  for (const f of filas) por.set(String(f.rfc), [...(por.get(String(f.rfc)) ?? []), { oficio: String(f.oficio), publicada_el: String(f.publicada_el), fuente: String(f.fuente) }])
  for (const [rfc, pubs] of por) {
    const b = bandera49Bis(rfc, pubs)
    if (b) banderas.set(rfc, b)
  }
  return banderas
}

// --- Avisos tras confirmar (RF-42, RF-50) --------------------------------------------------------------------------

export interface AvisosDelDespacho {
  readonly estatus: readonly (AvisoDeEstatus & { pyme: string })[]
  readonly publicaciones: readonly { pyme: string; avisos: readonly AvisoDe49Bis[] }[]
}

export async function avisosDelDespacho(supabase: SupabaseClient): Promise<AvisosDelDespacho> {
  const [pymes, docs, pubs] = await Promise.all([
    todas(() => supabase.from('buzon_pymes').select('id, nombre')),
    todas(() => supabase.from('buzon_documentos').select('id, pyme_id, uuid, campos, confirmado_en').eq('estado', 'confirmado')),
    todas(() => supabase.from('buzon_publicaciones_49bis').select('id, rfc, oficio, publicada_el, capturada_en')),
  ])
  const nombre = new Map(pymes.map((p) => [String(p.id), String(p.nombre)]))
  const confirmados: ConfirmadoDelBuzon[] = docs.map((x) => ({ id: String(x.id), pyme_id: String(x.pyme_id), uuid: x.uuid ? String(x.uuid) : null,
    rfc_emisor: emisorDe(x.campos as CampoLeido[]), confirmado_en: String(x.confirmado_en) }))
  const porDoc = await estatusDe(supabase, confirmados.map((c) => c.id))
  const llegados = [...porDoc].flatMap(([documento_id, lista]) => lista.map((e) => ({ documento_id, estatus: e.estatus, consultado_el: e.consultado_el, importada_en: e.importada_en })))
  const capturadas = pubs.map((p) => ({ rfc: String(p.rfc), oficio: String(p.oficio), publicada_el: String(p.publicada_el), capturada_en: String(p.capturada_en) }))
  return {
    estatus: avisosDeEstatus(confirmados, llegados).map((a) => ({ ...a, pyme: nombre.get(a.pyme_id) ?? '' })),
    publicaciones: [...avisosDe49Bis(confirmados, capturadas)].map(([pyme_id, avisos]) => ({ pyme: nombre.get(pyme_id) ?? '', avisos })),
  }
}
