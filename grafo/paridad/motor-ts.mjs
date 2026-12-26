// El otro lado de la paridad: @tu-scope/grafo-conocimiento (el motor TS de la casa) sobre los mismos casos.
//
// Uso: node motor-ts.mjs <conocimiento.json> <casos.json> <hoy> [--solo-esquema]
//   → JSON {id: resultado | {error}} por stdout. Con --solo-esquema el conocimiento solo se parsea (el sintético
//   es inválido a propósito); sin él, tiene que pasar validaConocimiento entero.
// Lee el dist del paquete del monorepo: `npm --prefix tools/grafo-conocimiento run build` antes.
import { readFileSync } from 'node:fs'
import { Conocimiento, evalua, validaConocimiento } from '../../tools/grafo-conocimiento/dist/index.js'

const [, , rutaConocimiento, rutaCasos, hoy, modo] = process.argv
const crudo = JSON.parse(readFileSync(rutaConocimiento, 'utf8'))
const { _meta, ...sinMeta } = crudo
let conocimiento
if (modo === '--solo-esquema') {
  conocimiento = Conocimiento.parse(sinMeta)
} else {
  const v = validaConocimiento(sinMeta)
  if (!v.ok || v.conocimiento === null) {
    console.error(`el conocimiento no valida: ${JSON.stringify(v.problemas.slice(0, 3))}`)
    process.exit(2)
  }
  conocimiento = v.conocimiento
}
const salidas = {}
for (const caso of JSON.parse(readFileSync(rutaCasos, 'utf8'))) {
  try {
    salidas[caso.id] = evalua(conocimiento, caso.entrada, { hoy })
  } catch (e) {
    salidas[caso.id] = { error: String(e.message ?? e).slice(0, 300) }
  }
}
process.stdout.write(JSON.stringify(salidas))
