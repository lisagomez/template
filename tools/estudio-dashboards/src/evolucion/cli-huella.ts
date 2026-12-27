/**
 * La huella que firma el laboratorio: `npm run huella:gene -- genes/<archivo>.json`. Imprime la huella del gene sin su
 * campo `firma` y si la firma que trae, si trae una, sigue valiendo. No escribe nada: la firma la pone una persona.
 */
import { readFileSync } from 'node:fs'
import { DOMINIO_ESTUDIO } from './estudio/dominio.js'
import { esquemaGene } from './nucleo/esquemas.js'
import { firmado, huellaGene, idGene, revisaGene } from './nucleo/revisa.js'

const archivo = process.argv[2]
if (!archivo) {
  console.error('uso: npm run huella:gene -- genes/<archivo>.json')
  process.exit(2)
}
const crudo: unknown = JSON.parse(readFileSync(archivo, 'utf8'))
const forma = esquemaGene.safeParse(crudo)
if (!forma.success) {
  console.error(`${archivo}: no es un gene: ${forma.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' · ')}`)
  process.exit(1)
}
const g = forma.data
console.log(`${idGene(g)}  ${huellaGene(g)}`)
if (!g.firma) console.log('sin firma')
else console.log(firmado(g) ? `firmado por ${g.firma.por} el ${g.firma.fecha}: vigente` : 'la firma no corresponde a este contenido: no vale')
const r = revisaGene(crudo, DOMINIO_ESTUDIO)
if (!r.ok) {
  console.error(r.errores.map((e) => `${e.ruta}: ${e.mensaje}`).join('\n'))
  process.exit(1)
}
