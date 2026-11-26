/**
 * L1 · prueba de contrato: `tools/list`, `--help` y Agent Card salen del mismo esquema. Se lee la superficie QUE
 * CORRE (spawn real del MCP por stdio y del CLI), no el archivo que dice correr. Y la contraprueba: una superficie
 * cambiada a mano da rojo.
 */
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { aSkills, aToolsList, clasifica, divergencias, huellaContrato, saltoCubre } from '../dist/index.js'
import { CONTRATO_ESTUDIO, CONTRATO_ORACULO } from '../dist/contratos/index.js'
import { DIR_TOOLS, generaContratos } from '../dist/contratos/genera.js'
import { salidaCli, toolsListReal } from '../dist/contrato/superficies-reales.js'

const ORACULO = join(DIR_TOOLS, 'oraculo-empresarial')
const ESTUDIO = join(DIR_TOOLS, 'estudio-dashboards')

test('los archivos generados coinciden con su fuente zod', () => {
  for (const r of generaContratos('comprueba')) assert.equal(r.igual, true, `${r.ruta} difiere: node tools/plataforma/dist/cli.js genera-contratos --aplicar`)
})

test('el tools/list que corre el Oráculo es el del contrato', async () => {
  const real = await toolsListReal({ comando: process.execPath, args: ['src/cli.ts', 'mcp'], cwd: ORACULO })
  assert.deepEqual(divergencias(aToolsList(CONTRATO_ORACULO), real), [])
})

test('la ayuda del CLI del Oráculo trae la huella del contrato y cada subcomando existe', () => {
  const ayuda = JSON.parse(salidaCli({ comando: process.execPath, args: ['src/cli.ts', 'ayuda'], cwd: ORACULO })) as { comandos: Record<string, string>; contrato: { huella: string } }
  assert.equal(ayuda.contrato.huella, `sha256:${huellaContrato(CONTRATO_ORACULO)}`)
  const comandos = Object.keys(ayuda.comandos).map((c) => c.split(' ')[0])
  for (const h of CONTRATO_ORACULO.herramientas) if (h.cli.comando) assert.ok(comandos.includes(h.cli.comando), `${h.nombre}: el CLI no tiene «${h.cli.comando}»`)
})

test('el --help del Estudio anuncia exactamente las herramientas del contrato', () => {
  const ayuda = salidaCli({ comando: process.execPath, args: ['dist/cli/index.js', '--ayuda'], cwd: ESTUDIO })
  const linea = ayuda.split('\n').find((l) => l.startsWith('Subcomandos:')) ?? ''
  const anunciadas = linea.replace('Subcomandos: ', '').split(' · ').map((s) => s.split(' ')[0]).filter((s) => s && s !== 'agente')
  assert.deepEqual(anunciadas.sort(), CONTRATO_ESTUDIO.herramientas.map((h) => h.nombre).sort())
})

test('las skills de la Agent Card son las herramientas del contrato, filtradas por permiso', () => {
  assert.deepEqual(aSkills(CONTRATO_ORACULO).map((s) => s.id), CONTRATO_ORACULO.herramientas.map((h) => `oraculo.${h.nombre}`))
  const soloLeer = aSkills(CONTRATO_ORACULO, new Set(['datos:leer']))
  assert.ok(soloLeer.every((s) => s.tags.includes('datos:leer')) && soloLeer.length === 3)
})

test('contraprueba: una descripción cambiada a mano en el Oráculo da rojo', async () => {
  const copia = mkdtempSync(join(tmpdir(), 't25-sabotaje-contrato-'))
  cpSync(join(ORACULO, 'src'), join(copia, 'src'), { recursive: true })
  cpSync(join(ORACULO, 'package.json'), join(copia, 'package.json'))
  const ruta = join(copia, 'src', 'contrato.generado.json')
  const g = JSON.parse(readFileSync(ruta, 'utf8')) as { herramientas: { description: string }[] }
  g.herramientas[1]!.description += ' (editado a mano)'
  writeFileSync(ruta, JSON.stringify(g, null, 2))
  const real = await toolsListReal({ comando: process.execPath, args: ['src/cli.ts', 'mcp'], cwd: copia })
  const d = divergencias(aToolsList(CONTRATO_ORACULO), real)
  assert.equal(d.length, 1)
  assert.equal(d[0]!.campo, 'description')
})

test('clasificar contratos: quitar o endurecer es mayor, añadir opcional es menor', () => {
  const base = aToolsList(CONTRATO_ORACULO)
  const sinUna = base.slice(1)
  assert.equal(clasifica(base, sinUna).cambio, 'mayor')
  const conOpcional = base.map((h, i) => (i === 1 ? { ...h, inputSchema: { ...h.inputSchema, properties: { ...(h.inputSchema.properties as object), idioma: { type: 'string' } } } } : h))
  assert.equal(clasifica(base, conOpcional).cambio, 'menor')
  const conObligatorio = base.map((h, i) => (i === 1 ? { ...h, inputSchema: { ...h.inputSchema, required: ['pregunta', 'idioma'] } } : h))
  assert.equal(clasifica(base, conObligatorio).cambio, 'mayor')
  assert.equal(saltoCubre('1.6.0', '1.7.0', 'mayor'), false)
  assert.equal(saltoCubre('1.6.0', '2.0.0', 'mayor'), true)
  assert.equal(saltoCubre('1.6.0', '1.6.1', 'menor'), false)
  // Hacia atrás no es un salto: comparar componente a componente daba `2.0.0 → 1.7.0` como «menor» (revisor fresco).
  assert.equal(saltoCubre('2.0.0', '1.7.0', 'menor'), false)
  assert.equal(saltoCubre('1.5.3', '1.4.9', 'parche'), false)
  assert.equal(saltoCubre('0.5.0', '0.4.9', 'ninguno'), false)
  assert.equal(saltoCubre('2.0.0', '2.0.0', 'ninguno'), true)
})
