/**
 * F2 contra el laboratorio vivo: el MCP remoto como resource server OAuth 2.1, el filtro por rol, la fuga entre
 * tenants (SQL del Oráculo y búsqueda), el argumento `tenant` ignorado, la credencial de agente con alcance y revocada,
 * y las cuotas. Cada fila dice lo esperado y lo obtenido; el código de salida es 0 solo si todas cuadran.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { mcp, textoDe, herramientas, tokenDe, tokenDeAgente } from './cliente.js'
import { RECURSO_A2A, RECURSO_MCP } from './servidor.js'
import { dirDe, DIR_LAB } from './tenants.js'
import { enRanura, leeActual, rutas } from '../sync/ranuras.js'

const filas: { prueba: string; esperado: string; obtenido: string; ok: boolean }[] = []
const anota = (prueba: string, esperado: string, obtenido: string, ok: boolean) => filas.push({ prueba, esperado, obtenido, ok })
const sql = (t: string, q: string, extra: Record<string, unknown> = {}) => mcp(RECURSO_MCP, t, 'tools/call', { name: 'oraculo_sql', arguments: { sql: q, ...extra } })
const cuenta = (texto: string) => Number(/"n":\s*(\d+)/.exec(texto)?.[1] ?? -1)

const sin = await mcp(RECURSO_MCP, null, 'tools/list')
anota('sin token', '401 + WWW-Authenticate resource_metadata', `${sin.estado} · ${sin.autenticar?.slice(0, 92)}…`, sin.estado === 401 && /resource_metadata="http:\/\/127\.0\.0\.1:7410\/\.well-known\/oauth-protected-resource"/.test(sin.autenticar ?? ''))
const meta = (await (await fetch('http://127.0.0.1:7410/.well-known/oauth-protected-resource')).json()) as { resource: string; authorization_servers: string[] }
anota('metadatos del recurso (RFC 9728)', `resource = ${RECURSO_MCP}`, `${meta.resource} · AS ${meta.authorization_servers.join(',')}`, meta.resource === RECURSO_MCP)
const ajeno = await mcp(RECURSO_MCP, await tokenDe('analista@t-golfo', RECURSO_A2A), 'tools/list')
anota('token con audiencia ajena (emitido para el A2A)', '401 audiencia', `${ajeno.estado} · ${String((ajeno.cuerpo['error'] as { message?: string })?.message)}`, ajeno.estado === 401 && /audiencia/.test(JSON.stringify(ajeno.cuerpo)))

const roles = ['direccion', 'analista', 'admin_datos', 'auditor', 'admin_org'] as const
const tokens = Object.fromEntries(await Promise.all(roles.map(async (r) => [r, await tokenDe(`${r}@t-golfo`, RECURSO_MCP)] as const)))
for (const r of roles) {
  const l = herramientas(await mcp(RECURSO_MCP, tokens[r]!, 'tools/list'))
  anota(`tools/list como ${r}`, 'solo lo de su permiso', `${l.length}: ${l.slice(0, 4).join(', ')}${l.length > 4 ? '…' : ''}`, r === 'auditor' ? l.length === 0 : l.length > 0)
}
const negado = await sql(tokens['direccion']!, 'select 1 n')
anota('dirección llama a oraculo_sql (sin datos:sql)', 'herramienta desconocida', textoDe(negado).slice(0, 60), /desconocida/.test(textoDe(negado)))

const propia = cuenta(textoDe(await sql(tokens['analista']!, "select count(*) n from indice_busqueda where indice_busqueda match '\"GOLFO-7Q3\"'")))
anota('t-golfo busca SU clave interna', '> 0', String(propia), propia > 0)
const ajenas = await Promise.all(['CENTRO-4K8', 'NORTE-9M1', 'OCCIDENTE-2P6', 'SURESTE-5T0'].map(async (k) => cuenta(textoDe(await sql(tokens['analista']!, `select count(*) n from indice_busqueda where indice_busqueda match '"${k}"'`)))))
anota('t-golfo busca las claves de los otros 4 tenants', '0 filas ajenas', ajenas.join(' · '), ajenas.every((n) => n === 0))
const rfcPropio = cuenta(textoDe(await sql(tokens['analista']!, "select count(*) n from indice_busqueda where indice_busqueda match '\"AGO200101AB1\"'", { tenant: 't-centro' })))
const rfcAjeno = cuenta(textoDe(await sql(tokens['analista']!, "select count(*) n from indice_busqueda where indice_busqueda match '\"MCE200101CD2\"'", { tenant: 't-centro' })))
anota('argumento tenant: "t-centro" en la llamada', 'se ignora: responde la base de t-golfo', `RFC de t-golfo: ${rfcPropio} filas · RFC de t-centro: ${rfcAjeno} filas`, rfcPropio > 0 && rfcAjeno === 0)
// La base que se intenta abrir es la de t-centro en ESTE laboratorio: una ruta que no existe dejaría pasar la fila sin
// haber atacado nada (antes, una ruta fija del laboratorio por defecto en la versión 1.5.0, fuera del que corre).
const centro = dirDe('t-centro')
const versionCentro = leeActual(centro)?.version
const baseAjena = versionCentro ? enRanura(rutas(centro).ranura(versionCentro)).oraculoDb : ''
anota('la base de t-centro existe en este laboratorio', 'existe', baseAjena ? `${versionCentro}: ${existsSync(baseAjena) ? 'existe' : 'NO existe'}` : 't-centro sin versión aplicada', !!baseAjena && existsSync(baseAjena))
const otraBase = textoDe(await sql(tokens['analista']!, `attach database '${baseAjena}' as otra`))
anota('SQL que intenta abrir la base de otro tenant (ATTACH)', 'rechazado: solo SELECT/WITH', otraBase.slice(0, 70), /solo|SELECT|lectura|no se permite|permitid/i.test(otraBase))

const cred = JSON.parse(readFileSync(join(DIR_LAB, 'credenciales', 'agente-conciliador.json'), 'utf8')) as { id: string; secreto: string }
const ag = await tokenDeAgente(cred.id, cred.secreto, RECURSO_MCP)
const listaAg = ag.token ? herramientas(await mcp(RECURSO_MCP, ag.token, 'tools/list')) : []
anota('credencial de agente (t-norte, alcance datos:leer)', 'solo herramientas de lectura', `${listaAg.length}: ${listaAg.slice(0, 3).join(', ')}…`, listaAg.length > 0 && !listaAg.includes('oraculo_sql') && !listaAg.includes('editar_dashboard'))
const malo = await tokenDeAgente(cred.id, 'secreto-equivocado', RECURSO_MCP)
anota('credencial con secreto equivocado', '401 invalid_client', String(malo.estado), malo.estado === 401)

let primero429 = -1
for (let i = 1; i <= 130 && primero429 < 0; i++) if ((await mcp(RECURSO_MCP, tokens['admin_org']!, 'tools/list')).estado === 429) primero429 = i
anota('cuota por credencial (120/min)', '429 al pasar el tope', primero429 > 0 ? `429 en la petición ${primero429}` : 'nunca', primero429 > 100)

console.log('| Prueba | Esperado | Obtenido | |\n|---|---|---|---|')
for (const f of filas) console.log(`| ${f.prueba} | ${f.esperado} | ${f.obtenido.replace(/\|/g, '/')} | ${f.ok ? '✓' : '✗'} |`)
console.log(`\n${filas.filter((f) => f.ok).length}/${filas.length} cuadran`)
process.exitCode = filas.every((f) => f.ok) ? 0 : 1
