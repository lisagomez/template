/**
 * El plano de control: el tenant sale del token y la RLS no deja ver ni escribir lo ajeno (L8, capa SQL); un token
 * para otra audiencia no sirve; la credencial revocada y el break-glass caducado no entran; la bitácora es
 * append-only y su cadena delata una fila alterada por quien tenga al dueño.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comoRol, type Base, type Sesion } from '../dist/base/tipos.js'
import { acceso, emiteCredencial, enruta, registra, revoca, verificaCadena } from '../dist/control/plano.js'
import { creaLlaves, firmaJwt, verificaJwt, type ClaimsT25 } from '../dist/control/tokens.js'
import { AUD, controlSembrado, EMISOR } from './_control.ts'

const { base, llaves, token } = await controlSembrado()
const claims = (t: string) => {
  const v = verificaJwt(t, { llave: (k) => (k === llaves.kid ? llaves.publica : null), emisor: EMISOR, audiencia: AUD })
  assert.ok(v.ok, `token inválido: ${v.ok ? '' : v.motivo}`)
  return v.claims
}

test('fuga por SQL = 0: un tenant solo se ve a sí mismo, aunque pida al otro por su id', async () => {
  const c = claims(token('t-golfo', ['admin_org', 'analista']))
  const vistos = await comoRol(base, 't25_superficie', { ...c }, (s) => s.consulta<{ id: string }>('select id from t25.tenants'))
  assert.deepEqual(vistos.map((v) => v.id), ['t-golfo'])
  const ajeno = await comoRol(base, 't25_superficie', { ...c }, (s) => s.consulta("select * from t25.tenants where id = 't-centro'"))
  assert.equal(ajeno.length, 0)
  const usuariosAjenos = await comoRol(base, 't25_superficie', { ...c }, (s) => s.consulta("select * from t25.usuarios where tenant_id <> 't-golfo'"))
  assert.equal(usuariosAjenos.length, 0)
})

test('la RLS no deja escribir en la bitácora ni en los tableros de otro tenant', async () => {
  const c = claims(token('t-golfo', ['analista']))
  await assert.rejects(comoRol(base, 't25_superficie', { ...c }, (s) => s.consulta("insert into t25.bitacora (tenant_id, actor, accion) values ('t-centro', 'x', 'intento')")), /row-level security/)
  await comoRol(base, 't25_superficie', { ...c }, (s) => s.consulta("insert into t25.tableros (tablero, historial) values ('growth', '{}')"))
  const cCentro = claims(token('t-centro', ['admin_datos', 'analista']))
  const visto = await comoRol(base, 't25_superficie', { ...cCentro }, (s) => s.consulta('select * from t25.tableros'))
  assert.equal(visto.length, 0)
  await assert.rejects(comoRol(base, 't25_superficie', { ...cCentro }, (s) => s.consulta("insert into t25.tableros (tenant_id, tablero, historial) values ('t-golfo', 'growth2', '{}')")), /row-level security/)
})

test('sin permiso no se lee: dirección no ve la bitácora; el auditor sí, solo la suya', async () => {
  const dir = claims(token('t-golfo', ['direccion']))
  await registra(base, dir, 'consulta', { pregunta: 'sintética' })
  assert.equal((await comoRol(base, 't25_superficie', { ...dir }, (s) => s.consulta('select * from t25.bitacora'))).length, 0)
  const aud = claims(token('t-golfo', ['auditor']))
  const filas = await comoRol(base, 't25_superficie', { ...aud }, (s) => s.consulta<{ tenant_id: string }>('select tenant_id from t25.bitacora'))
  assert.ok(filas.length > 0 && filas.every((f) => f.tenant_id === 't-golfo'))
})

test('audiencia ajena, caducado, llave ajena y firma alterada: rechazados', () => {
  const v = (t: string) => verificaJwt(t, { llave: (k) => (k === llaves.kid ? llaves.publica : null), emisor: EMISOR, audiencia: AUD })
  assert.deepEqual(v(token('t-golfo', ['analista'], { aud: 'http://127.0.0.1:9999/otro' })), { ok: false, motivo: 'audiencia' })
  assert.deepEqual(v(token('t-golfo', ['analista'], { exp: 1 })), { ok: false, motivo: 'caducado' })
  const ajena = { ...creaLlaves(llaves.kid) }
  assert.deepEqual(v(firmaJwt(ajena, { iss: EMISOR, sub: 'x', aud: AUD, tenant: 't-golfo', celda: 'pool-1', roles: ['admin_org'], tipo: 'persona', exp: Math.floor(Date.now() / 1000) + 60 })), { ok: false, motivo: 'firma' })
  const t = token('t-golfo', ['direccion'])
  const [h, cuerpo, f] = t.split('.')
  const inflado = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(cuerpo!, 'base64url').toString()), roles: ['admin_org'] })).toString('base64url')
  assert.deepEqual(v(`${h}.${inflado}.${f}`), { ok: false, motivo: 'firma' })
})

test('credencial de agente revocada y break-glass caducado no entran; break-glass vivo entra y queda registrado', async () => {
  const cred = await emiteCredencial(base, { tenant: 't-norte', tipo: 'agente', sujeto: 'agente-conciliador', alcance: ['datos:leer'], caduca: new Date(Date.now() + 3600e3) })
  const deAgente = claims(token('t-norte', ['agente'], { tipo: 'agente', jti: cred.id, sub: 'agente-conciliador' }))
  assert.equal((await acceso(base, deAgente)).ok, true)
  await revoca(base, cred.id, 'rotación')
  assert.deepEqual(await acceso(base, deAgente), { ok: false, motivo: 'credencial_revocada' })
  const bg = await emiteCredencial(base, { tenant: 't-norte', tipo: 'breakglass', sujeto: 'soporte@t25', alcance: ['bitacora:leer'], caduca: new Date(Date.now() - 1000), motivo: 'incidente sintético' })
  assert.deepEqual(await acceso(base, claims(token('t-norte', ['soporte_t25'], { tipo: 'breakglass', jti: bg.id }))), { ok: false, motivo: 'credencial_caducada' })
  const vivo = await emiteCredencial(base, { tenant: 't-norte', tipo: 'breakglass', sujeto: 'soporte@t25', alcance: ['bitacora:leer'], caduca: new Date(Date.now() + 600e3), motivo: 'incidente sintético' })
  assert.equal((await acceso(base, claims(token('t-norte', ['soporte_t25'], { tipo: 'breakglass', jti: vivo.id, sub: 'soporte@t25' })))).ok, true)
  const usos = await base.consulta("select * from t25.bitacora where tenant_id = 't-norte' and accion = 'breakglass:uso'")
  assert.equal(usos.length, 1)
})

test('el enrutador da la celda del plano de control, y un token de otra celda no entra', async () => {
  assert.deepEqual(await enruta(base, 't-occidente'), { celda: 'silo-occidente', region: 'mx-lab', modo: 'silo', anillo: 'lts' })
  const c: ClaimsT25 = { ...claims(token('t-golfo', ['analista'])), celda: 'pool-2' }
  assert.deepEqual(await acceso(base, c), { ok: false, motivo: 'celda_distinta' })
})

test('bitácora append-only, y la cadena delata una fila alterada con el trigger apagado', async () => {
  await assert.rejects(base.consulta("update t25.bitacora set accion = 'otra' where tenant_id = 't-norte'"), /append-only/)
  await assert.rejects(base.consulta("delete from t25.bitacora where tenant_id = 't-norte'"), /append-only/)
  assert.equal((await verificaCadena(base, 't-norte')).ok, true)
  await base.ejecuta("alter table t25.bitacora disable trigger bitacora_solo_agrega; update t25.bitacora set detalle = '{\"alterado\": true}' where n = (select min(n) from t25.bitacora where tenant_id = 't-norte'); alter table t25.bitacora enable trigger bitacora_solo_agrega;")
  const v = await verificaCadena(base, 't-norte')
  assert.equal(v.ok, false)
  assert.ok(v.rota !== null)
})

test('mover un tenant: el destino NUNCA se borra (misma ruta, enlaces, padre enlazado, destino de otro tenant); celda equivocada deshace la copia; el bueno cuadra', async () => {
  const { mkdirSync, mkdtempSync, writeFileSync, existsSync, readFileSync, symlinkSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { mueveTenant } = await import('../dist/operacion/operacion.js')
  const raiz = mkdtempSync(join(tmpdir(), 't25-mover-'))
  const viejo = join(raiz, 'pool-2', 't-golfo'); mkdirSync(viejo, { recursive: true }); writeFileSync(join(viejo, 'dato.txt'), 'del tenant')
  const celda = async () => (await base.consulta<{ celda_id: string }>("select celda_id from t25.tenants where id = 't-golfo'"))[0]!.celda_id
  const desde = await celda(); const hacia = desde === 'pool-2' ? 'pool-1' : 'pool-2'
  const mueve = (dirViejo: string, dirNuevo: string, de = desde) => mueveTenant(base, { tenant: 't-golfo', desde: de, hacia, dirViejo, dirNuevo, quien: 'prueba' })
  const intacto = () => assert.equal(readFileSync(join(viejo, 'dato.txt'), 'utf8'), 'del tenant')
  // 1. Lo que habría hecho repetir el simulacro con el tenant ya movido, y sus variantes de texto.
  await assert.rejects(mueve(viejo, viejo), /ya existe/); intacto()
  await assert.rejects(mueve(viejo, `${viejo}/`), /ya existe/); intacto()
  await assert.rejects(mueve(viejo, join(viejo, 'dentro')), /se pisan/); intacto()
  // 2. Enlaces (revisor, M6): el origen es un enlace al destino real; el destino se alcanza por un PADRE enlazado.
  const enlaceOrigen = join(raiz, 'enlace-al-tenant'); symlinkSync(viejo, enlaceOrigen)
  await assert.rejects(mueve(enlaceOrigen, viejo), /ya existe/); intacto()
  const padre = join(raiz, 'pool-enlazado'); symlinkSync(join(raiz, 'pool-2'), padre)
  await assert.rejects(mueve(viejo, join(padre, 't-golfo')), /ya existe/); intacto()
  await assert.rejects(mueve(viejo, join(padre, 't-golfo', 'sub')), /se pisan/); intacto()
  // 3. Un destino ocupado por OTRO tenant: no se toca.
  const otro = join(raiz, 'pool-1', 't-centro'); mkdirSync(otro, { recursive: true }); writeFileSync(join(otro, 'dato.txt'), 'de t-centro')
  await assert.rejects(mueve(viejo, otro), /ya existe/)
  assert.equal(readFileSync(join(otro, 'dato.txt'), 'utf8'), 'de t-centro'); intacto()
  // 4. Una celda de origen que no es la suya: la copia se deshace y el plano no cambia.
  const nuevo = join(raiz, 'pool-1', 't-golfo')
  await assert.rejects(mueve(viejo, nuevo, 'no-es-la-suya'), /no está en la celda/)
  assert.equal(existsSync(nuevo), false); assert.equal(await celda(), desde); intacto()
  // 5. El bueno: misma huella, y el plano de control lo registra.
  const m = await mueve(viejo, nuevo)
  assert.equal(m.antes, m.despues); assert.equal(await celda(), hacia)
  await base.consulta("update t25.tenants set celda_id = $1 where id = 't-golfo'", [desde])
})

test('mover un tenant: si la bitácora falla después del update, el plano NO queda movido y la copia se deshace (revisor, N22)', async () => {
  const { mkdirSync, mkdtempSync, writeFileSync, existsSync, readFileSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { mueveTenant } = await import('../dist/operacion/operacion.js')
  const raiz = mkdtempSync(join(tmpdir(), 't25-mover-n22-'))
  const viejo = join(raiz, 'pool-2', 't-norte'); mkdirSync(viejo, { recursive: true }); writeFileSync(join(viejo, 'dato.txt'), 'de t-norte')
  const nuevo = join(raiz, 'pool-1', 't-norte')
  const celda = async () => (await base.consulta<{ celda_id: string }>("select celda_id from t25.tenants where id = 't-norte'"))[0]!.celda_id
  const filas = async () => Number((await base.consulta<{ n: string }>("select count(*) n from t25.bitacora where tenant_id = 't-norte' and accion = 'operacion:mover_celda'"))[0]!.n)
  const desde = await celda(); const hacia = desde === 'pool-2' ? 'pool-1' : 'pool-2'; const antes = await filas()
  // La falla del revisor: la base cae justo en la escritura de la bitácora, por el camino que sea (fuera o dentro de una
  // transacción). El `update` ya corrió; lo que se prueba es que no se quede solo.
  const sinBitacora = (s: Sesion): Sesion => ({ consulta: <T>(q: string, p?: readonly unknown[]) => (/insert into t25\.bitacora/.test(q) ? Promise.reject(new Error('falla inyectada en la bitácora')) : s.consulta<T>(q, p)) })
  const rota: Base = { ...base, ...sinBitacora(base), transaccion: <T>(fn: (s: Sesion) => Promise<T>) => base.transaccion((s) => fn(sinBitacora(s))) }
  await assert.rejects(mueveTenant(rota, { tenant: 't-norte', desde, hacia, dirViejo: viejo, dirNuevo: nuevo, quien: 'prueba' }), /falla inyectada/)
  assert.equal(await celda(), desde, 'el plano quedó con el tenant en la celda nueva y sin rastro en la bitácora')
  assert.equal(await filas(), antes)
  assert.equal(existsSync(nuevo), false, 'la copia no se deshizo')
  assert.equal(readFileSync(join(viejo, 'dato.txt'), 'utf8'), 'de t-norte')
  // Con la base sana, el mismo traslado sí pasa: la transacción no rompió el camino bueno.
  await mueveTenant(base, { tenant: 't-norte', desde, hacia, dirViejo: viejo, dirNuevo: nuevo, quien: 'prueba' })
  assert.equal(await celda(), hacia); assert.equal(await filas(), antes + 1)
  await base.consulta("update t25.tenants set celda_id = $1 where id = 't-norte'", [desde])
})
