/**
 * La evolución, fase 6 (spec 022; TAR-22, RF-12): una vertical SIMULADA de Hermes propone una cápsula por A2A. Pasa por
 * las mismas reglas que la corrección de una persona, no aprueba ni activa nada, y nada escribe hacia ella.
 *
 * La vertical es un cliente A2A real (SDK oficial, Agent Card firmada que verifica antes de delegar) contra la puerta de
 * la evolución en 127.0.0.1. Su casa es un temporal con forma de `~/.hermes`: este proceso corre con `HOME` y
 * `HERMES_HOME` apuntando ahí, así que cualquier escritura hacia Hermes caería dentro, y la última prueba la busca.
 */
import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { test } from 'node:test'
import { creaClienteA2A, emiteToken, NoExiste, puertoLibre, sirve, verificadorDe, type ClienteA2A } from '../../trio/dist/a2a/index.js'
import { DOMINIO_ESTUDIO, entidadDe, huellaVuelta, type Capsula } from '../dist/evolucion/index.js'
import { apruebaYActiva, revierte } from '../dist/evolucion/trio/activa.js'
import { DEPARTAMENTO } from '../dist/evolucion/trio/departamento.js'
import { autorDeVertical, credencialVertical, servicioDeVertical, servicioHermes } from '../dist/evolucion/trio/hermes.js'
import { CLIENTE, INQUILINO, laboratorio, RAIZ, vuelta, type Lab } from './_lab-evolucion.ts'

const VERTICAL = 'software'
const AUTOR = autorDeVertical(VERTICAL)
const ADMIN = 'admin-golfo'
const KID = 'evolucion-hermes'

// La casa de la vertical, antes de cualquier prueba.
const CASA = mkdtempSync(join(tmpdir(), 'casa-hermes-'))
const HERMES = join(CASA, '.hermes')
const SEMILLA: Record<string, string> = {
  'config.yaml': 'model: fijo\n', 'memories/MEMORY.md': '# lo que la vertical recuerda\n', 'skills/estudio/SKILL.md': '---\nname: estudio\n---\n',
  [`verticales/${VERTICAL}/estado.json`]: '{"autoaprendizaje":false}\n',
}
for (const [ruta, texto] of Object.entries(SEMILLA)) { mkdirSync(dirname(join(HERMES, ruta)), { recursive: true }); writeFileSync(join(HERMES, ruta), texto) }
process.env.HOME = CASA
process.env.HERMES_HOME = HERMES

/** Cada archivo de un árbol con su huella, su tamaño y su fecha de modificación; cada carpeta, también. */
function foto(dir: string): Record<string, string> {
  const r: Record<string, string> = {}
  const anda = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name)
      if (e.isDirectory()) { r[`${relative(dir, p)}/`] = String(statSync(p).mtimeMs); anda(p) } else r[relative(dir, p)] = `${createHash('sha256').update(readFileSync(p)).digest('hex').slice(0, 16)} ${statSync(p).size} ${statSync(p).mtimeMs}`
    }
  }
  anda(dir)
  return r
}
const FOTO_CASA = foto(CASA)

// Toda conexión de salida de este proceso pasa por aquí; la vertical usa la suya.
const fetchDeLaVertical = globalThis.fetch
const salientes: string[] = []
globalThis.fetch = ((entrada: Parameters<typeof fetch>[0], init?: RequestInit) => {
  salientes.push(entrada instanceof Request ? entrada.url : String(entrada))
  return fetchDeLaVertical(entrada, init)
}) as typeof fetch

interface Puerta {
  cliente(o?: { vertical?: string; cliente?: string; skills?: string[]; persona?: boolean }): ClienteA2A
  cierra(): Promise<void>
}

/** La puerta de la vertical sobre el trío del laboratorio, servida en 127.0.0.1 con su Agent Card firmada. */
async function puerta(l: Lab, o: { topeDiario?: number } = {}): Promise<Puerta> {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const secreto = randomBytes(24).toString('hex')
  const puerto = await puertoLibre()
  const base = `http://127.0.0.1:${puerto}`
  const servicio = servicioHermes({ trio: l.trio, vertical: VERTICAL, libroDe: () => l.libro, base, secretoTokens: secreto, llaveFirma: privateKey, kid: KID, ...o })
  const servidor = await sirve(servicio.atiende, puerto)
  const verificador = verificadorDe({ [KID]: publicKey.export({ type: 'spki', format: 'pem' }).toString() })
  const exp = Date.now() + 3_600_000
  return {
    cliente: (c = {}) => creaClienteA2A({
      urlTarjeta: `${base}/.well-known/agent-card.json`, verificador, fetch: fetchDeLaVertical,
      // La credencial de siempre, o una emitida de más (persona, skills de más) para ver que la puerta no la honra.
      token: () => c.skills || c.persona
        ? emiteToken(secreto, { tenant: INQUILINO, servicio: servicioDeVertical(c.vertical ?? VERTICAL), skills: c.skills ?? ['pide'], persona: c.persona === true, exp })
        : credencialVertical(secreto, { vertical: c.vertical ?? VERTICAL, cliente: c.cliente ?? CLIENTE, exp }),
    }),
    cierra: () => servidor.cierra(),
  }
}

/** La vuelta que la vertical vio salir mal ya está en la historia del cliente: la registró el Estudio, no la vertical. */
const enLaHistoria = async (l: Lab): Promise<string> => (await l.libro.agregaVuelta({ ...vuelta, aplicada: false })).huella
const PARAMETROS = { termino: 'ventas', de: 'ventas_brutas', a: 'ventas_netas' }

/** La cápsula que arma la vertical de su lado, sin tocar la capa: la misma corrección que haría la persona. */
function capsulaDeLaVertical(l: Lab, huella: string, cambios: Partial<Capsula> = {}): Capsula {
  const gene = [...l.genes.values()][0]!
  const p = cambios.parametros ?? PARAMETROS
  return {
    id: `cap-hermes-${huella.slice(7, 19)}`, cliente: CLIENTE, gene: `${gene.id}@${gene.version}`, razon: 'metrica_equivocada', entidad: entidadDe(gene, p), parametros: p,
    evidencia: { vuelta: huella, antes: { metricas: [p['de']!] }, despues: { metricas: [p['a']!] } },
    autor: AUTOR, vigente_desde: vuelta.fecha, registrado: new Date().toISOString(), activable: true, ...cambios,
  }
}

const pide = (cli: ClienteA2A, c: unknown, o: { departamento?: string; inquilino?: string } = {}) =>
  cli.envia(o.inquilino ?? INQUILINO, 'pide', { departamento: o.departamento ?? DEPARTAMENTO, entrada: { capsula: c } })
type Tarea = { task_id: string; estado: string; huella: string }
const tareaDe = (v: Awaited<ReturnType<typeof pide>>): Tarea | undefined => (v.artefactos['solicitud'] as { tareas?: Tarea[] } | undefined)?.tareas?.[0]
const limpia = (l: Lab) => rmSync(l.raiz, { recursive: true, force: true })
const tipos = async (l: Lab) => (await l.libro.eventos()).map((e) => `${e.tipo}:${e.actor}`)

test('TAR-22: la vertical propone por A2A, el Supervisor la juzga, la vertical no la aprueba y una persona la activa y la revierte', async () => {
  const l = laboratorio()
  const p = await puerta(l)
  try {
    const huella = await enLaHistoria(l)
    const c = capsulaDeLaVertical(l, huella)
    const v = await pide(p.cliente(), c)
    assert.equal(v.estado, 'espera', v.motivo ?? '')
    assert.equal(v.motivo, 'espera a una persona')
    const t = tareaDe(v)!
    const fila = await l.trio.orq.lee(INQUILINO, t.task_id)
    assert.equal(fila?.estado, 'aprobada')
    assert.deepEqual(fila?.veredicto?.gates.filter((g) => g.estado !== 'paso'), [], 'los nueve gates de una corrección, en verde')
    assert.deepEqual(await tipos(l), [`propuesta:${AUTOR}`], 'el libro dice que la propuso la vertical')

    // La vertical no aprueba: su credencial no abre `aprueba`, y una emitida de más tampoco pasa la puerta.
    await assert.rejects(p.cliente().envia(INQUILINO, 'aprueba', { task_id: t.task_id, huella: t.huella, persona: AUTOR }), NoExiste)
    const deMas = await p.cliente({ skills: ['pide', 'aprueba', 'decide', 'responde', 'traza'], persona: true }).envia(INQUILINO, 'aprueba', { task_id: t.task_id, huella: t.huella, persona: AUTOR })
    assert.equal(deMas.estado, 'rechazada')
    assert.equal(await l.trio.orq.vigencia(INQUILINO, t.task_id), 'sin_aprobar')

    // Una persona aprueba sobre la huella y activa, como con cualquier cápsula.
    const r = await apruebaYActiva({ trio: l.trio, libro: l.libro, genes: l.genes, dominio: DOMINIO_ESTUDIO }, t.task_id, t.huella, ADMIN)
    assert.equal(r.ok && r.version, 1, JSON.stringify(r))

    // La misma corrección otra vez: RF-11 la manda a una persona, y la vertical no puede contestar la pregunta.
    const rec = await pide(p.cliente(), capsulaDeLaVertical(l, huella, { id: 'cap-hermes-otra-vez' }))
    assert.equal(rec.estado, 'espera')
    assert.match(rec.motivo ?? '', /^RF-11: el código metrica_equivocada vuelve/)
    await assert.rejects(p.cliente().envia(INQUILINO, 'responde', { entrada: { motivo: 'ya está' } }, { taskId: rec.id }), NoExiste)

    assert.equal((await revierte({ libro: l.libro }, c.id, ADMIN)).ok, true)
    assert.deepEqual(await tipos(l), [`propuesta:${AUTOR}`, `aprobacion:${ADMIN}`, `activacion:${ADMIN}`, 'escalada:trio-evolucion', `reversion:${ADMIN}`])
    assert.equal((await l.libro.eventos())[3]!.datos['autor'], AUTOR, 'la escalada cita a la vertical')
  } finally { await p.cierra(); limpia(l) }
})

/** Lo que el trío y el libro dicen de una cápsula: rechazo de entrada, estado de la tarea, gates y libro. */
async function resultado(l: Lab, rechazo: string | null, taskId: string | undefined) {
  const f = taskId ? await l.trio.orq.lee(INQUILINO, taskId) : null
  return { rechazo, estado: f?.estado ?? null, gates: (f?.veredicto?.gates ?? []).map((g) => `${g.regla}:${g.estado}`), libro: (await l.libro.eventos()).map((e) => e.tipo) }
}

interface Caso { readonly nombre: string; readonly cambios?: Partial<Capsula>; readonly fueraDeLaHistoria?: boolean; readonly cae?: string; readonly entrada?: RegExp }
const FUERA = huellaVuelta({ ...vuelta, instruccion: 'Una vuelta que el cliente no tiene.', aplicada: false })

/** La app: propone, espera al Supervisor y asienta en el libro (`servicios/servidor/evolucion.ts`). */
async function porLaPersona(k: Caso) {
  const l = laboratorio()
  try {
    const c = { ...capsulaDeLaVertical(l, k.fueraDeLaHistoria ? FUERA : await enLaHistoria(l), k.cambios), autor: 'experta-01' }
    const s = await l.trio.propone(c)
    await l.trio.orq.quietas()
    const t = s.tareas[0]?.task_id
    if (t) await l.trio.asienta(c, t)
    return await resultado(l, s.rechazo, t)
  } finally { limpia(l) }
}

async function porLaVertical(k: Caso) {
  const l = laboratorio()
  const p = await puerta(l)
  try {
    const v = await pide(p.cliente(), capsulaDeLaVertical(l, k.fueraDeLaHistoria ? FUERA : await enLaHistoria(l), k.cambios))
    return await resultado(l, (v.artefactos['solicitud'] as { rechazo: string | null }).rechazo, tareaDe(v)?.task_id)
  } finally { await p.cierra(); limpia(l) }
}

const CASOS: readonly Caso[] = [
  { nombre: 'la buena' },
  { nombre: 'la vuelta que cita no está en la historia del cliente', fueraDeLaHistoria: true, cae: 'sombra_cliente' },
  { nombre: 'al revés: cambia respuestas esperadas del set', cambios: { parametros: { termino: 'ventas', de: 'ventas_netas', a: 'ventas_brutas' } }, cae: 'benchmark_paquete' },
  { nombre: 'un nombre en el término', cambios: { parametros: { termino: 'Juan Pérez', de: 'ventas_brutas', a: 'ventas_netas' } }, cae: 'sin_datos_personales' },
  { nombre: 'código en el término', cambios: { parametros: { termino: 'drop table ventas', de: 'ventas_brutas', a: 'ventas_netas' } }, entrada: /^cápsula inválida: parametros\.termino/ },
  { nombre: 'sin gene que la cubra (RF-23)', cambios: { gene: null, entidad: null, parametros: {}, evidencia: { vuelta: FUERA, antes: { metricas: ['ventas_brutas'] }, despues: {} }, activable: false }, entrada: /^RF-23: ningún gene del paquete cubre esta corrección/ },
]

test('TAR-22: mismas reglas. Cada cápsula sale igual por la puerta de la vertical que por la app de la persona', async () => {
  for (const k of CASOS) {
    const persona = await porLaPersona(k)
    const vertical = await porLaVertical(k)
    assert.deepEqual(vertical, persona, k.nombre)
    if (k.cae) assert.ok(vertical.gates.includes(`${k.cae}:fallo`), `${k.nombre}: cae en ${k.cae} (${vertical.gates.join(', ')})`)
    if (k.entrada) assert.match(vertical.rechazo ?? '', k.entrada, `${k.nombre}: no pasa de la entrada`)
    if (k.nombre === 'la buena') assert.equal(vertical.estado, 'aprobada')
    else assert.notEqual(vertical.estado, 'aprobada', k.nombre)
  }
})

test('una vertical no propone en nombre de otro ni ve lo ajeno', async () => {
  const l = laboratorio()
  const p = await puerta(l)
  try {
    const c = capsulaDeLaVertical(l, await enLaHistoria(l))
    const comoPersona = await pide(p.cliente(), { ...c, autor: 'experta-01' })
    assert.equal(comoPersona.estado, 'rechazada')
    assert.match(comoPersona.motivo ?? '', /lleva autor hermes-software: una vertical no propone en nombre de una persona/)
    const otroDepartamento = await pide(p.cliente(), c, { departamento: 'evolucion-paquete' })
    assert.match(otroDepartamento.motivo ?? '', /solo propone al departamento evolucion/)
    await assert.rejects(pide(p.cliente({ vertical: 'marketing' }), c), NoExiste, 'la credencial de otra vertical no abre esta puerta')
    const otroCliente = await pide(p.cliente({ cliente: 'centro_sur' }), c, { inquilino: 'centro-sur' })
    assert.equal(otroCliente.estado, 'rechazada')
    assert.match(otroCliente.motivo ?? '', /la cápsula es de golfo_norte, no de este inquilino/)
    assert.deepEqual(await tipos(l), [], 'nada de eso llegó al libro')

    // Lo que propuso una persona en el mismo cliente no existe para la vertical; lo suyo sí.
    const dePersona = await l.trio.propone({ ...c, id: 'cap-de-la-persona', autor: 'experta-01' })
    await assert.rejects(p.cliente().lee(INQUILINO, dePersona.id), NoExiste)
    const suya = await pide(p.cliente(), c)
    assert.equal((await p.cliente().lee(INQUILINO, suya.id)).id, suya.id)
  } finally { await p.cierra(); limpia(l) }
})

test('el tope de la vertical: 2 candidatas por día, y la persona sigue pudiendo proponer', async () => {
  const l = laboratorio()
  const p = await puerta(l)
  try {
    const huella = await enLaHistoria(l)
    for (const id of ['cap-hermes-uno', 'cap-hermes-dos']) assert.notEqual((await pide(p.cliente(), capsulaDeLaVertical(l, huella, { id }))).estado, 'rechazada', id)
    const tercera = await pide(p.cliente(), capsulaDeLaVertical(l, huella, { id: 'cap-hermes-tres' }))
    assert.equal(tercera.estado, 'rechazada')
    assert.match(tercera.motivo ?? '', /tope de 2 candidatas por día para la vertical software: no se anota/)
    const s = await l.trio.propone({ ...capsulaDeLaVertical(l, huella, { id: 'cap-de-la-persona' }), autor: 'experta-01' })
    assert.equal(s.rechazo, null)
    assert.deepEqual((await l.libro.eventos()).filter((e) => e.tipo === 'propuesta').map((e) => e.actor), [AUTOR, AUTOR, 'experta-01'])
  } finally { await p.cierra(); limpia(l) }
})

/** Todos los `.js` de un árbol. */
const js = (dir: string): string[] => readdirSync(dir, { withFileTypes: true, recursive: true }).filter((e) => e.isFile() && e.name.endsWith('.js')).map((e) => join(e.parentPath, e.name))

test('RF-12: ninguna escritura hacia la vertical. Su casa sigue igual, nadie salió a la red y el código no tiene ruta hacia ella', () => {
  assert.deepEqual(foto(CASA), FOTO_CASA, 'la casa de la vertical no cambió en todo el archivo')
  assert.deepEqual(salientes, [], 'ninguna conexión de salida desde la evolución, la puerta o el trío')
  const dist = join(RAIZ, 'dist', 'evolucion')
  for (const archivo of js(dist)) assert.doesNotMatch(readFileSync(archivo, 'utf8'), /HERMES_HOME|\.hermes\b|homedir\(/, relative(dist, archivo))
  const puertaJs = readFileSync(join(dist, 'trio', 'hermes.js'), 'utf8')
  const imports = [...puertaJs.matchAll(/^import .* from '([^']+)'/gm)].map((m) => m[1]).sort()
  assert.deepEqual(imports, ['../../../../trio/dist/a2a/index.js', '../../../../trio/dist/index.js', '../nucleo/esquemas.js', './departamento.js'], 'la puerta no importa fs, red ni procesos')
  assert.doesNotMatch(puertaJs, /fetch\(/)
  rmSync(CASA, { recursive: true, force: true })
})
