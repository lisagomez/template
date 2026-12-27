/**
 * Los genes de un paquete: un `.json` por gene y versión, validados enteros antes de aceptar uno solo. Un archivo malo
 * tumba la carga, como las reglas del trío: un gene a medias no se adivina.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Dominio, Gene } from './esquemas.js'
import { idGene, revisaGene } from './revisa.js'

export class GenesInvalidos extends Error {
  override readonly name = 'GenesInvalidos'
}

/** `id@version` → gene. El orden de lectura es el de los nombres de archivo. */
export function cargaGenes(dir: string, d: Dominio): Map<string, Gene> {
  if (!existsSync(dir)) throw new GenesInvalidos(`directorio de genes inexistente: ${dir}`)
  const archivos = readdirSync(dir).filter((a) => a.endsWith('.json')).sort()
  if (archivos.length === 0) throw new GenesInvalidos(`directorio de genes sin ningún .json: ${dir}`)
  const genes = new Map<string, Gene>()
  for (const archivo of archivos) {
    let crudo: unknown
    try { crudo = JSON.parse(readFileSync(join(dir, archivo), 'utf8')) } catch { throw new GenesInvalidos(`${archivo}: no es JSON`) }
    const r = revisaGene(crudo, d)
    if (!r.ok) throw new GenesInvalidos(`${archivo}: ${r.errores.map((e) => `${e.ruta}: ${e.mensaje}`).join(' · ')}`)
    const id = idGene(r.valor)
    if (genes.has(id)) throw new GenesInvalidos(`${archivo}: ${id} duplicado`)
    genes.set(id, r.valor)
  }
  return genes
}
