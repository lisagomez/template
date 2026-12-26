/**
 * El contexto de un cliente (JSON) → su set de herramientas, en markdown para pegar en el alta.
 *
 * Por qué existe: para que la entrevista NO decida el set a ojo. Quien entrevista llena el contexto; el set lo saca
 * `derivaIndice`, que es pura y probada. Si la entrevista pudiera escribir el set directamente, volveríamos a
 * `INDICE_LAB` escrito a mano, que es lo que esto viene a quitar.
 *
 * NO escribe en la base ni en el índice declarado: imprime. Aplicar el alta es otro paso, con firma.
 *
 *   node dist/alta/cli-deriva.js contexto.json
 *   cat contexto.json | node dist/alta/cli-deriva.js
 */
import { readFileSync } from 'node:fs'
import { derivaIndice, type ContextoCliente } from './contexto.js'
import { APLICACIONES_LAB, MODULOS_LAB } from '../laboratorio/indice-lab.js'

const CAMPOS = ['workspace', 'nombre', 'agencia', 'giro', 'pregunta', 'leenTableros', 'decisionesRecurrentes', 'quiereDiagnostico', 'datosSalenDelPerimetro', 'pideAgenteSinPersona'] as const

function lee(): ContextoCliente {
  const ruta = process.argv[2]
  const crudo = readFileSync(ruta !== undefined && ruta !== '-' ? ruta : 0, 'utf8')
  const c = JSON.parse(crudo) as Record<string, unknown>
  const faltan = CAMPOS.filter((k) => !(k in c))
  // Un campo ausente NO se asume: un `false` supuesto es un módulo apagado que nadie decidió apagar.
  if (faltan.length > 0) throw new Error(`al contexto le faltan campos, y aquí no se suponen: ${faltan.join(', ')}`)
  return c as unknown as ContextoCliente
}

const c = lee()
const d = derivaIndice(c, { aplicaciones: APLICACIONES_LAB, modulos: MODULOS_LAB })
const nombreApp = (id: string) => APLICACIONES_LAB.find((a) => a.id === id)?.nombre ?? id
const nombreMod = (ap: string, id: string) => MODULOS_LAB.find((m) => m.aplicacion === ap && m.id === id)?.nombre ?? id

const l: string[] = []
l.push(`## Lo que recibe ${c.nombre}`, '')
l.push(`Workspace \`${d.workspace}\` de la agencia \`${d.agencia}\`. Derivado del contexto, no elegido a mano.`, '')

if (d.aplicaciones.length === 0) {
  l.push('**Ninguna aplicación.** El contexto no habilita nada.', '')
} else {
  l.push('| Aplicación | Alcance | Encendidos |', '|---|---|---|')
  for (const a of d.aplicaciones) {
    const enc = a.encendidos.length > 0 ? a.encendidos.map((m) => nombreMod(a.aplicacion, m)).join(', ') : '_nada: todo espera aprobación_'
    l.push(`| ${nombreApp(a.aplicacion)} | ${a.alcance} | ${enc} |`)
  }
  l.push('')
}

const encendidos = d.modulos.filter((m) => m.encendido)
if (encendidos.length > 0) {
  l.push('### Por qué cada uno', '')
  for (const m of encendidos) l.push(`- **${nombreMod(m.aplicacion, m.modulo)}** — ${m.porque}`)
  l.push('')
}

const porAprobar = d.modulos.filter((m) => m.exigeAprobacion)
if (porAprobar.length > 0) {
  l.push('### Espera la aprobación del admin del tenant (RF-65)', '')
  l.push('El contexto los pide, pero el alta NO los enciende: actúan sin una persona o sacan datos del perímetro.', '')
  for (const m of porAprobar) l.push(`- **${nombreMod(m.aplicacion, m.modulo)}** — ${m.porque}`)
  l.push('')
}

if (d.sinResolver.length > 0) {
  l.push('### Lo que el contexto no alcanza a decidir', '')
  for (const s of d.sinResolver) l.push(`- ${s}`)
  l.push('')
}

l.push('```json', JSON.stringify({ [d.workspace]: d.aplicaciones }, null, 2), '```')
console.log(l.join('\n'))
