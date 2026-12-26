/**
 * LA METADATA DE LOS WORKSPACES, DEL PLANO DE CONTROL A LA D1 DE CADA AGENCIA: escribe un archivo SQL por tenant para
 * `wrangler d1 execute --remote --file`, e imprime los comandos. No llama a Cloudflare ni crea nada: crear las bases y
 * cargarlas es un paso aparte, con el sí del laboratorio y en la cuenta que su AISIA permite (solo sintéticos).
 *
 *   node dist/laboratorio/cli-borde-workspaces.js                      → todas las agencias con workspaces
 *   node dist/laboratorio/cli-borde-workspaces.js t-golfo --salida dir → solo esa, en esa carpeta
 *
 * Lee el plano de control del laboratorio (`<laboratorio>/control/pg`), el mismo que escribe `cli-alta-cliente`.
 */
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { basePglite, migra } from '../base/pglite.js'
import { binding } from '../borde/index.js'
import { DIR_MIGRACIONES_D1, huellaProyeccion, leeProyeccion, sqlProyeccion } from '../borde/workspaces.js'
import { PREFIJO } from './cloudflare-cuenta.js'
import { DIR_LAB } from './tenants.js'

const args = process.argv.slice(2)
const iSalida = args.indexOf('--salida')
const salida = iSalida >= 0 ? args[iSalida + 1] : mkdtempSync(join(tmpdir(), 't25-borde-workspaces-'))
if (!salida) { console.error('falta la carpeta después de --salida'); process.exit(1) }
const pedidos = args.filter((a, i) => !a.startsWith('--') && i !== iSalida + 1)

const dirPg = join(DIR_LAB, 'control', 'pg')
if (!existsSync(dirPg)) { console.error(`no hay plano de control en ${dirPg}: primero da de alta clientes con cli-alta-cliente`); process.exit(1) }
const base = await basePglite({ dataDir: dirPg })
await migra(base)
const conWorkspaces = (await base.consulta<{ tenant_id: string }>('select distinct tenant_id from t25.workspaces order by tenant_id')).map((f) => f.tenant_id)
const tenants = pedidos.length ? pedidos : conWorkspaces
mkdirSync(salida, { recursive: true })

const l: string[] = [`## La metadata de los workspaces para el borde (${new Date().toISOString().slice(0, 16)} UTC)`, '']
for (const t of tenants) {
  const p = await leeProyeccion(base, t)
  const archivo = join(salida, `${t}-workspaces.sql`)
  writeFileSync(archivo, sqlProyeccion(p))
  l.push(`- \`${t}\` → \`${archivo}\`: ${p.workspaces.length} workspaces, ${p.personas.length} asignaciones, ${p.contextos.length} contextos, ${p.indice.length} aplicaciones y ${p.modulos.length} módulos en el índice · huella ${huellaProyeccion(p).slice(0, 12)}`)
}
// Cerrar la base ANTES de imprimir, como los demás CLI del laboratorio: PGlite mantiene vivo el proceso si no.
await base.cierra()

if (!tenants.length) l.push('No hay workspaces en el plano de control: nada que proyectar.')
else {
  l.push('', 'Nada salió de esta máquina. Para cargarlo, desde `borde/` y con el token de la cuenta del laboratorio por entorno:', '')
  for (const t of tenants) {
    const nombre = `${PREFIJO}${t}`
    l.push(`    npx wrangler d1 create ${nombre} --jurisdiction us          # binding ${binding(t)}, solo si no existe`)
    l.push(`    npx wrangler d1 migrations apply ${nombre} --remote -c cloudflare/wrangler.toml`)
    l.push(`    npx wrangler d1 execute ${nombre} --remote --file ${join(salida, `${t}-workspaces.sql`)} -y`)
  }
  l.push('', `Las migraciones están en \`${DIR_MIGRACIONES_D1}\`. Cada carga reemplaza la anterior entera.`)
}
console.log(l.join('\n'))
