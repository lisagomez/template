/**
 * El revisor de estilo del estudio documental: el motor del grafo de conocimiento sobre el dominio `mx-guion-documental`.
 * A cada frase se le tapan las palabras clave que también dicen sus hechos y el motor juzga lo que queda (lo que la frase
 * agrega): con regla, `bloquea`; sin regla, nada. El veredicto es del motor, nunca de un modelo.
 *
 * El dominio es una PROPUESTA SIN FIRMAR (docs/goals/documental-a2a-propuestas/dominio-guion-documental.json): el CLI y la
 * emulación lo usan para medir; el trabajador solo con DOCUMENTAL_ESTILO=propuesta, hasta que el laboratorio lo firme y se
 * siembre en tools/conocimiento.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { evaluaSeguro, normaliza, validaConocimiento } from '../../tools/grafo-conocimiento/dist/index.js'
import type { RevisorDeEstilo } from '../../tools/documental/dist/index.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
export const DOMINIO_PROPUESTO = join(RAIZ, 'docs/goals/documental-a2a-propuestas/dominio-guion-documental.json')
const CONTEXTO = { jurisdiccion: 'MX', dimension: 'estilo-guion', regimen: 'GENERAL', fecha: '2026-11-20' }

const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const casa = (texto: string, palabra: string) => new RegExp(`(?<![a-z0-9])${escapa(palabra)}(?![a-z0-9])`).test(texto)

/** Arma el revisor desde un archivo de conocimiento; falla si no valida (un dominio roto no puede juzgar nada). */
export function cargaRevisor(ruta = DOMINIO_PROPUESTO): RevisorDeEstilo {
  const v = validaConocimiento(JSON.parse(readFileSync(ruta, 'utf8')))
  if (!v.conocimiento) throw new Error(`el dominio de estilo no valida: ${ruta}`)
  const c = v.conocimiento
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
