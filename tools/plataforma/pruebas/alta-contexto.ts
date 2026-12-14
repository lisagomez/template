/**
 * El alta de un cliente por su contexto: el set de herramientas sale del contexto y no de la mano de quien da el alta,
 * con su razón al lado. Lo que estas pruebas fijan sobre todo es lo que la derivación NO hace: no enciende un módulo
 * que exige aprobación (RF-65), no habilita lo que el contexto no pide (el defecto es apagado) y no puede nombrar nada
 * que no esté en el catálogo.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { derivaIndice, type Catalogo, type ContextoCliente } from '../dist/alta/contexto.js'
import { APLICACIONES_LAB, MODULOS_LAB } from '../dist/laboratorio/indice-lab.js'

/** El catálogo REAL del laboratorio: si una regla se desalinea del catálogo, estas pruebas lo cazan y no el cliente. */
const CATALOGO: Catalogo = { aplicaciones: APLICACIONES_LAB, modulos: MODULOS_LAB }

const base: ContextoCliente = {
  workspace: 'w-panaderia',
  nombre: 'Panadería La Esperanza (sintética)',
  agencia: 't-golfo',
  giro: 'panadería con tres sucursales',
  pregunta: [],
  leenTableros: [],
  decisionesRecurrentes: [],
  quiereDiagnostico: false,
  datosSalenDelPerimetro: false,
  pideAgenteSinPersona: false,
}
const con = (cambios: Partial<ContextoCliente>): ContextoCliente => ({ ...base, ...cambios })
const mod = (d: ReturnType<typeof derivaIndice>, aplicacion: string, modulo: string) =>
  d.modulos.find((m) => m.aplicacion === aplicacion && m.modulo === modulo)

test('el defecto es apagado: un contexto que no pide nada no habilita ninguna aplicación', () => {
  const d = derivaIndice(base, CATALOGO)
  assert.deepEqual(d.aplicaciones, [])
  assert.deepEqual(d.modulos, [])
  assert.ok(d.sinResolver.some((s) => s.includes('no habilita ninguna aplicación')))
})

test('cada módulo encendido trae su razón en los términos del contexto', () => {
  const d = derivaIndice(con({ pregunta: ['direccion'], quiereDiagnostico: true }), CATALOGO)
  const preguntar = mod(d, 'oraculo', 'preguntar')
  assert.ok(preguntar?.encendido)
  assert.match(preguntar.porque, /direccion/)
  assert.match(mod(d, 'oraculo', 'radiografia')?.porque ?? '', /diagnóstico periódico/)
})

test('RF-65: un módulo que SACA DATOS sale como propuesta, nunca encendido', () => {
  const d = derivaIndice(con({ pregunta: ['direccion'], datosSalenDelPerimetro: true }), CATALOGO)
  const m = mod(d, 'oraculo', 'sincroniza_fuera')
  assert.ok(m, 'el contexto lo pide, así que debe aparecer')
  assert.equal(m.encendido, false, 'la derivación no lo enciende: lo aprueba el admin del tenant')
  assert.equal(m.exigeAprobacion, true)
  const oraculo = d.aplicaciones.find((a) => a.aplicacion === 'oraculo')
  assert.ok(!oraculo?.encendidos.includes('sincroniza_fuera'), 'tampoco entra a los encendidos del índice')
})

test('RF-65: un módulo que ACTÚA SIN PERSONA sale como propuesta, nunca encendido', () => {
  const d = derivaIndice(con({ leenTableros: ['analista'], decisionesRecurrentes: ['surtido semanal'], pideAgenteSinPersona: true }), CATALOGO)
  const m = mod(d, 'estudio', 'agente_tablero')
  assert.ok(m)
  assert.equal(m.encendido, false)
  assert.equal(m.exigeAprobacion, true)
  assert.ok(!d.aplicaciones.find((a) => a.aplicacion === 'estudio')?.encendidos.includes('agente_tablero'))
})

test('RF-65: lo decide el catálogo, no la regla — marcar un módulo lo apaga sin tocar las reglas', () => {
  const marcado: Catalogo = {
    aplicaciones: APLICACIONES_LAB,
    modulos: MODULOS_LAB.map((m) => (m.aplicacion === 'oraculo' && m.id === 'preguntar' ? { ...m, sacaDatos: true } : m)),
  }
  const c = con({ pregunta: ['direccion'] })
  assert.equal(mod(derivaIndice(c, CATALOGO), 'oraculo', 'preguntar')?.encendido, true)
  assert.equal(mod(derivaIndice(c, marcado), 'oraculo', 'preguntar')?.encendido, false, 'el mismo contexto, apagado solo por el catálogo')
})

test('una aplicación cuyos módulos están todos por aprobar entra al índice vacía, y se dice', () => {
  const d = derivaIndice(con({ datosSalenDelPerimetro: true }), CATALOGO)
  const oraculo = d.aplicaciones.find((a) => a.aplicacion === 'oraculo')
  assert.deepEqual(oraculo?.encendidos, [], 'entra, para que el admin pueda aprobar dentro')
  assert.ok(d.sinResolver.some((s) => s.includes('sin nada encendido')))
})

test('el alcance sale de los roles, no de un campo que se pueda contradecir', () => {
  const dir = derivaIndice(con({ pregunta: ['direccion'] }), CATALOGO)
  assert.equal(dir.aplicaciones[0]?.alcance, 'solo dirección')
  const ana = derivaIndice(con({ pregunta: ['direccion', 'analista'] }), CATALOGO)
  assert.equal(ana.aplicaciones[0]?.alcance, 'dirección y analistas')
  const todos = derivaIndice(con({ pregunta: ['direccion', 'analista', 'operacion'] }), CATALOGO)
  assert.equal(todos.aplicaciones[0]?.alcance, 'toda la empresa')
})

test('el catálogo de métricas solo entra cuando más de un rol lee los mismos números', () => {
  const uno = derivaIndice(con({ leenTableros: ['direccion'], decisionesRecurrentes: ['surtido semanal'] }), CATALOGO)
  assert.equal(mod(uno, 'estudio', 'metricas'), undefined, 'con un solo lector no hay definiciones que acordar')
  const dos = derivaIndice(con({ leenTableros: ['direccion', 'analista'], decisionesRecurrentes: ['surtido semanal'] }), CATALOGO)
  assert.ok(mod(dos, 'estudio', 'metricas')?.encendido)
})

test('lo que el contexto no alcanza a decidir se nombra, no se adivina', () => {
  const sinDecisiones = derivaIndice(con({ leenTableros: ['direccion'] }), CATALOGO)
  assert.equal(mod(sinDecisiones, 'estudio', 'tableros'), undefined, 'un tablero sin decisión a la que servir no se habilita')
  assert.ok(sinDecisiones.sinResolver.some((s) => s.includes('ninguna decisión recurrente')))

  const sinLectores = derivaIndice(con({ decisionesRecurrentes: ['surtido semanal'] }), CATALOGO)
  assert.ok(sinLectores.sinResolver.some((s) => s.includes('nadie que lea tableros')))
})

test('pura: el mismo contexto da la misma derivación, carácter por carácter', () => {
  const c = con({ pregunta: ['direccion', 'analista'], leenTableros: ['analista', 'operacion'], decisionesRecurrentes: ['surtido semanal', 'mermas'], quiereDiagnostico: true, datosSalenDelPerimetro: true })
  assert.equal(JSON.stringify(derivaIndice(c, CATALOGO)), JSON.stringify(derivaIndice(c, CATALOGO)))
})

test('una regla no puede nombrar algo que no está en el catálogo: revienta en el alta, no en el cliente', () => {
  const sinEstudio: Catalogo = {
    aplicaciones: APLICACIONES_LAB.filter((a) => a.id !== 'estudio'),
    modulos: MODULOS_LAB.filter((m) => m.aplicacion !== 'estudio'),
  }
  assert.throws(() => derivaIndice(base, sinEstudio), /no está en el catálogo/)
})

test('RF-106 y RF-111: la derivación es de UN workspace de UNA agencia', () => {
  const d = derivaIndice(con({ pregunta: ['direccion'] }), CATALOGO)
  assert.equal(d.workspace, 'w-panaderia')
  assert.equal(d.agencia, 't-golfo')
  assert.throws(() => derivaIndice(con({ agencia: '' }), CATALOGO), /sin agencia/)
  assert.throws(() => derivaIndice(con({ workspace: '' }), CATALOGO), /UN workspace/)
})

test('lo que sale encaja con el índice: aplicación, alcance y encendidos', () => {
  const d = derivaIndice(con({ pregunta: ['direccion', 'analista'], leenTableros: ['analista'], decisionesRecurrentes: ['surtido semanal'], quiereDiagnostico: true }), CATALOGO)
  assert.deepEqual(d.aplicaciones, [
    { aplicacion: 'oraculo', alcance: 'dirección y analistas', encendidos: ['preguntar', 'radiografia'] },
    { aplicacion: 'estudio', alcance: 'dirección y analistas', encendidos: ['tableros'] },
  ])
  assert.deepEqual(d.sinResolver, [])
})
