/**
 * Decide sobre el paquete con una credencial (solo la de PERSONA puede). Aprobar no publica: subir lo hace la persona.
 * Uso: node scripts/documental/aprueba.ts <base> <archivo-credencial> <tarea> <huella> <aprobado|rechazado> [motivo]
 */
import { readFile } from 'node:fs/promises'

const [base = 'http://localhost:3000', archivo = '', tarea, huella, decision, motivo] = process.argv.slice(2)
const secreto = (await readFile(archivo, 'utf8')).trim()
const r = await fetch(`${base}/api/documental/aprobacion`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${secreto}` }, body: JSON.stringify({ tarea, huella, decision, ...(motivo ? { motivo } : {}) }) })
console.log(`HTTP ${r.status} ${JSON.stringify(await r.json())}`)
