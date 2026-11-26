/** `node dist/laboratorio/cli-tenants.js`: deriva los tenants sintéticos y corre la L2 (hashes reproducibles + barrido). */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { barridoPersonal, derivaTenants, DIR_LAB } from './tenants.js'

const a = derivaTenants(DIR_LAB)
const otra = mkdtempSync(join(tmpdir(), 't25-rederiva-'))
const b = derivaTenants(otra)
const iguales = a.every((m, i) => JSON.stringify(m.archivos) === JSON.stringify(b[i]!.archivos))
rmSync(otra, { recursive: true, force: true })
console.log('tenant        modo       celda            tiendas  pedidos  lineas   clientes  archivos')
for (const m of a) console.log(`${m.tenant.id.padEnd(13)} ${m.tenant.modo.padEnd(10)} ${m.tenant.celda.padEnd(16)} ${String(m.filas['tiendas.csv']).padStart(7)}  ${String(m.filas['pedidos.csv']).padStart(7)}  ${String(m.filas['lineas_pedido.csv']).padStart(7)}  ${String(m.filas['clientes.csv']).padStart(8)}  ${Object.keys(m.archivos).length}`)
const hallazgos = barridoPersonal(join(DIR_LAB, 'tenants'))
console.log(`L2 · derivación reproducible (sha256 idénticos en una segunda derivación): ${iguales ? 'sí' : 'NO'}`)
console.log(`L2 · barrido de datos personales (correo, teléfono de 10 dígitos, CURP): ${hallazgos.length} coincidencias`)
for (const h of hallazgos.slice(0, 5)) console.log(`  ${h}`)
process.exitCode = iguales && hallazgos.length === 0 ? 0 : 1
