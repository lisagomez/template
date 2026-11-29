/**
 * L3 · firma contra el ancla. Un registro temporal con releases reales del constructor, y cada forma de romperlo:
 * artefacto cambiado, manifiesto cambiado, firma de una llave fuera del ancla, versión vieja, puntero caducado o que
 * apunta a otro manifiesto, ruta de versión imposible, ancla cambiada. La verificación de Node dice lo mismo que la de
 * OpenSSH (`ssh-keygen -Y verify`).
 */
import './_entorno.ts'
import assert from 'node:assert/strict'
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { construyeRelease, publicaCanal } from '../dist/laboratorio/construye-release.js'
import { defRelease } from '../dist/laboratorio/releases.js'
import { ANCLA, aseguraLlaves, firma, LLAVE_AJENA, verificaConOpenssh } from '../dist/laboratorio/llaves.js'
import { fuenteDirectorio } from '../dist/release/fuente.js'
import { leeAncla } from '../dist/release/sshsig.js'
import { NS_RELEASE, verificaRelease } from '../dist/release/verifica.js'
import { ciclo } from '../dist/sync/agente.js'

aseguraLlaves()
const reg = mkdtempSync(join(tmpdir(), 't25-registro-'))
construyeRelease('1.0.0', { registro: reg, canales: ['estable'] })
construyeRelease('1.1.0', { registro: reg })
const ancla = leeAncla(readFileSync(ANCLA, 'utf8'))
const verifica = (r: string, instalado: string | null = null, version?: string) => verificaRelease(fuenteDirectorio(r), { canal: 'estable', ancla, instalado, ...(version ? { version } : {}) })
const copia = () => { const d = mkdtempSync(join(tmpdir(), 't25-registro-sab-')); cpSync(reg, d, { recursive: true }); return d }
/** El archivo del Oráculo que declara el manifiesto 1.0.0 de un registro: el que el verificador va a comprobar. */
const artefactoOraculo = (r: string) => (JSON.parse(readFileSync(join(r, 'releases', '1.0.0', 'release.json'), 'utf8')) as { productos: { oraculo: { artefacto: { archivo: string } } } }).productos.oraculo.artefacto.archivo

test('el release del canal verifica, y Node y OpenSSH coinciden', async () => {
  const v = await verifica(reg)
  assert.equal(v.ok, true)
  assert.equal(verificaConOpenssh(join(reg, 'releases', '1.0.0', 'release.json'), NS_RELEASE), true)
})

test('un artefacto cambiado en el registro no pasa aunque el manifiesto esté bien firmado', async () => {
  const d = copia()
  // El nombre sale del manifiesto, no de la versión escrita aquí: con el Oráculo en 1.6.1, `oraculo-1.6.0.tgz` era un
  // archivo NUEVO y el artefacto de verdad quedaba intacto (la prueba pasaba sin probar nada).
  const tgz = join(d, 'releases', '1.0.0', artefactoOraculo(d))
  assert.ok(existsSync(tgz), `no existe ${tgz}`)
  appendFileSync(tgz, Buffer.from([0]))
  const v = await verifica(d)
  assert.deepEqual([v.ok, !v.ok && v.paso], [false, 'artefacto'])
})

test('un manifiesto cambiado después de firmar no pasa (Node y OpenSSH)', async () => {
  const d = copia()
  const ruta = join(d, 'releases', '1.0.0', 'release.json')
  writeFileSync(ruta, readFileSync(ruta, 'utf8').replace('"notas": "', '"notas": "editado: '))
  const v = await verifica(d)
  assert.deepEqual([v.ok, !v.ok && v.paso], [false, 'firma'])
  assert.equal(verificaConOpenssh(ruta, NS_RELEASE), false)
})

test('firmado con una llave fuera del ancla: rechazado', async () => {
  const d = copia()
  const ruta = join(d, 'releases', '1.0.0', 'release.json')
  rmSync(`${ruta}.sig`)
  firma(ruta, NS_RELEASE, LLAVE_AJENA)
  const v = await verifica(d)
  assert.equal(v.ok, false)
  assert.match(!v.ok ? v.motivo : '', /no está en el ancla|no corresponde/)
})

test('nunca hacia atrás: con 1.1.0 instalado, un canal que vuelve a 1.0.0 no se sigue', async () => {
  const v = await verifica(reg, '1.1.0')
  assert.deepEqual([v.ok, !v.ok && v.paso], [false, 'version'])
})

test('ruta de versión imposible: desde un instalado más viejo que el mínimo no se llega', async () => {
  const v = await verifica(reg, '0.9.0', '1.1.0')
  assert.equal(v.ok, false)
  assert.match(!v.ok ? v.motivo : '', /mínimo 1\.0\.0/)
})

test('un puntero de canal caducado (canal congelado) no se sigue', async () => {
  const d = copia()
  publicaCanal(d, 'estable', '1.0.0', undefined, -1)
  const v = await verifica(d)
  assert.deepEqual([v.ok, !v.ok && v.paso], [false, 'puntero'])
})

test('un puntero que apunta a otro manifiesto que el que fija su huella: rechazado', async () => {
  const d = copia()
  for (const a of ['release.json', 'release.json.sig']) copyFileSync(join(d, 'releases', '1.1.0', a), join(d, 'releases', '1.0.0', a))
  const v = await verifica(d)
  assert.equal(v.ok, false)
})

test('un release publicado es inmutable: rehacer la misma versión se rechaza', () => {
  assert.throws(() => construyeRelease('1.0.0', { registro: reg }), /ya está publicado/)
  const p = JSON.parse(readFileSync(join(reg, 'releases', '1.0.0', 'procedencia.intoto.json'), 'utf8')) as { predicate: { buildDefinition: { externalParameters: { arbolLimpio: boolean } } } }
  assert.equal(typeof p.predicate.buildDefinition.externalParameters.arbolLimpio, 'boolean')
})

test('si el ancla cambió desde el alta, el sync no confía en nada', async () => {
  const dir = mkdtempSync(join(tmpdir(), 't25-tenant-ancla-'))
  const otra = join(dir, 'ancla-editada')
  writeFileSync(otra, `${readFileSync(ANCLA, 'utf8')}intruso@x ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIFakeFakeFakeFakeFakeFakeFakeFakeFakeFakeFake\n`)
  writeFileSync(join(dir, 'config.json'), JSON.stringify({ tenant: 't-x', celda: 'c', modo: 'pool', canal: 'estable', ancla: otra, anclaSha256: '0'.repeat(64), idp: { emisor: 'x', jwk: {} }, rfc: 'X', presupuesto: { memoriaMb: 1 } }))
  const r = await ciclo(dir, { fuente: fuenteDirectorio(reg) })
  assert.equal(r.estado, 'ancla_cambiada')
})

test('ningún release declara menos cambio de contrato del que trae frente a un release del que se puede llegar (el 1.9.0)', () => {
  const d = copia()
  const sirve = (JSON.parse(readFileSync(join(d, 'releases', '1.0.0', 'release.json'), 'utf8')) as { productos: { oraculo: { version: string } } }).productos.oraculo.version
  const [mayor, menor, parche] = sirve.split('.').map(Number) as [number, number, number]
  // El contrato del 1.4.0 (quita oraculo_reglas: cambio mayor) sin su marca de defecto sembrado.
  const variante = (version: string, declarada: string) => ({ ...defRelease('1.4.0'), version, defecto: undefined, contratoRoto: { quita: 'oraculo_reglas', versionDeclarada: declarada } })
  const comoParche = `${mayor}.${menor}.${parche + 1}`
  // Con canal y SIN canal: construir sin `--canal` y promover después no lo esquiva (revisor fresco, 2026-11-25).
  for (const canales of [['estable'], []] as const) {
    assert.throws(() => construyeRelease('9.0.0', { registro: d, canales, def: variante('9.0.0', comoParche) }), /oraculo: cambio mayor frente al release 1\.0\.0 \(se quita oraculo_reglas\).*sube la versión/)
    assert.equal(existsSync(join(d, 'releases', '9.0.0')), false, 'dejó un release a medias en el registro')
  }
  // Con el mayor declarado, sí se publica.
  assert.equal(construyeRelease('9.1.0', { registro: d, canales: ['estable'], def: variante('9.1.0', `${mayor + 1}.0.0`) }).productos.oraculo.version, `${mayor + 1}.0.0`)
})

test('el defecto sembrado pasa al construir, pero ni él ni lo que venga detrás esquivan la regla', () => {
  const d = copia()
  // El 1.4.0 sembrado entra al canal: ese lo tiene que parar el preflight del tenant, no el constructor.
  assert.equal(construyeRelease('1.4.0', { registro: d, canales: ['estable'] }).productos.oraculo.version, '1.7.0')
  // Lo que viene detrás se compara también con el 1.0.0, que un tenant puede tener instalado: el mismo contrato roto
  // declarado como parche de 1.7.0 no pasa por estar el sembrado en el canal (revisor fresco, 2026-11-25).
  const detras = { ...defRelease('1.4.0'), version: '9.2.0', defecto: undefined, contratoRoto: { quita: 'oraculo_reglas', versionDeclarada: '1.7.1' } }
  assert.throws(() => construyeRelease('9.2.0', { registro: d, def: detras }), /oraculo: cambio mayor frente al release 1\.0\.0/)
  // Y promover a mano un release que no cubre su salto: `publicaCanal` también lo revisa.
  const otro = copia()
  construyeRelease('1.4.0', { registro: otro })
  assert.throws(() => publicaCanal(otro, 'estable', '1.4.0'), /oraculo: cambio mayor frente al release 1\.0\.0/)
})

test('un sembrado de contrato no sirve de base: no bloquea lo que viene detrás con un Oráculo más bajo', () => {
  // En el registro real, el 1.4.0 declara Oráculo 1.7.0 y los de 1.5.0 a 1.9.0 llevan 1.6.x: tomado como base, ya no se
  // podía publicar ni promover ninguno (revisor fresco, 2026-11-25). Aquí, el sembrado declara un Oráculo más alto que el
  // del repo, y el release siguiente tiene que publicarse.
  const d = copia()
  construyeRelease('1.4.0', { registro: d, def: { ...defRelease('1.4.0'), contratoRoto: { quita: 'oraculo_reglas', versionDeclarada: '9.9.9' } } })
  assert.equal(construyeRelease('1.5.0', { registro: d, canales: ['estable'] }).version, '1.5.0')
})

test('las notas que lee el admin no nombran otra versión de un producto que la que lleva el release', () => {
  const d = copia()
  const lleva = (JSON.parse(readFileSync(join(d, 'releases', '1.0.0', 'release.json'), 'utf8')) as { productos: Record<string, { version: string }> }).productos
  // Lo que pasó al construir el 1.0.0 en un laboratorio nuevo: las notas decían «Oráculo 1.6.0» y el release llevaba el 2.0.0.
  const miente = { ...defRelease('1.1.0'), version: '9.3.0', notas: 'Oráculo 0.0.1 y Estudio 0.1.0: unas notas que se quedaron viejas.' }
  assert.throws(() => construyeRelease('9.3.0', { registro: d, def: miente }), /las notas de 9\.3\.0 dicen «Oráculo 0\.0\.1» y el release lleva oraculo@/)
  assert.equal(existsSync(join(d, 'releases', '9.3.0')), false, 'dejó un release a medias en el registro')
  // Con las versiones que de verdad lleva (en mayúscula o no), se publica.
  const dice = `Oráculo ${lleva['oraculo']!.version}, Estudio ${lleva['estudio']!.version} y plataforma ${lleva['plataforma']!.version}.`
  assert.equal(construyeRelease('9.4.0', { registro: d, def: { ...defRelease('1.1.0'), version: '9.4.0', notas: dice } }).notas, dice)
})

test('si no puede leer el contrato de un release del que se puede llegar, no publica (falla cerrado)', () => {
  const d = copia()
  rmSync(join(d, 'releases', '1.0.0', artefactoOraculo(d)))
  assert.throws(() => publicaCanal(d, 'estable', '1.1.0'), /no se puede leer el contrato de oraculo en el release 1\.0\.0/)
})
