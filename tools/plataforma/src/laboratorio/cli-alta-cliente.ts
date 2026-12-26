/**
 * EL PASO DEL ALTA: da de alta el workspace de un cliente y guarda su contexto estructurado en el plano de control.
 *
 *   node dist/laboratorio/cli-alta-cliente.js contexto.json --retencion 90            → ensayo, no escribe nada
 *   node dist/laboratorio/cli-alta-cliente.js contexto.json --retencion 90 --aplica   → escribe
 *
 * Qué escribe, y qué NO:
 *
 * - **Escribe** la fila del workspace (`t25.workspaces`) y su contexto estructurado (`t25.workspace_contexto`). El
 *   texto libre de la entrevista no entra: eso sigue en el documento firmado del alta (migración 010).
 * - **NO toca el índice.** Encender herramientas es otra decisión y lleva firma: este guion imprime la derivación para
 *   que el documento la lleve, pero no escribe ni una fila de `t25.indice`. Que el alta y el encendido sean dos pasos
 *   es el punto, no una limitación por hacer.
 * - **NO asigna personas.** Sin una fila en `t25.workspace_personas` no entra NADIE al workspace (RF-114), ni el admin
 *   de la agencia. Se avisa al final en vez de asignar por conveniencia.
 *
 * `--retencion` es OBLIGATORIO y no tiene defecto: es el plazo acordado con el cliente (RF-125), y un defecto
 * inventado aquí sería un acuerdo que nadie tuvo.
 */
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { basePglite, migra } from '../base/pglite.js'
import { derivaIndice, type ContextoCliente } from '../alta/contexto.js'
import { guardaContexto } from '../alta/guardado.js'
import { altaWorkspace } from '../control/workspaces.js'
import { APLICACIONES_LAB, MODULOS_LAB } from './indice-lab.js'
import { DIR_LAB } from './tenants.js'

const CAMPOS = ['workspace', 'nombre', 'agencia', 'giro', 'pregunta', 'leenTableros', 'decisionesRecurrentes', 'quiereDiagnostico', 'datosSalenDelPerimetro', 'pideAgenteSinPersona'] as const

const args = process.argv.slice(2)
const ruta = args.find((a) => !a.startsWith('--'))
const aplica = args.includes('--aplica')
const iRet = args.indexOf('--retencion')
const retencion = iRet >= 0 ? Number(args[iRet + 1]) : NaN

function muere(m: string): never { console.error(m); process.exit(1) }

if (ruta === undefined) muere('falta el contexto: cli-alta-cliente.js contexto.json --retencion <días> [--aplica]')
if (!Number.isInteger(retencion) || retencion <= 0) {
  muere('falta --retencion <días>: es el plazo acordado con el cliente (RF-125) y no tiene defecto, porque un defecto\ninventado aquí sería un acuerdo que nadie tuvo.')
}

const crudo = JSON.parse(readFileSync(ruta, 'utf8')) as Record<string, unknown>
const faltan = CAMPOS.filter((k) => !(k in crudo))
if (faltan.length > 0) muere(`al contexto le faltan campos, y aquí no se suponen: ${faltan.join(', ')}`)
const c = crudo as unknown as ContextoCliente

// Derivar ANTES de escribir: si una regla nombra algo que no está en el catálogo, revienta aquí y no a medio alta.
const d = derivaIndice(c, { aplicaciones: APLICACIONES_LAB, modulos: MODULOS_LAB })

// En una máquina fría el laboratorio no existe todavía y PGlite no crea el directorio padre: lo creamos nosotros.
// Es la misma clase de fallo que «el recorrido supone el laboratorio por defecto», ya cazada una vez.
const dirControl = join(DIR_LAB, 'control')
mkdirSync(dirControl, { recursive: true })
const base = await basePglite({ dataDir: join(dirControl, 'pg') })
await migra(base)

if (aplica) {
  await altaWorkspace(base, { id: c.workspace, tenant: c.agencia, nombre: c.nombre, retencionDias: retencion })
  await guardaContexto(base, c, `CONTEXTO-CLIENTE-${c.workspace}.md`)
}

// Cerrar la base ANTES de imprimir: PGlite mantiene el proceso vivo si no se cierra, y un guion que no termina en un
// paso de alta se lee como un alta a medias. Los demás CLI del laboratorio hacen lo mismo al final.
await base.cierra()

const l: string[] = []
l.push(aplica ? `## Alta aplicada: ${c.nombre}` : `## Ensayo del alta: ${c.nombre} (NO se escribió nada)`, '')
l.push(`Workspace \`${c.workspace}\` de la agencia \`${c.agencia}\`. Retención acordada: ${retencion} días.`, '')
if (aplica) {
  l.push('Escrito: la fila del workspace y su contexto estructurado. El texto de la entrevista NO: vive en el documento.', '')
} else {
  l.push('Para escribirlo, repite con `--aplica`.', '')
}

l.push('### Lo que le tocaría (derivado, NO aplicado)', '')
if (d.aplicaciones.length === 0) {
  l.push('Ninguna aplicación: el contexto no habilita nada.', '')
} else {
  l.push('| Aplicación | Alcance | Encendidos |', '|---|---|---|')
  for (const a of d.aplicaciones) {
    const nom = APLICACIONES_LAB.find((x) => x.id === a.aplicacion)?.nombre ?? a.aplicacion
    l.push(`| ${nom} | ${a.alcance} | ${a.encendidos.join(', ') || '_nada: todo espera aprobación_'} |`)
  }
  l.push('')
}
for (const m of d.modulos.filter((x) => x.encendido)) l.push(`- **${m.aplicacion}/${m.modulo}** — ${m.porque}`)
const porAprobar = d.modulos.filter((m) => m.exigeAprobacion)
if (porAprobar.length > 0) {
  l.push('', '### Espera la aprobación del admin del tenant (RF-65)', '')
  for (const m of porAprobar) l.push(`- **${m.aplicacion}/${m.modulo}** — ${m.porque}`)
}
if (d.sinResolver.length > 0) {
  l.push('', '### Sin resolver', '')
  for (const s of d.sinResolver) l.push(`- ${s}`)
}

l.push('', '### Falta', '')
l.push('- **El índice no se tocó.** Encender herramientas es otra decisión, con firma.')
l.push(`- **Nadie entra todavía a \`${c.workspace}\`**: sin una fila en \`t25.workspace_personas\` no entra NADIE (RF-114),`)
l.push('  tampoco el admin de la agencia. Se asigna con `asignaPersona`.')
console.log(l.join('\n'))
