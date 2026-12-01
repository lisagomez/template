/**
 * Lo que llega DESPUÉS de confirmar un CFDI (spec 015, enmienda del 2026-11-28: RF-42, RF-43, RF-50). Puro y
 * calculado: no hay tabla de avisos que borrar ni deduplicar, sale de lo que ya está en la base.
 *
 * RF-43: nada de esto toca la contabilidad ni el CSV de confirmados. Avisa, y el contador decide.
 */
import type { Estatus } from './estatus.ts'

export interface ConfirmadoDelBuzon {
  readonly id: string
  readonly pyme_id: string
  readonly uuid: string | null
  readonly rfc_emisor: string
  readonly confirmado_en: string
}
export interface EstatusLlegado { readonly documento_id: string; readonly estatus: Estatus; readonly consultado_el: string; readonly importada_en: string }
export interface PublicacionCapturada { readonly rfc: string; readonly oficio: string; readonly publicada_el: string; readonly capturada_en: string }

export interface AvisoDeEstatus { readonly pyme_id: string; readonly folio: string; readonly estatus: Estatus; readonly consultado_el: string }
export interface AvisoDe49Bis { readonly pyme_id: string; readonly folio: string; readonly oficio: string; readonly publicada_el: string }

const llegoDespues = (llegada: string, confirmado: string) => new Date(llegada).getTime() > new Date(confirmado).getTime()

/** RF-42: un «cancelado» o «no encontrado» importado después de confirmar el CFDI, con su folio y la fecha de consulta. */
export function avisosDeEstatus(confirmados: readonly ConfirmadoDelBuzon[], estatus: readonly EstatusLlegado[]): AvisoDeEstatus[] {
  const porId = new Map(confirmados.map((c) => [c.id, c]))
  return estatus
    .filter((e) => e.estatus !== 'vigente')
    .flatMap((e) => {
      const c = porId.get(e.documento_id)
      return c && llegoDespues(e.importada_en, c.confirmado_en)
        ? [{ pyme_id: c.pyme_id, folio: c.uuid ?? 'sin folio leído', estatus: e.estatus, consultado_el: e.consultado_el }]
        : []
    })
    .sort((a, b) => a.pyme_id.localeCompare(b.pyme_id) || a.folio.localeCompare(b.folio))
}

/**
 * RF-50: cada CFDI ya confirmado de un RFC que se capturó en la lista del art. 49 Bis DESPUÉS de confirmarlo, agrupado
 * por pyme. Lo confirmado después de la captura no avisa: el contador ya vio la bandera al confirmar.
 */
export function avisosDe49Bis(confirmados: readonly ConfirmadoDelBuzon[], publicaciones: readonly PublicacionCapturada[]): Map<string, AvisoDe49Bis[]> {
  const porPyme = new Map<string, AvisoDe49Bis[]>()
  for (const c of confirmados) {
    const rfc = c.rfc_emisor.trim().toUpperCase()
    for (const p of publicaciones) {
      if (p.rfc !== rfc || !llegoDespues(p.capturada_en, c.confirmado_en)) continue
      const aviso = { pyme_id: c.pyme_id, folio: c.uuid ?? 'sin folio leído', oficio: p.oficio, publicada_el: p.publicada_el }
      porPyme.set(c.pyme_id, [...(porPyme.get(c.pyme_id) ?? []), aviso])
    }
  }
  return porPyme
}
