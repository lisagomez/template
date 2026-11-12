#!/usr/bin/env node
/**
 * Pruebas del motor de la skill `actualizar-a2a` (`scripts/a2a/actualiza.mjs`), sin red: un repo de juguete con el SDK
 * fijado, un registro de npm sintético (paquetes `.tgz` de verdad, con su huella y su declaración de procedencia) y un
 * GitHub sintético con notas de versión. Todo vive en un temporal.
 * `node --test scripts/prueba-actualiza-a2a.ts`.
 */
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { actualiza, CODIGO } from './a2a/actualiza.mjs'
import { exportaciones } from './a2a/lib/paquete.mjs'
import { nombresImportados, revisaPines, usosDelRepo } from './a2a/lib/repo.mjs'

// El nombre del paquete se arma por partes para que el motor, al recorrer ESTE repo, no lea estas cadenas como usos.
const SDK = ['@a2a-js', 'sdk'].join('/')
const REPO = 'https://github.com/a2aproject/a2a-js'
const SLSA = 'https://slsa.dev/provenance/v1'
const BASE = mkdtempSync(join(tmpdir(), 'prueba-actualiza-a2a-'))
after(() => rmSync(BASE, { recursive: true, force: true }))

let contador = 0
const carpeta = (nombre: string): string => {
  const dir = join(BASE, `${nombre}-${contador++}`)
  mkdirSync(dir, { recursive: true })
  return dir
}
const escribe = (ruta: string, contenido: string): void => {
  mkdirSync(dirname(ruta), { recursive: true })
  writeFileSync(ruta, contenido)
}

interface Version {
  v: string
  protocolo?: string
  raiz?: string[]
  server?: string[] | null
  procedencia?: 'ok' | 'sin' | 'otro-repo' | 'otra-ref' | 'huella'
  bytesCambiados?: boolean
}

const RAIZ_BASE = ['Role', 'TaskState', 'A2A_PROTOCOL_VERSION', 'AgentCard']
const SERVER_BASE = ['DefaultRequestHandler', 'TaskStore']

/** Un repo de juguete con el SDK fijado en la raíz y en una herramienta, instalado y usado desde el código. */
function repo({ rango = '1.1.0', rangoTool = '1.1.0', lock = '1.1.0' } = {}): string {
  const dir = carpeta('repo')
  escribe(join(dir, 'package.json'), JSON.stringify({ dependencies: { [SDK]: rango } }))
  escribe(join(dir, 'tools/agente/package.json'), JSON.stringify({ devDependencies: { [SDK]: rangoTool }, peerDependencies: { [SDK]: rangoTool } }))
  escribe(join(dir, 'package-lock.json'), JSON.stringify({ packages: { [`node_modules/${SDK}`]: { version: lock } } }))
  escribe(join(dir, `node_modules/${SDK}/package.json`), JSON.stringify({ name: SDK, version: lock }))
  escribe(join(dir, `node_modules/${SDK}/dist/index.js`), 'const A2A_PROTOCOL_VERSION = "1.0";\n')
  escribe(join(dir, 'src/agente.ts'), `import {\n  Role,\n  type AgentCard,\n  TaskState as Estado,\n} from '${SDK}'\nexport const r = Role\n`)
  escribe(join(dir, 'src/servidor.ts'), `import type { TaskStore } from '${SDK}/server'\nimport { DefaultRequestHandler } from '${SDK}/server'\n`)
  return dir
}

/** Un paquete `.tgz` real del SDK, con las entradas y el protocolo que se pidan. */
function tarball(ver: Version): Buffer {
  const dir = carpeta('paquete')
  const pkg = join(dir, 'package')
  const exportsMap: Record<string, unknown> = { '.': { types: './dist/index.d.ts', import: './dist/index.js' } }
  if (ver.server !== null) exportsMap['./server'] = { types: './dist/server/index.d.ts', import: './dist/server/index.js' }
  escribe(join(pkg, 'package.json'), JSON.stringify({ name: SDK, version: ver.v, exports: exportsMap }))
  const raiz = ver.raiz ?? RAIZ_BASE
  escribe(join(pkg, 'dist/index.d.ts'), `export { ${raiz.map((n, i) => `x${i} as ${n}`).join(', ')} } from './chunk.js';\nexport declare const extra: number;\n`)
  escribe(join(pkg, 'dist/chunk.js'), `const A2A_PROTOCOL_VERSION = "${ver.protocolo ?? '1.0'}";\n`)
  if (ver.server !== null) escribe(join(pkg, 'dist/server/index.d.ts'), `export { ${(ver.server ?? SERVER_BASE).join(', ')} } from '../chunk.js';\n`)
  const tgz = join(dir, 'p.tgz')
  const r = spawnSync('tar', ['-czf', tgz, '-C', dir, 'package'])
  assert.equal(r.status, 0, String(r.stderr))
  return readFileSync(tgz)
}

const sha512 = (b: Buffer): Buffer => createHash('sha512').update(b).digest()

/** La declaración de procedencia que npm guarda de una versión, con la variante que se pida. */
function procedencia(ver: Version, huella: Buffer): unknown {
  const repoDecl = ver.procedencia === 'otro-repo' ? 'https://github.com/alguien/a2a-js' : REPO
  const ref = ver.procedencia === 'otra-ref' ? 'refs/heads/main' : `refs/tags/v${ver.v}`
  const digest = ver.procedencia === 'huella' ? sha512(Buffer.from('otro')).toString('hex') : huella.toString('hex')
  const declaracion = {
    subject: [{ name: `pkg:npm/%40a2a-js/sdk@${ver.v}`, digest: { sha512: digest } }],
    predicate: { buildDefinition: { externalParameters: { workflow: { repository: repoDecl, ref, path: '.github/workflows/npm-publish.yml' } } } },
  }
  const payload = Buffer.from(JSON.stringify(declaracion)).toString('base64')
  return { attestations: [{ predicateType: SLSA, bundle: { dsseEnvelope: { payload } } }] }
}

interface Mundo { versiones: Version[]; notas?: unknown[] | 'caido'; espec?: string | 'caido'; npmCaido?: boolean }

/** Un fetch sintético: registro de npm y GitHub. Anota cada URL pedida. */
function mundo({ versiones, notas = [], espec = '1.0.1', npmCaido = false }: Mundo) {
  const rutas = new Map<string, unknown>()
  const meta: { versions: Record<string, unknown> } = { versions: {} }
  for (const ver of versiones) {
    const bytes = tarball(ver)
    const huella = sha512(bytes)
    const tarballUrl = `https://registry.npmjs.org/${SDK}/-/sdk-${ver.v}.tgz`
    const attUrl = `https://registry.npmjs.org/-/npm/v1/attestations/${ver.v}`
    const dist: Record<string, unknown> = { integrity: `sha512-${huella.toString('base64')}`, tarball: tarballUrl }
    if (ver.procedencia !== 'sin') { dist.attestations = { url: attUrl }; rutas.set(attUrl, procedencia(ver, huella)) }
    meta.versions[ver.v] = { dist }
    rutas.set(tarballUrl, ver.bytesCambiados ? Buffer.concat([bytes, Buffer.from('x')]) : bytes)
  }
  if (!npmCaido) rutas.set(`https://registry.npmjs.org/${SDK.replace('/', '%2f')}`, meta)
  if (notas !== 'caido') rutas.set('https://api.github.com/repos/a2aproject/a2a-js/releases?per_page=50', notas)
  if (espec !== 'caido') rutas.set('https://api.github.com/repos/a2aproject/A2A/releases?per_page=20', [{ tag_name: `v${espec}`, published_at: '2026-05-28T00:00:00Z' }, { tag_name: 'v0.3.0', published_at: '2025-07-30T00:00:00Z' }])
  const pedidas: string[] = []
  const fetch = async (url: string): Promise<Response> => {
    pedidas.push(url)
    if (!rutas.has(url)) throw new Error(`sin red hacia ${url}`)
    const cuerpo = rutas.get(url)
    return {
      ok: true, status: 200,
      json: async () => cuerpo,
      arrayBuffer: async () => { const b = cuerpo as Buffer; return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) },
    } as unknown as Response
  }
  return { fetch, pedidas }
}

const huellaDelArbol = (dir: string): string => {
  const h = createHash('sha256')
  const recorre = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const ruta = join(d, e.name)
      if (e.isDirectory()) recorre(ruta)
      else h.update(ruta).update(readFileSync(ruta))
    }
  }
  recorre(dir)
  return h.digest('hex')
}

const temporalesDelMotor = (): string[] => readdirSync(tmpdir()).filter((n) => n.startsWith('actualiza-a2a-'))
const nota = (v: string, cuerpo: string) => ({ tag_name: `v${v}`, published_at: `2026-09-${v.endsWith('0') ? '18' : '24'}`, body: cuerpo })

test('al día: sin versiones nuevas sale 0 y lo dice', async () => {
  const { fetch } = mundo({ versiones: [{ v: '1.0.1' }, { v: '1.1.0' }] })
  const r = await actualiza({ raiz: repo(), fetch })
  assert.equal(r.codigo, CODIGO.AL_DIA)
  assert.match(r.lineas.join('\n'), /A2A al día: @a2a-js\/sdk 1\.1\.0 es la última estable · protocolo 1\.0/)
  assert.match(r.lineas.join('\n'), /especificación A2A: v1\.0\.1 .*: al día/)
})

test('versión nueva verificada y API intacta: para en el CDC con la procedencia, las notas y sin alertas', async () => {
  const notas = [nota('1.2.0', '* feat: añade X\n* fix: arregla Y'), nota('1.3.0', '- feat: añade Z')]
  const { fetch } = mundo({ versiones: [{ v: '1.1.0' }, { v: '1.2.0' }, { v: '1.3.0' }, { v: '2.0.0-beta.1' }], notas })
  const raiz = repo()
  const antes = huellaDelArbol(raiz)
  const temporalesAntes = temporalesDelMotor()
  const r = await actualiza({ raiz, fetch })
  const texto = r.lineas.join('\n')
  assert.equal(r.codigo, CODIGO.CDC)
  assert.match(texto, /PROCEDENCIA_OK 1\.3\.0 · https:\/\/github\.com\/a2aproject\/a2a-js@refs\/tags\/v1\.3\.0/)
  assert.match(texto, /arriba: 1\.2\.0, 1\.3\.0 · objetivo 1\.3\.0 · protocolo 1\.0 \(sin cambio\)/, 'una beta no es candidata')
  assert.match(texto, /todo lo que se importa sigue exportado/)
  assert.match(texto, /v1\.2\.0 \(2026-09-18\): 2 cambio\(s\)/)
  assert.match(texto, /ALERTAS: ninguna/)
  assert.match(texto, /Al firmar cambiarían: package\.json, tools\/agente\/package\.json, package-lock\.json/)
  assert.match(texto, /DESDE=1\.1\.0\nHASTA=1\.3\.0\nESTADO=PARADO_EN_CDC$/)
  assert.equal(huellaDelArbol(raiz), antes, 'el motor no escribe en el repo')
  assert.deepEqual(temporalesDelMotor(), temporalesAntes, 'el temporal del paquete se borra')
})

for (const [caso, procedenciaMala, motivo] of [
  ['sin declaración de procedencia', 'sin', /no trae declaración de procedencia SLSA/],
  ['construida en otro repo', 'otro-repo', /se construyó en «https:\/\/github\.com\/alguien\/a2a-js»/],
  ['construida desde una rama y no desde su etiqueta', 'otra-ref', /desde «refs\/heads\/main», no desde la etiqueta v1\.3\.0/],
  ['con otra huella que la del paquete', 'huella', /la huella de la procedencia no es la del paquete/],
] as const) {
  test(`FALLA ${caso}: sale 1 y no descarga nada`, async () => {
    const { fetch, pedidas } = mundo({ versiones: [{ v: '1.1.0' }, { v: '1.3.0', procedencia: procedenciaMala }] })
    const r = await actualiza({ raiz: repo(), fetch })
    assert.equal(r.codigo, CODIGO.FALLA)
    assert.match(r.lineas.join('\n'), motivo)
    assert.match(r.lineas.join('\n'), /no se sigue por otro camino/)
    assert.equal(pedidas.some((u) => u.endsWith('.tgz')), false, 'con la procedencia rota no se baja el paquete')
  })
}

test('FALLA si el paquete descargado no tiene la huella que declara npm', async () => {
  const { fetch } = mundo({ versiones: [{ v: '1.1.0' }, { v: '1.3.0', bytesCambiados: true }] })
  const r = await actualiza({ raiz: repo(), fetch })
  assert.equal(r.codigo, CODIGO.FALLA)
  assert.match(r.lineas.join('\n'), /no tiene la huella que declara npm/)
})

test('un símbolo que el repo usa y la versión nueva quita sale como alerta, con el archivo', async () => {
  const { fetch } = mundo({ versiones: [{ v: '1.1.0' }, { v: '1.3.0', raiz: ['TaskState', 'A2A_PROTOCOL_VERSION', 'AgentCard'] }] })
  const r = await actualiza({ raiz: repo(), fetch })
  assert.equal(r.codigo, CODIGO.CDC)
  assert.match(r.lineas.join('\n'), /símbolo desaparecido: @a2a-js\/sdk ya no exporta «Role» \(lo usan src\/agente\.ts\)/)
})

test('una entrada que desaparece (@a2a-js/sdk/server) sale como alerta por cada símbolo que se usaba', async () => {
  const { fetch } = mundo({ versiones: [{ v: '1.1.0' }, { v: '1.3.0', server: null }] })
  const r = await actualiza({ raiz: repo(), fetch })
  const texto = r.lineas.join('\n')
  assert.match(texto, /la entrada @a2a-js\/sdk\/server ya no existe \(lo usan src\/servidor\.ts\)/)
  assert.equal(texto.match(/la entrada @a2a-js\/sdk\/server ya no existe/g)?.length, 2)
})

test('un cambio de versión del protocolo sale como alerta', async () => {
  const { fetch } = mundo({ versiones: [{ v: '1.1.0' }, { v: '2.0.0', protocolo: '1.1' }], espec: '1.1.0' })
  const r = await actualiza({ raiz: repo(), fetch })
  assert.match(r.lineas.join('\n'), /cambia el protocolo: 1\.0 → 1\.1/)
  assert.match(r.lineas.join('\n'), /especificación A2A: v1\.1\.0 .* el SDK habla 1\.1: al día/)
})

test('una ruptura anunciada en las notas y una especificación por delante salen como alertas', async () => {
  const notas = [nota('1.3.0', '* feat!: quita el transporte viejo\n* docs: BREAKING CHANGE en la tarjeta')]
  const { fetch } = mundo({ versiones: [{ v: '1.1.0' }, { v: '1.3.0' }], notas, espec: '1.1.0' })
  const texto = (await actualiza({ raiz: repo(), fetch })).lineas.join('\n')
  assert.match(texto, /ruptura anunciada en v1\.3\.0: \* feat!: quita el transporte viejo/)
  assert.match(texto, /ruptura anunciada en v1\.3\.0: \* docs: BREAKING CHANGE/)
  assert.match(texto, /la especificación va por delante/)
})

test('GitHub caído no bloquea: se dice que las notas y la especificación no se miraron', async () => {
  const { fetch } = mundo({ versiones: [{ v: '1.1.0' }, { v: '1.3.0' }], notas: 'caido', espec: 'caido' })
  const r = await actualiza({ raiz: repo(), fetch })
  assert.equal(r.codigo, CODIGO.CDC)
  assert.match(r.lineas.join('\n'), /notas del SDK: GitHub no respondió/)
  assert.match(r.lineas.join('\n'), /especificación A2A: GitHub no respondió/)
})

test('sin red hacia npm sale 2: «no pude mirar» no es «al día»', async () => {
  const { fetch } = mundo({ versiones: [], npmCaido: true })
  const r = await actualiza({ raiz: repo(), fetch })
  assert.equal(r.codigo, CODIGO.ENTORNO)
  assert.match(r.lineas.join('\n'), /no pude mirar/i)
})

for (const [caso, opciones, motivo] of [
  ['un rango con ^', { rango: '^1.1.0' }, /fija «\^1\.1\.0»: va exacta/],
  ['versiones distintas entre paquetes', { rangoTool: '1.0.1' }, /versiones distintas entre paquetes: 1\.1\.0, 1\.0\.1/],
  ['un lockfile que instala otra cosa', { lock: '1.0.1' }, /el lockfile instala 1\.0\.1 y los package\.json fijan 1\.1\.0/],
] as const) {
  test(`BLOQUEADO por ${caso}, sin tocar la red`, async () => {
    const { fetch, pedidas } = mundo({ versiones: [{ v: '1.3.0' }] })
    const r = await actualiza({ raiz: repo(opciones), fetch })
    assert.equal(r.codigo, CODIGO.FALLA)
    assert.match(r.lineas.join('\n'), motivo)
    assert.deepEqual(pedidas, [])
  })
}

test('--version anterior a la fijada es un regreso y se bloquea', async () => {
  const { fetch } = mundo({ versiones: [{ v: '1.0.1' }, { v: '1.1.0' }] })
  const r = await actualiza({ raiz: repo(), fetch, version: '1.0.1' })
  assert.equal(r.codigo, CODIGO.FALLA)
  assert.match(r.lineas.join('\n'), /eso es un regreso/)
})

test('exportaciones lee listas con alias y type, y declaraciones sueltas', () => {
  const { nombres, reexportaTodo } = exportaciones('export { a as B, type C, D } from "./x";\nexport declare const E: 1;\nexport interface F {}\nexport type G = 1;\nexport declare function H(): void;')
  assert.deepEqual([...nombres].sort(), ['B', 'C', 'D', 'E', 'F', 'G', 'H'])
  assert.equal(reexportaTodo, false)
  assert.equal(exportaciones('export * from "./todo";').reexportaTodo, true)
})

test('nombresImportados quita type y alias; usosDelRepo lee importaciones de varias líneas', () => {
  assert.deepEqual(nombresImportados('Role, type AgentCard,\n X as Y, '), ['Role', 'AgentCard', 'X'])
  const usos = usosDelRepo(repo())
  assert.deepEqual([...usos.get(SDK)!.keys()].sort(), ['AgentCard', 'Role', 'TaskState'])
  assert.deepEqual([...usos.get(`${SDK}/server`)!.keys()].sort(), ['DefaultRequestHandler', 'TaskStore'])
})

test('revisaPines devuelve la versión solo cuando todo cuadra', () => {
  const pines = [{ archivo: 'package.json', campo: 'dependencies', rango: '1.1.0' }]
  assert.deepEqual(revisaPines(pines, '1.1.0'), { version: '1.1.0', problemas: [] })
  assert.equal(revisaPines([], null).version, null)
})
