/**
 * Operaciones de mantenimiento del runtime: lo que un runbook puede pedir y nada más (lista cerrada). Se invocan por el
 * HTTP interno con secreto, nunca desde una superficie de personas o agentes directamente: el frente A2A las corre
 * SOLO después de la aprobación humana del plan.
 */
import { existsSync, readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'

export const OPERACIONES = ['reconstruye_indice'] as const
export type Operacion = (typeof OPERACIONES)[number]

/** Fragmentos de un Markdown/texto por encabezado: título = el encabezado, contenido = lo que sigue. */
function fragmentos(texto: string): { titulo: string; contenido: string }[] {
  const out: { titulo: string; contenido: string }[] = []
  let titulo = 'Inicio'; let buf: string[] = []
  for (const l of texto.split('\n')) {
    if (/^#{1,6}\s/.test(l)) { if (buf.join('').trim()) out.push({ titulo, contenido: buf.join('\n').trim() }); titulo = l.replace(/^#+\s*/, ''); buf = [] } else buf.push(l)
  }
  if (buf.join('').trim()) out.push({ titulo, contenido: buf.join('\n').trim() })
  return out
}

/** Recrea el FTS5 del Oráculo y lo vuelve a llenar. Idempotente: si el índice existe, lo vacía y lo rehace. */
export function reconstruyeIndice(rutaDb: string): { documentos: number; entidades: number; reglas: number; fragmentos: number } {
  const db = new DatabaseSync(rutaDb)
  try {
    db.exec("CREATE VIRTUAL TABLE IF NOT EXISTS indice_busqueda USING fts5(inquilino, origen_id, tipo, titulo, contenido, origen_archivo, tokenize='unicode61 remove_diacritics 2'); DELETE FROM indice_busqueda;")
    const ins = db.prepare('INSERT INTO indice_busqueda (inquilino, origen_id, tipo, titulo, contenido, origen_archivo) VALUES (?, ?, ?, ?, ?, ?)')
    const docs = db.prepare('SELECT id, inquilino, tipo, nombre_archivo, ruta_original, resumen, emisor_rfc, receptor_rfc FROM documentos').all() as Record<string, string | null>[]
    let frags = 0
    for (const d of docs) {
      ins.run(d['inquilino']!, d['id']!, `documento:${d['tipo']}`, `${d['nombre_archivo']} (${d['tipo']})`, `${d['resumen']} ${d['emisor_rfc'] ?? ''} ${d['receptor_rfc'] ?? ''}`, d['ruta_original']!)
      const ruta = d['ruta_original'] ?? ''
      if (/\.(md|txt)$/i.test(ruta) && existsSync(ruta)) for (const [i, f] of fragmentos(readFileSync(ruta, 'utf8')).entries()) { ins.run(d['inquilino']!, `${d['id']}_frag_${i + 1}`, 'fragmento_documento', `${d['nombre_archivo']} › ${f.titulo}`, f.contenido, ruta); frags++ }
    }
    const ents = db.prepare('SELECT id, inquilino, tipo, clave, nombre, datos_json, origen_archivo FROM entidades').all() as Record<string, string>[]
    for (const e of ents) ins.run(e['inquilino']!, e['id']!, `entidad:${e['tipo']}`, `${e['tipo']!.toUpperCase()}: ${e['nombre']} (${e['clave']})`, `${e['nombre']} ${e['clave']} ${e['datos_json']}`, e['origen_archivo']!)
    const regs = db.prepare('SELECT id, inquilino, dominio, codigo, titulo, condicion, veredicto, explicacion, cita_textual, origen_archivo FROM reglas').all() as Record<string, string>[]
    for (const r of regs) ins.run(r['inquilino']!, r['id']!, `regla:${r['dominio']}`, `[${r['codigo']}] ${r['titulo']} (${r['veredicto']})`, `${r['titulo']} | Condición: ${r['condicion']} | Veredicto: ${r['veredicto']} | Explicación: ${r['explicacion']} | Cita: ${r['cita_textual']}`, r['origen_archivo']!)
    return { documentos: docs.length, entidades: ents.length, reglas: regs.length, fragmentos: frags }
  } finally { db.close() }
}
