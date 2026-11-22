/**
 * El revisor de estilo del estudio documental: el motor del grafo de conocimiento sobre el dominio `mx-guion-documental`,
 * sembrado en `tools/conocimiento` 0.4.0. A cada frase se le tapan las palabras clave que también dicen sus hechos y el
 * motor juzga lo que queda (lo que la frase agrega): con regla, `bloquea`; sin regla, nada. El veredicto es del motor,
 * nunca de un modelo.
 *
 * La versión va FIJADA (`VERSION_DEL_ESTILO`): si el paquete sube, el revisor no arranca hasta que alguien suba el pin
 * aquí, con su diff (avisar no es mover). Con `ruta` lee otro archivo de conocimiento: una propuesta, para medirla antes
 * de sembrarla.
 */
import { readFileSync } from 'node:fs'
import conocimiento, { version } from '../../tools/conocimiento/dist/index.js'
import { evaluaSeguro, normaliza, seleccionaDominios, validaConocimiento } from '../../tools/grafo-conocimiento/dist/index.js'
import type { RevisorDeEstilo } from '../../tools/documental/dist/index.js'

export const DOMINIO_DEL_ESTILO = 'mx-guion-documental'
export const VERSION_DEL_ESTILO = '0.4.0'
const CONTEXTO = { jurisdiccion: 'MX', dimension: 'estilo-guion', regimen: 'GENERAL', fecha: '2026-11-20' }

const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const casa = (texto: string, palabra: string) => new RegExp(`(?<![a-z0-9])${escapa(palabra)}(?![a-z0-9])`).test(texto)

/** El conocimiento del que sale el revisor: el paquete en la versión fijada, o el archivo que se le pase. */
function conocimientoDelEstilo(ruta?: string): unknown {
  if (ruta) return JSON.parse(readFileSync(ruta, 'utf8'))
  if (version !== VERSION_DEL_ESTILO) throw new Error(`el estudio fija el conocimiento ${VERSION_DEL_ESTILO} y el paquete trae ${version}: subir el pin es una decisión, con su diff`)
  return conocimiento
}

/** Arma el revisor; falla si el conocimiento no valida (un dominio roto no puede juzgar nada). */
export function cargaRevisor(ruta?: string): RevisorDeEstilo {
  const v = validaConocimiento(conocimientoDelEstilo(ruta))
  if (!v.conocimiento) throw new Error(`el conocimiento de estilo no valida: ${ruta ?? `tools/conocimiento ${version}`}`)
  const c = ruta ? v.conocimiento : seleccionaDominios(v.conocimiento, [DOMINIO_DEL_ESTILO])
  const claves = c.categorias.flatMap((k) => k.keywords.map((w) => normaliza(w)))
  return (texto, apoyo) => {
    const a = normaliza(apoyo)
    let t = normaliza(texto)
    for (const k of claves) if (casa(t, k) && casa(a, k)) t = t.replace(new RegExp(`(?<![a-z0-9])${escapa(k)}(?![a-z0-9])`, 'g'), ' ')
    if (!t.trim()) return null
    const r = evaluaSeguro(c, { contexto: CONTEXTO, conceptos: [{ descripcion: t }] })
    if (!('conceptos' in r)) return null
    const x = r.conceptos[0]!
    if (x.motivo !== 'regla' || x.veredicto !== 'bloquea') return null
    const cat = c.categorias.find((k) => k.clave === x.categoria)
    return { regla: cat?.nombre ?? String(x.categoria), palabras: (cat?.keywords ?? []).filter((w) => casa(t, normaliza(w))) }
  }
}
