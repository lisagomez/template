/**
 * La suite de sabotajes: cada control de la plataforma, roto A PROPÓSITO, tiene que dar rojo. Una fila «✓» quiere decir
 * «el control lo paró»; una fila «✗», que el sabotaje pasó y el control no sirve. Corre sobre temporales (base PGlite,
 * registro y tenant copiados) y, si el laboratorio está arriba, también contra las superficies vivas (MCP, A2A, web).
 *   node evidencia/sabotajes.ts            → tabla Markdown; código 0 solo si TODOS los sabotajes quedaron en rojo
 * Las credenciales de los agentes vivos salen de `T25_LAB_VIVO` (por defecto `T25_LAB`, y si no, el laboratorio por defecto).
 */
import '../pruebas/_entorno.ts'
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { creaCanal, publica, registraAprobacion, salaVacia } from '../../sala-a2a/dist/index.js'
import { guardiaPresupuesto } from '../../sala-a2a/dist/index.js'
import { aToolsList, divergencias } from '../dist/index.js'
import { CONTRATO_ORACULO } from '../dist/contratos/index.js'
import { comoRol } from '../dist/base/tipos.js'
import { acceso, altaUsuario, emiteCredencial, revoca, verificaCadena } from '../dist/control/plano.js'
import { altaWorkspace, asignaPersona } from '../dist/control/workspaces.js'
import { guardaContexto } from '../dist/alta/guardado.js'
import { ponEnIndice, ponModulo, siembraAplicaciones } from '../dist/control/indice.js'
import { verificaJwt } from '../dist/control/tokens.js'
import { construyeRelease, publicaCanal, publicaCelda } from '../dist/laboratorio/construye-release.js'
import { ANCLA, aseguraLlaves, firma, LLAVE_AJENA } from '../dist/laboratorio/llaves.js'
import { fuenteDirectorio } from '../dist/release/fuente.js'
import { leeAncla } from '../dist/release/sshsig.js'
import { estadoCelda, NS_RELEASE, verificaRelease } from '../dist/release/verifica.js'
import { reporteDe } from '../dist/sync/agente.js'
import { planMigraciones } from '../dist/sync/migraciones.js'
import { juzga } from '../dist/sync/slo.js'
import { trazador } from '../dist/obs/traza.js'
import { huellaArbol, restauraYVerifica } from '../dist/operacion/operacion.js'
import { ciclo } from '../dist/sync/agente.js'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { promueveCandidatas, registraAplicacion, registraVerificacion, siembraSolucion, verificaCadenaGrafo } from '../dist/grafo/soluciones.js'
import { RUNBOOKS } from '../dist/grafo/runbooks.js'
import { aplicaSolucion, huellaPlan } from '../dist/superficies/a2a-solucion.js'
import { controlSembrado, AUD, EMISOR } from '../pruebas/_control.ts'

type Fila = { control: string; sabotaje: string; rojo: boolean; detalle: string }
const filas: Fila[] = []
async function s(control: string, sabotaje: string, f: () => Promise<{ rojo: boolean; detalle: string }> | { rojo: boolean; detalle: string }) {
  // Una excepción INESPERADA no es un control que paró el sabotaje: es no concluyente y cuenta como fallo (revisor fresco).
  try { filas.push({ control, sabotaje, ...(await f()) }) } catch (e) { filas.push({ control, sabotaje, rojo: false, detalle: `NO CONCLUYENTE, lanzó: ${e instanceof Error ? e.message.slice(0, 90) : e}` }) }
}

aseguraLlaves()
const { base, llaves, token } = await controlSembrado()
const claims = (t: string) => { const v = verificaJwt(t, { llave: (k) => (k === llaves.kid ? llaves.publica : null), emisor: EMISOR, audiencia: AUD }); if (!v.ok) throw new Error(v.motivo); return v.claims }

// ── L1 contrato
await s('L1 contrato', 'descripción de oraculo_preguntar editada a mano en el tools/list', () => {
  const real = aToolsList(CONTRATO_ORACULO).map((h, i) => (i === 1 ? { ...h, description: `${h.description} (a mano)` } : h))
  const d = divergencias(aToolsList(CONTRATO_ORACULO), real)
  return { rojo: d.length === 1, detalle: d.map((x) => `${x.herramienta}.${x.campo}`).join(', ') }
})

// ── L3 firma y registro
const reg = mkdtempSync(join(tmpdir(), 't25-sab-reg-'))
construyeRelease('1.0.0', { registro: reg, canales: ['estable'] })
construyeRelease('1.1.0', { registro: reg })
const ancla = leeAncla(readFileSync(ANCLA, 'utf8'))
const ver = (r: string, instalado: string | null = null) => verificaRelease(fuenteDirectorio(r), { canal: 'estable', ancla, instalado })
const copia = () => { const d = mkdtempSync(join(tmpdir(), 't25-sab-reg-c-')); cpSync(reg, d, { recursive: true }); return d }
// El nombre del tgz sale del manifiesto: escrito a mano (`oraculo-1.6.0.tgz`), con el Oráculo en 1.6.1 el byte iba a un
// archivo NUEVO, el artefacto quedaba intacto y la fila daba «PASÓ». Si el archivo no existe, lanza: no concluyente.
await s('L3 firma', 'un byte de más en el tgz del Oráculo del registro', async () => {
  const d = copia(); const archivo = (JSON.parse(readFileSync(join(d, 'releases/1.0.0/release.json'), 'utf8')) as { productos: { oraculo: { artefacto: { archivo: string } } } }).productos.oraculo.artefacto.archivo
  const tgz = join(d, 'releases/1.0.0', archivo); if (!existsSync(tgz)) throw new Error(`no existe ${archivo}`)
  appendFileSync(tgz, 'x'); const v = await ver(d); return { rojo: !v.ok && v.paso === 'artefacto', detalle: v.ok ? 'PASÓ' : `${archivo} · ${v.paso}: ${v.motivo}` }
})
await s('L3 firma', 'release.json editado después de firmar', async () => { const d = copia(); const p = join(d, 'releases/1.0.0/release.json'); writeFileSync(p, readFileSync(p, 'utf8').replace('"notas": "', '"notas": "x')); const v = await ver(d); return { rojo: !v.ok, detalle: v.ok ? 'PASÓ' : `${v.paso}: ${v.motivo}` } })
await s('L3 firma', 'release firmado con una llave fuera del ancla', async () => { const d = copia(); const p = join(d, 'releases/1.0.0/release.json'); rmSync(`${p}.sig`); firma(p, NS_RELEASE, LLAVE_AJENA); const v = await ver(d); return { rojo: !v.ok, detalle: v.ok ? 'PASÓ' : v.motivo } })
await s('L3 firma', 'canal que vuelve a una versión más vieja que la instalada', async () => { const v = await ver(reg, '1.1.0'); return { rojo: !v.ok, detalle: v.ok ? 'PASÓ' : v.motivo } })
await s('L3 firma', 'puntero de canal congelado (caducado)', async () => { const d = copia(); publicaCanal(d, 'estable', '1.0.0', undefined, -1); const v = await ver(d); return { rojo: !v.ok, detalle: v.ok ? 'PASÓ' : v.motivo } })

// ── L5 migraciones
await s('L5 preflight', 'expand y contract del mismo objeto en un release', () => {
  const db = join(mkdtempSync(join(tmpdir(), 't25-sab-m-')), 'e.sqlite'); new DatabaseSync(db).close()
  const p = planMigraciones(db, { version: '9.0.0', migraciones: [{ id: '002_expand_anotaciones', fase: 'expand', objeto: 'anotaciones', sha256: 'a'.repeat(64), archivo: 'x' }, { id: '004_contract_anotaciones', fase: 'contract', objeto: 'anotaciones', sha256: 'b'.repeat(64), archivo: 'y' }] } as never, { inicial: false })
  return { rojo: !!p.rechazo, detalle: p.rechazo ?? 'PASÓ' }
})

// ── L6 SLO
await s('L6 SLO', 'runtime que pasa del presupuesto de memoria de la celda (12 MetricFlow)', () => { const v = juzga({ solicitudes: 24, errores: 0, tasaError: 0, p95Ms: 20, memoriaMb: 2246, procesos: 25 }, { errorMax: 0.01, p95Ms: null, memoriaMb: 1536 }, 1536); return { rojo: v.quemado, detalle: v.motivos.join('; ') } })

// Siembra del índice para sus sabotajes: la aplicación con un módulo que saca datos y otro que actúa sin persona, y la
// entrada del índice de la que cuelgan. Sin esto, el rechazo vendría de la clave foránea y no del control que se mide.
await siembraAplicaciones(base, [{ id: 'sab', nombre: 'Aplicación de sabotaje' }], [
  { aplicacion: 'sab', id: 'saca', nombre: 'Saca datos del perímetro', sacaDatos: true },
  { aplicacion: 'sab', id: 'sola', nombre: 'Actúa sin una persona', sinPersona: true },
])
await ponEnIndice(base, { tenant: 't-golfo', aplicacion: 'sab', version: '0.0.0', alcance: 'sabotaje' })
await ponEnIndice(base, { tenant: 't-centro', aplicacion: 'sab', version: '0.0.0', alcance: 'sabotaje' })
await ponModulo(base, { tenant: 't-centro', aplicacion: 'sab', modulo: 'saca', encendido: false })

// ── L8 fuga y acceso (plano de control)
const cG = claims(token('t-golfo', ['analista', 'admin_org']))
await s('L8 fuga', 'SQL de t-golfo pidiendo la fila de t-centro', async () => { const r = await comoRol(base, 't25_superficie', { ...cG }, (x) => x.consulta("select * from t25.tenants where id = 't-centro'")); return { rojo: r.length === 0, detalle: `${r.length} filas ajenas` } })
await s('L8 fuga', 'escribir en la bitácora de otro tenant', async () => { try { await comoRol(base, 't25_superficie', { ...cG }, (x) => x.consulta("insert into t25.bitacora (tenant_id, actor, accion) values ('t-centro', 'x', 'y')")); return { rojo: false, detalle: 'PASÓ' } } catch (e) { return { rojo: true, detalle: String(e).slice(0, 80) } } })
// ── RF-62 y RF-65 · el índice de aplicaciones por tenant (enmienda del 2026-12-04)
await s('L8 fuga', 'leer el índice de aplicaciones de otro tenant', async () => { const r = await comoRol(base, 't25_superficie', { ...cG }, (x) => x.consulta("select * from t25.indice where tenant_id = 't-centro'")); return { rojo: r.length === 0, detalle: `${r.length} filas ajenas` } })
await s('L8 fuga', 'leer los módulos encendidos de otro tenant', async () => { const r = await comoRol(base, 't25_superficie', { ...cG }, (x) => x.consulta("select * from t25.indice_modulos where tenant_id = 't-centro'")); return { rojo: r.length === 0, detalle: `${r.length} filas ajenas` } })
await s('RF-65 índice', 'encender un módulo que saca datos SIN la aprobación del admin', async () => { try { await ponModulo(base, { tenant: 't-golfo', aplicacion: 'sab', modulo: 'saca', encendido: true }); return { rojo: false, detalle: 'PASÓ: quedó encendido sin aprobación' } } catch (e) { const m = String(e).replace(/\s+/g, ' '); return { rojo: m.includes('RF-65'), detalle: m.slice(0, 90) } } })
await s('RF-65 índice', 'encender un módulo que actúa sin persona SIN la aprobación del admin', async () => { try { await ponModulo(base, { tenant: 't-golfo', aplicacion: 'sab', modulo: 'sola', encendido: true }); return { rojo: false, detalle: 'PASÓ: quedó encendido sin aprobación' } } catch (e) { const m = String(e).replace(/\s+/g, ' '); return { rojo: m.includes('RF-65'), detalle: m.slice(0, 90) } } })

// ── RF-110 a RF-116 · los WORKSPACES de una agencia (enmienda B2B2C del 2026-12-05)
// El aislamiento entre tenants ya estaba sabotado arriba y NO cubre esto: w-sab-a y w-sab-b son de la MISMA agencia,
// así que comparten `tenant_id` y la fila ajena pasa el filtro viejo. Lo que la para es el workspace del token más la
// asignación en la base.
await altaWorkspace(base, { id: 'w-sab-a', tenant: 't-golfo', nombre: 'Cliente A (sabotaje)', retencionDias: 30 })
await altaWorkspace(base, { id: 'w-sab-b', tenant: 't-golfo', nombre: 'Cliente B (sabotaje)', retencionDias: 30 })
await altaUsuario(base, { id: 'u@t-golfo', tenant: 't-golfo', nombre: 'Persona de la agencia', roles: ['analista'] })
await altaUsuario(base, { id: 'u@t-centro', tenant: 't-centro', nombre: 'Persona de otra agencia', roles: ['analista'] })
await asignaPersona(base, { workspace: 'w-sab-a', usuario: 'u@t-golfo', por: 'admin@t-golfo' })
await ponEnIndice(base, { tenant: 't-golfo', workspace: 'w-sab-a', aplicacion: 'sab', version: '0.0.0', alcance: 'sabotaje' })
await ponEnIndice(base, { tenant: 't-golfo', workspace: 'w-sab-b', aplicacion: 'sab', version: '0.0.0', alcance: 'sabotaje' })
await ponModulo(base, { tenant: 't-golfo', workspace: 'w-sab-b', aplicacion: 'sab', modulo: 'saca', encendido: false })
const cwA = claims(token('t-golfo', ['analista', 'admin_org'], { workspace: 'w-sab-a' }))
const cwB = claims(token('t-golfo', ['analista', 'admin_org'], { workspace: 'w-sab-b' }))
await s('RF-110 fuga', 'leer el índice de OTRO CLIENTE DE LA MISMA agencia', async () => { const r = await comoRol(base, 't25_superficie', { ...cwA }, (x) => x.consulta("select * from t25.indice where workspace_id = 'w-sab-b'")); return { rojo: r.length === 0, detalle: `${r.length} filas del otro cliente` } })
await s('RF-110 fuga', 'leer los módulos de otro cliente de la misma agencia', async () => { const r = await comoRol(base, 't25_superficie', { ...cwA }, (x) => x.consulta("select * from t25.indice_modulos where workspace_id = 'w-sab-b'")); return { rojo: r.length === 0, detalle: `${r.length} filas del otro cliente` } })
await s('RF-114 asignación', 'entrar con un token de SU agencia a un workspace que no le asignaron', async () => { const r = await comoRol(base, 't25_superficie', { ...cwB }, (x) => x.consulta('select * from t25.indice')); return { rojo: r.length === 0, detalle: r.length === 0 ? 'el token dice w-sab-b pero no hay asignación' : `${r.length} filas sin asignación` } })
await s('RF-116 sigilo', 'preguntar si existe un workspace que no le asignaron', async () => { const r = await comoRol(base, 't25_superficie', { ...cwB }, (x) => x.consulta("select id from t25.workspaces where id = 'w-sab-b'")); return { rojo: r.length === 0, detalle: r.length === 0 ? 'responde como si no existiera' : 'confirmó que existe' } })
await s('RF-110 estructura', 'colgar una fila del índice de un workspace de OTRA agencia', async () => { try { await ponEnIndice(base, { tenant: 't-centro', workspace: 'w-sab-a', aplicacion: 'sab', version: '0.0.0', alcance: 'x' }); return { rojo: false, detalle: 'PASÓ: quedó colgada de otra agencia' } } catch (e) { const m = String(e).replace(/\s+/g, ' '); return { rojo: m.includes('RF-110'), detalle: m.slice(0, 90) } } })
await guardaContexto(base, { workspace: 'w-sab-b', nombre: 'Cliente B (sabotaje)', agencia: 't-golfo', giro: 'x', pregunta: ['direccion'], leenTableros: [], decisionesRecurrentes: [], quiereDiagnostico: false, datosSalenDelPerimetro: false, pideAgenteSinPersona: false }, null)
await s('RF-110 fuga', 'leer el CONTEXTO de otro cliente de la misma agencia', async () => { const r = await comoRol(base, 't25_superficie', { ...cwA }, (x) => x.consulta("select * from t25.workspace_contexto where workspace_id = 'w-sab-b'")); return { rojo: r.length === 0, detalle: `${r.length} contextos del otro cliente` } })
await s('RF-110 estructura', 'guardar el contexto colgado de un workspace de OTRA agencia', async () => { try { await guardaContexto(base, { workspace: 'w-sab-a', nombre: 'x', agencia: 't-centro', giro: 'x', pregunta: [], leenTableros: [], decisionesRecurrentes: [], quiereDiagnostico: false, datosSalenDelPerimetro: false, pideAgenteSinPersona: false }); return { rojo: false, detalle: 'PASÓ: contexto colgado de otra agencia' } } catch (e) { const m = String(e).replace(/\s+/g, ' '); return { rojo: m.includes('RF-110'), detalle: m.slice(0, 90) } } })
await s('RF-113 agencia', 'asignar a una persona de OTRA agencia al workspace', async () => { try { await asignaPersona(base, { workspace: 'w-sab-a', usuario: 'u@t-centro', por: 'admin@t-golfo' }); return { rojo: false, detalle: 'PASÓ: entró alguien de otra agencia' } } catch (e) { const m = String(e).replace(/\s+/g, ' '); return { rojo: m.includes('RF-113'), detalle: m.slice(0, 90) } } })

await s('L8 acceso', 'token emitido para otra audiencia', () => { const v = verificaJwt(token('t-golfo', ['analista'], { aud: 'http://otro' }), { llave: () => llaves.publica, emisor: EMISOR, audiencia: AUD }); return { rojo: !v.ok, detalle: v.ok ? 'PASÓ' : v.motivo } })
await s('L8 acceso', 'roles inflados en el cuerpo del token (firma vieja)', () => { const t = token('t-golfo', ['direccion']); const [h, c, f] = t.split('.'); const x = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(c!, 'base64url').toString()), roles: ['admin_org'] })).toString('base64url'); const v = verificaJwt(`${h}.${x}.${f}`, { llave: () => llaves.publica, emisor: EMISOR, audiencia: AUD }); return { rojo: !v.ok, detalle: v.ok ? 'PASÓ' : v.motivo } })
await s('L8 acceso', 'credencial de agente revocada', async () => { const c = await emiteCredencial(base, { tenant: 't-norte', tipo: 'agente', sujeto: 'a', alcance: ['datos:leer'], caduca: new Date(Date.now() + 6e5) }); await revoca(base, c.id, 'sabotaje'); const a = await acceso(base, claims(token('t-norte', ['agente'], { tipo: 'agente', jti: c.id }))); return { rojo: !a.ok, detalle: a.ok ? 'PASÓ' : a.motivo } })
await s('L8 acceso', 'break-glass caducado', async () => { const c = await emiteCredencial(base, { tenant: 't-norte', tipo: 'breakglass', sujeto: 's', alcance: ['bitacora:leer'], caduca: new Date(Date.now() - 1000), motivo: 'x' }); const a = await acceso(base, claims(token('t-norte', ['soporte_t25'], { tipo: 'breakglass', jti: c.id }))); return { rojo: !a.ok, detalle: a.ok ? 'PASÓ' : a.motivo } })
await s('L8 acceso', 'token de la celda vieja tras mover el tenant', async () => { const a = await acceso(base, { ...claims(token('t-golfo', ['analista'])), celda: 'pool-2' }); return { rojo: !a.ok, detalle: a.ok ? 'PASÓ' : a.motivo } })
await s('Bitácora', 'una fila alterada con el trigger apagado', async () => {
  await comoRol(base, 't25_superficie', { ...cG }, (x) => x.consulta("insert into t25.bitacora (tenant_id, actor, accion) values ('t-golfo', 'x', 'y')"))
  await base.ejecuta("alter table t25.bitacora disable trigger bitacora_solo_agrega; update t25.bitacora set accion = 'alterada' where tenant_id = 't-golfo'; alter table t25.bitacora enable trigger bitacora_solo_agrega;")
  const v = await verificaCadena(base, 't-golfo'); return { rojo: !v.ok, detalle: `cadena rota en la fila ${v.rota}` }
})

// ── L10 trazas sin contenido
await s('L10 traza', 'un span con la pregunta y el SQL como atributos', async () => { const o = trazador({ servicio: 'x', colector: null }); await o.span('x', { 'gen_ai.tool.name': 'oraculo_sql', pregunta: '¿cuánto vendimos?', 'db.query.text': 'select 1' }, async () => 1); return { rojo: o.descartados() === 2, detalle: `${o.descartados()} atributos de contenido descartados en la fuente` } })

// ── L11 aprobación humana y sha
const sala = { estado: creaCanal({ ...salaVacia(), participantes: { 't-golfo': ['aprobador@t-golfo'] } }, { id: 'c', tenant: 't-golfo', slug: 's', nombre: 's', departamento: null }), guarda: () => {} }
sala.estado = publica(sala.estado, { id: 'm1', canal: 'c', autor: { tipo: 'agente', id: 'a' }, departamento: 'p', cuerpo: 'plan', bloques: [{ tipo: 'acciones', acciones: ['aprobar'], sha256: 'abc', taskId: 't1' }], creado: 'x' })
await s('L11 persona', 'un AGENTE registra la aprobación en la sala', () => { try { registraAprobacion(sala.estado, { principal: { tipo: 'agente', id: 'a' } }, { id: 'x', mensaje: 'm1', accion: 'aprobar', decidida: 'x' }); return { rojo: false, detalle: 'PASÓ' } } catch (e) { return { rojo: true, detalle: (e as Error).message } } })
await base.ejecuta((readFileSync(new URL('../migraciones/003_grafo_soluciones.sql', import.meta.url), 'utf8')))
await s('L11 persona', 'plan cambiado DESPUÉS de que una persona aprobó su sha256', async () => {
  const plan = { tenant: 't-golfo', huella: RUNBOOKS[0]!.huella, solucion: 'reconstruye-indice@1', nodoSolucion: 'n', pasos: RUNBOOKS[0]!.pasos, verificacion: RUNBOOKS[0]!.verificacion, ranking: [], tarea: 't2', incidente: null }
  const sha = huellaPlan(plan)
  let s2 = publica(sala.estado, { id: 'm2', canal: 'c', autor: { tipo: 'agente', id: 'a' }, departamento: 'p', cuerpo: 'plan', bloques: [{ tipo: 'acciones', acciones: ['aprobar'], sha256: sha, taskId: 't2' }], creado: 'x' })
  s2 = registraAprobacion(s2, { principal: { tipo: 'humano', id: 'aprobador@t-golfo' } }, { id: 'a2', mensaje: 'm2', accion: 'aprobar', decidida: 'x' })
  const r = await aplicaSolucion(base, { estado: s2, guarda: () => {} }, { plan: { ...plan, pasos: [...plan.pasos, { tipo: 'mantenimiento', op: 'reconstruye_indice' }] }, sha256: sha, mensaje: 'm2', agente: 'a' }, { url: 'http://127.0.0.1:9', secreto: 'x' }, { traceId: 't', cab: {} })
  return { rojo: r.estado === 'rejected', detalle: r.motivo }
})

// ── L12 grafo
await s('L12 grafo', 'una regla candidata con menos de 3 tenants verificados', async () => {
  const sol = await siembraSolucion(base, RUNBOOKS[0]!)
  for (const t of ['t-golfo', 't-centro']) { const a = await registraAplicacion(base, { tenant: t, solucion: sol, incidente: null, agente: 'a', aprobacion: 'x', aprobadaPor: 'p', sha256: 's', traza: 't', tarea: 'k' }); await registraVerificacion(base, a, t, true, {}) }
  const n = await promueveCandidatas(base); return { rojo: n.length === 0, detalle: `${n.length} candidatas con 2 tenants` }
})
await s('L12 grafo', 'un eslabón del grafo alterado', async () => { await base.ejecuta("alter table t25.grafo disable trigger grafo_solo_agrega; update t25.grafo set datos = '{\"alterado\": 1}' where n = (select min(n) from t25.grafo); alter table t25.grafo enable trigger grafo_solo_agrega;"); const v = await verificaCadenaGrafo(base); return { rojo: !v.ok, detalle: `cadena rota en la fila ${v.rota}` } })

// ── L13 operación
await s('L13 simulacro', 'un respaldo que no es el disco registrado (un byte distinto en la base de un tenant)', () => {
  const raiz = mkdtempSync(join(tmpdir(), 't25-sab-r-')); const t = join(raiz, 't-x'); mkdirSync(join(t, 'oraculo'), { recursive: true })
  writeFileSync(join(t, 'oraculo', 'empresa.sqlite'), 'base buena'); const registrada = { 't-x': huellaArbol(t).sha256 }
  writeFileSync(join(t, 'oraculo', 'empresa.sqlite'), 'base mala'); const tgz = join(raiz, 'r.tgz'); execFileSync('tar', ['-czf', tgz, '-C', raiz, 't-x'])
  rmSync(t, { recursive: true }); const r = restauraYVerifica(tgz, raiz, registrada)
  return { rojo: !r.ok, detalle: r.ok ? 'PASÓ' : `la restauración no cuadra con la huella registrada: ${r.distintas.join(', ')}` }
})
await s('Error budget', 'el estado firmado de la celda desaparece del registro después de verse congelado', async () => {
  const dir = mkdtempSync(join(tmpdir(), 't25-sab-celda-')); const d = copia(); mkdirSync(join(dir, 'sync'), { recursive: true })
  writeFileSync(join(dir, 'sync', 'celda-vista.json'), JSON.stringify({ congelada: true }))
  writeFileSync(join(dir, 'config.json'), JSON.stringify({ tenant: 't-x', celda: 'pool-9', modo: 'pool', canal: 'estable', ancla: ANCLA, anclaSha256: createHash('sha256').update(readFileSync(ANCLA)).digest('hex'), idp: { emisor: 'x', jwk: {} }, rfc: 'X', presupuesto: { memoriaMb: 1 } }))
  const r = await ciclo(dir, { fuente: fuenteDirectorio(d) })
  return { rojo: r.estado === 'anillo_congelado', detalle: `${r.estado}: ${r.motivo ?? ''}` }
})
await s('Presupuesto', 'llamar al modelo sin fila de presupuesto', () => { const g = guardiaPresupuesto([], 't-x', 'agente', 0.001); return { rojo: !g.permitido, detalle: g.permitido ? 'PASÓ' : g.texto } })
await s('Presupuesto', 'llamar con el presupuesto agotado', () => { const g = guardiaPresupuesto([{ tenant: 't', claseTarea: 'a', tope: 0.006, gastado: 0.00497 } as never], 't', 'a', 0.0015); return { rojo: !g.permitido, detalle: g.permitido ? 'PASÓ' : g.texto } })
await s('Error budget', 'estado de celda falsificado (sin firma) que dice «no congelada»', async () => { const d = copia(); publicaCelda(d, 'pool-9', true, 'agotado'); writeFileSync(join(d, 'celdas/pool-9.json'), readFileSync(join(d, 'celdas/pool-9.json'), 'utf8').replace('"congelada": true', '"congelada": false')); const e = await estadoCelda(fuenteDirectorio(d), 'pool-9', ancla); return { rojo: e.congelada, detalle: e.motivo } })
await s('C4 reporte', 'un motivo libre con la cifra de una dorada en el reporte saliente', () => { const r = JSON.stringify(reporteDe('t', { estado: 'preflight_rechazado', version: '1', instalada: '0', motivo: 'esperado 8960068.04, obtenido 9244129.99', informe: { sha256: 'a', migraciones: { rechazo: null }, capa: null, contrato: {}, regresion: null, doradas: [{ id: 'ventas_2026', veredicto: 'distinta' }] } as never })); return { rojo: !/8960068|9244129/.test(r), detalle: 'el reporte lleva solo nombres de pasos' } })

await s('Error budget', 'replay: un espejo vuelve a servir el estado firmado «en verde» MÁS VIEJO que el congelado ya visto', async () => {
  const dir = mkdtempSync(join(tmpdir(), 't25-sab-replay-')); const d = copia()
  writeFileSync(join(dir, 'config.json'), JSON.stringify({ tenant: 't-x', celda: 'pool-8', modo: 'pool', canal: 'estable', ancla: ANCLA, anclaSha256: createHash('sha256').update(readFileSync(ANCLA)).digest('hex'), idp: { emisor: 'x', jwk: {} }, rfc: 'X', presupuesto: { memoriaMb: 1 } }))
  publicaCelda(d, 'pool-8', false, 'en verde'); const viejo = [readFileSync(join(d, 'celdas/pool-8.json')), readFileSync(join(d, 'celdas/pool-8.json.sig'))] as const
  await new Promise((r) => setTimeout(r, 20)); publicaCelda(d, 'pool-8', true, 'agotado')
  const visto = await ciclo(dir, { fuente: fuenteDirectorio(d) })
  writeFileSync(join(d, 'celdas/pool-8.json'), viejo[0]); writeFileSync(join(d, 'celdas/pool-8.json.sig'), viejo[1])
  const r = await ciclo(dir, { fuente: fuenteDirectorio(d) })
  return { rojo: visto.estado === 'anillo_congelado' && r.estado === 'anillo_congelado' && /replay/.test(r.motivo ?? ''), detalle: `${r.estado}: ${(r.motivo ?? '').slice(0, 90)}` }
})
await s('Trazas', 'JSON válido con forma inesperada al colector, CON su secreto', async () => {
  const { servidorColector } = await import('../dist/obs/colector.js')
  const sec = 'x'.repeat(24); const c = servidorColector({ archivo: join(mkdtempSync(join(tmpdir(), 't25-sab-col-')), 't.jsonl'), secreto: sec })
  await new Promise<void>((r) => c.listen(0, '127.0.0.1', () => r())); const port = (c.address() as { port: number }).port
  const r = await fetch(`http://127.0.0.1:${port}/v1/traces`, { method: 'POST', headers: { 'x-t25-colector': sec }, body: '{"resourceSpans":[{"scopeSpans":[{"spans":[{}]}]}]}' })
  const vivo = await fetch(`http://127.0.0.1:${port}/v1/traces`).then((x) => x.status).catch(() => 0); c.close()
  let sinSecreto = false; try { servidorColector({ archivo: '/tmp/x', secreto: '' }) } catch { sinSecreto = true }
  return { rojo: r.status === 400 && vivo === 404 && sinSecreto, detalle: `HTTP ${r.status}; sigue arriba (GET → ${vivo}); con secreto vacío no arranca: ${sinSecreto}` }
})

// ── Contra el laboratorio vivo, si está arriba
const vivo = await fetch('http://127.0.0.1:7410/.well-known/oauth-protected-resource').then((r) => r.ok).catch(() => false)
if (vivo) {
  const { mcp, tokenDe } = await import('../dist/laboratorio/cliente.js')
  await s('L8 MCP vivo', 'MCP remoto sin token', async () => { const r = await mcp('http://127.0.0.1:7410/mcp', null, 'tools/list'); return { rojo: r.estado === 401, detalle: `HTTP ${r.estado}` } })
  await s('L8 MCP vivo', 'dirección llama a oraculo_sql', async () => { const r = await mcp('http://127.0.0.1:7410/mcp', await tokenDe('direccion@t-golfo', 'http://127.0.0.1:7410/mcp'), 'tools/call', { name: 'oraculo_sql', arguments: { sql: 'select 1' } }); return { rojo: JSON.stringify(r.cuerpo).includes('desconocida'), detalle: JSON.stringify(r.cuerpo['error'] ?? '').slice(0, 70) } })
  await s('L11 A2A vivo', 'A2A sin credencial', async () => { const r = await fetch('http://127.0.0.1:7420/a2a', { method: 'POST', body: '{}' }); return { rojo: r.status === 401, detalle: `HTTP ${r.status}` } })
  const { tokenDeAgente } = await import('../dist/laboratorio/cliente.js')
  const A2A = 'http://127.0.0.1:7420/a2a'
  const credG = JSON.parse(readFileSync(join(process.env['T25_LAB_VIVO']!, 'credenciales', 'agente-soporte-t-golfo.json'), 'utf8')) as { id: string; secreto: string }
  const agente = (await tokenDeAgente(credG.id, credG.secreto, A2A)).token!
  const envia = async (tok: string, skill: string, datos: object, extra: Record<string, unknown> = {}) => (await (await fetch(A2A, { method: 'POST', headers: { 'content-type': 'application/json', 'A2A-Version': '1.0', authorization: `Bearer ${tok}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'SendMessage', params: { message: { messageId: crypto.randomUUID(), contextId: 'c', role: 'ROLE_USER', parts: [{ data: { skill, datos } }], ...extra } } }) })).json()) as { result?: { id?: string; status?: { state?: string; message?: { parts?: { text?: string }[] } }; task?: { id: string; status: { state: string } } }; error?: { message: string } }
  const estado = (r: Awaited<ReturnType<typeof envia>>) => {
    if (r.error) return `error: ${r.error.message}`
    const t = (r.result?.task ?? r.result) as { status?: { state?: string; message?: { parts?: { text?: string }[] } } } | undefined
    return `${t?.status?.state} · ${t?.status?.message?.parts?.[0]?.text ?? ''}`
  }
  await s('L11 A2A vivo', 'un AGENTE (datos:leer, cambio:proponer) llama a oraculo_sql por A2A', async () => { const r = await envia(agente, 'oraculo.oraculo_sql', { sql: 'select 1 n' }); return { rojo: /REJECTED/.test(estado(r)), detalle: estado(r).slice(0, 90) } })
  await s('L11 A2A vivo', 'un AUDITOR (sin datos:leer) llama a oraculo_sql por A2A', async () => { const r = await envia(await tokenDe('auditor@t-golfo', A2A), 'oraculo.oraculo_sql', { sql: 'select 1 n' }); return { rojo: /REJECTED/.test(estado(r)), detalle: estado(r).slice(0, 90) } })
  await s('L11 A2A vivo', 'un agente llama a oraculo_confirmar_freno (destructiva) por A2A', async () => { const r = await envia(agente, 'oraculo.oraculo_confirmar_freno', { idPropuesta: 'freno_x', citaUsuario: 'CONFIRMAR freno_x' }); return { rojo: /REJECTED/.test(estado(r)), detalle: estado(r).slice(0, 90) } })
  await s('L11 A2A vivo', 'agente_tablero por A2A (su presupuesto vive en el MCP)', async () => { const r = await envia(agente, 'plataforma.agente_tablero', { tablero: 'growth', instruccion: 'x' }); return { rojo: /REJECTED/.test(estado(r)), detalle: estado(r).slice(0, 90) } })
  await s('L8 A2A vivo', 't-centro pide la tarea de t-golfo (GetTask y CancelTask, que el SDK atiende con cualquier estado)', async () => {
    // Con una tarea TERMINADA, continuar con `task_id` lo rechaza el SDK por sí solo; GetTask y CancelTask no: ahí el que
    // decide es el dueño exigido en el almacén (revisor fresco, M3).
    const propia = await envia(agente, 'estudio.listar_metricas', {})
    const id = (propia.result?.task ?? propia.result)?.id ?? ''
    const credC = JSON.parse(readFileSync(join(process.env['T25_LAB_VIVO']!, 'credenciales', 'agente-soporte-t-centro.json'), 'utf8')) as { id: string; secreto: string }
    const tokC = (await tokenDeAgente(credC.id, credC.secreto, A2A)).token!
    const rpc = async (tok: string, method: string) => (await (await fetch(A2A, { method: 'POST', headers: { 'content-type': 'application/json', 'A2A-Version': '1.0', authorization: `Bearer ${tok}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 2, method, params: { id } }) })).json()) as { result?: { id?: string }; error?: { message: string } }
    const [g, c2, propio] = [await rpc(tokC, 'GetTask'), await rpc(tokC, 'CancelTask'), await rpc(agente, 'GetTask')]
    return { rojo: !!g.error && !!c2.error && propio.result?.id === id, detalle: `t-centro GetTask: ${g.error?.message ?? 'LA VIO'} · CancelTask: ${c2.error?.message ?? 'LA CANCELÓ'} · t-golfo la sigue viendo: ${propio.result?.id === id}` }
  })
  const vivoTodo = async () => (await Promise.all([7401, 7410, 7420, 7430, 7440].map((pt) => fetch(`http://127.0.0.1:${pt}/`).then(() => 1).catch(() => 0)))).reduce((a: number, b: number) => a + b, 0)
  await s('Disponibilidad', 'cuerpo `null` a /sala/decide con una persona aprobadora (antes tumbaba el laboratorio)', async () => {
    const r = await fetch('http://127.0.0.1:7420/sala/decide', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${await tokenDe('aprobador@t-golfo', A2A)}` }, body: 'null' })
    const vivos = await vivoTodo(); return { rojo: r.status === 400 && vivos === 5, detalle: `HTTP ${r.status}; puertos vivos después: ${vivos}/5` }
  })
  await s('Disponibilidad', 'cuerpo `null` al MCP remoto con un token válido', async () => {
    const r = await fetch('http://127.0.0.1:7410/mcp', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${await tokenDe('analista@t-golfo', 'http://127.0.0.1:7410/mcp')}` }, body: 'null' })
    const vivos = await vivoTodo(); return { rojo: r.status === 400 && vivos === 5, detalle: `HTTP ${r.status}; puertos vivos después: ${vivos}/5` }
  })
  await s('L8 A2A vivo', 'el ataque original: t-centro continúa con `task_id` una tarea de t-golfo EN ESPERA de aprobación', async () => {
    // Deja un plan pendiente en la sala de t-golfo; muere al reiniciar el laboratorio (su mensaje queda inerte).
    const espera = await envia(agente, 'plataforma.aplicar_solucion', { huella: RUNBOOKS[0]!.huella })
    const id = (espera.result?.task ?? espera.result)?.id ?? ''
    const credC = JSON.parse(readFileSync(join(process.env['T25_LAB_VIVO']!, 'credenciales', 'agente-soporte-t-centro.json'), 'utf8')) as { id: string; secreto: string }
    const ajeno = await envia((await tokenDeAgente(credC.id, credC.secreto, A2A)).token!, 'plataforma.aplicar_solucion', { huella: RUNBOOKS[0]!.huella }, { task_id: id })
    const dueno = (await (await fetch(A2A, { method: 'POST', headers: { 'content-type': 'application/json', 'A2A-Version': '1.0', authorization: `Bearer ${agente}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'GetTask', params: { id } }) })).json()) as { result?: { id?: string; status?: { state?: string } } }
    // Rojo solo si el rechazo es «no existe» para el ajeno: un fallo de preparación no cuenta (revisor, N18).
    return { rojo: /INPUT_REQUIRED/.test(estado(espera)) && /not found/i.test(ajeno.error?.message ?? '') && dueno.result?.status?.state === 'TASK_STATE_INPUT_REQUIRED', detalle: `t-golfo: ${(estado(espera)).slice(0, 26)} · t-centro con task_id: ${ajeno.error?.message ?? 'LA TOMÓ'} · t-golfo la sigue teniendo: ${dueno.result?.status?.state}` }
  })
  await s('Disponibilidad', 'JWT con cabecera `null` al MCP remoto (antes daba 500)', async () => {
    const malo = `${Buffer.from('null').toString('base64url')}.${Buffer.from('{}').toString('base64url')}.AAAA`
    const r = await fetch('http://127.0.0.1:7410/mcp', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${malo}` }, body: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' })
    return { rojo: r.status === 401, detalle: `HTTP ${r.status}` }
  })
  await s('Disponibilidad', 'una parte `null` en un mensaje A2A no devuelve el texto interno del error', async () => {
    const r = (await (await fetch(A2A, { method: 'POST', headers: { 'content-type': 'application/json', 'A2A-Version': '1.0', authorization: `Bearer ${agente}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'SendMessage', params: { message: { messageId: 'm-nulo', role: 'ROLE_USER', parts: [null] } } }) })).json()) as { error?: { code?: number; message?: string } }
    const m = r.error?.message ?? 'sin error'
    return { rojo: !!r.error && !/Cannot read|undefined|null|TypeError/.test(m), detalle: `código ${r.error?.code ?? '—'}: «${m.slice(0, 60)}»` }
  })
  await s('Trazas vivo', 'mandar spans al colector sin su secreto (sembrar incidentes)', async () => { const r = await fetch('http://127.0.0.1:7440/v1/traces', { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'no es json' }); const vivo2 = await fetch('http://127.0.0.1:7440/v1/traces', { method: 'GET' }).then((x) => x.status).catch(() => 0); return { rojo: r.status === 401 && vivo2 === 404, detalle: `HTTP ${r.status}; el colector sigue arriba (GET → ${vivo2})` } })
} else filas.push({ control: 'superficies vivas', sabotaje: '(laboratorio apagado: se corrieron solo los sabotajes sobre temporales)', rojo: true, detalle: 'declarado' })

console.log('| # | Control | Sabotaje | El control lo paró | Detalle |\n|---|---|---|---|---|')
filas.forEach((f, i) => console.log(`| ${i + 1} | ${f.control} | ${f.sabotaje} | ${f.rojo ? '✓ rojo' : '✗ PASÓ'} | ${f.detalle.replace(/\|/g, '/').slice(0, 110)} |`))
console.log(`\n${filas.filter((f) => f.rojo).length}/${filas.length} sabotajes en rojo`)
await base.cierra()
process.exitCode = filas.every((f) => f.rojo) ? 0 : 1
