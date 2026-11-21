/**
 * Da una credencial del estudio documental. El secreto NO se imprime: se escribe en un archivo con permisos 600.
 * Uso: node scripts/documental/credencial.ts <nombre> <persona|agente> <archivo-de-salida>
 */
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { carpetaDeTrabajo, creaAlmacen } from '../../tools/documental/dist/node/index.js'

const [nombre, rol, salida] = process.argv.slice(2)
if (!nombre || (rol !== 'persona' && rol !== 'agente') || !salida) throw new Error('uso: credencial.ts <nombre> <persona|agente> <archivo>')
const { secreto, huella } = await creaAlmacen(join(carpetaDeTrabajo(), 'a2a')).creaCredencial(nombre, rol)
await writeFile(salida, secreto, { mode: 0o600 })
console.log(`credencial de ${rol} para «${nombre}»: huella ${huella.slice(0, 19)}…, secreto en ${salida} (600, no se imprime)`)
