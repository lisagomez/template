// El custodio de los tokens en Cloudflare (P-02, TAR-29; decidido por el laboratorio el 2026-12-28: Cloudflare, el
// custodio envía y el token del usuario de sistema vence a los 60 días). Este archivo es ADAPTADOR: el núcleo
// (`dist/custodio/`) no importa nada de Cloudflare. Un Durable Object por compartimento (un cliente, con su sobre
// cifrado), uno para el índice de números y datasets, y uno para el registro de aperturas.
//
// Secretos, con `wrangler secret put` y NUNCA en wrangler.toml:
//   CUSTODIO_LLAVES            {"activa":"v1","llaves":{"v1":"<32 bytes en base64>"}}
//   CUSTODIO_LLAVE_SEUDONIMOS  32 bytes en base64, aparte (condición 2 de la AISIA del modo agencia)
//   CUSTODIO_CREDENCIAL_APP    la de la app (32+ caracteres); CUSTODIO_CREDENCIAL_ADMIN, la de administración
//   CUSTODIO_CREDENCIAL_APP_SIGUIENTE  opcional, mientras se rota la de la app: las dos valen hasta quitar la vieja
//   META_APP_ID, META_APP_SECRET  para canjear el código del alta
//   META_TOKEN_SISTEMA + META_TOKEN_SISTEMA_VENCE (ISO)  solo si se usa; sin fecha, el custodio no arranca
// La puerta de prueba (`siembra_prueba`) se abre SOLO desplegando con `--var CUSTODIO_PUERTA_PRUEBA:1`: nunca va en
// wrangler.toml, y cualquier despliegue sin esa opción la cierra. Abierta, no entra ningún cliente real.
// El Anexo A de la AISIA del borde (firmado el 2026-12-29) autoriza el número de prueba; un token real pide sus 5
// condiciones.

import { creaCustodio } from '../dist/custodio/custodio.js'
import { leeLlavesMaestras } from '../dist/custodio/cifrado.js'
import { manejadorCustodio } from '../dist/custodio/http.js'
import { clienteGraphHttp } from '../dist/meta/graph.js'
import { graphBspHttp } from '../dist/meta/bsp-http.js'

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } })

/** Un Durable Object es un cajón con su propio almacenamiento: el Worker decide qué guarda cada uno. */
export class Custodia {
  constructor(estado) { this.estado = estado }
  async fetch(req) {
    const op = new URL(req.url).pathname.slice(1)
    const a = await req.json().catch(() => ({}))
    const s = this.estado.storage
    const valor = Object.hasOwn(OPERACIONES_CAJON, op) ? await OPERACIONES_CAJON[op](s, a) : undefined
    return valor === undefined ? json({ error: 'no existe' }, 404) : json({ valor })
  }
}

const OPERACIONES_CAJON = {
  // El compartimento de un cliente: su sobre y nada más.
  lee: async (s) => (await s.get('c')) ?? null,
  guarda: async (s, a) => { await s.put('c', a.c); return true },
  borra: async (s) => { await s.deleteAll(); return true },
  // El índice: qué compartimentos hay y qué número o dataset usa cada uno.
  alta: async (s, a) => { const ids = new Set((await s.get('ids')) ?? []); ids.add(a.id); await s.put('ids', [...ids]); return true },
  baja: async (s, a) => { await s.put('ids', ((await s.get('ids')) ?? []).filter((x) => x !== a.id)); return true },
  ids: async (s) => (await s.get('ids')) ?? [],
  dueno: async (s, a) => (await s.get(`r:${a.recurso}`)) ?? null,
  asocia: async (s, a) => { await s.put(`r:${a.recurso}`, a.id); return true },
  desasocia: async (s, a) => { for (const [k, v] of await s.list({ prefix: 'r:' })) if (v === a.id) await s.delete(k); return true },
  // El registro de aperturas: se agrega, no se reescribe.
  anota: async (s, a) => { const n = ((await s.get('n')) ?? 0) + 1; await s.put('n', n); await s.put(`a:${String(n).padStart(12, '0')}`, a.apertura); return true },
  lista: async (s, a) => [...(await s.list({ prefix: 'a:' })).values()].filter((x) => !a.compartimento || x.compartimento === a.compartimento),
}

function cajones(env) {
  const ns = env.CUSTODIA_JURISDICCION ? env.CUSTODIA.jurisdiction(env.CUSTODIA_JURISDICCION) : env.CUSTODIA
  const llama = async (nombre, op, args = {}) => {
    const r = await ns.get(ns.idFromName(nombre)).fetch(`https://custodia/${op}`, { method: 'POST', body: JSON.stringify(args) })
    return (await r.json()).valor
  }
  const compartimentos = {
    lee: async (id) => (await llama(`c:${id}`, 'lee')) ?? undefined,
    guarda: async (id, c) => { await llama(`c:${id}`, 'guarda', { c }); await llama('indice', 'alta', { id }) },
    borra: async (id) => { await llama(`c:${id}`, 'borra'); await llama('indice', 'baja', { id }) },
    ids: () => llama('indice', 'ids'),
    dueno: async (recurso) => (await llama('indice', 'dueno', { recurso })) ?? undefined,
    asocia: async (recurso, id) => { await llama('indice', 'asocia', { recurso, id }) },
    desasocia: async (id) => { await llama('indice', 'desasocia', { id }) },
  }
  const aperturas = {
    anota: async (apertura) => { await llama('registro', 'anota', { apertura }) },
    lista: (compartimento) => llama('registro', 'lista', { compartimento }),
  }
  return { compartimentos, aperturas }
}

/** Arma el custodio con los secretos del Worker. Lanza con el motivo, nunca con un valor. */
function armaCustodio(env) {
  for (const k of ['CUSTODIO_LLAVES', 'CUSTODIO_LLAVE_SEUDONIMOS', 'CUSTODIO_CREDENCIAL_APP', 'META_APP_ID', 'META_APP_SECRET', 'GRAPH_URL']) {
    if (!env[k]) throw new Error(`custodio sin configurar: falta ${k}`)
  }
  let tokenSistemaVenceEn
  if (env.META_TOKEN_SISTEMA) {
    tokenSistemaVenceEn = Date.parse(env.META_TOKEN_SISTEMA_VENCE ?? '')
    if (Number.isNaN(tokenSistemaVenceEn)) throw new Error('el token del usuario de sistema va con su fecha de vencimiento (META_TOKEN_SISTEMA_VENCE)')
  }
  const red = (url, init) => fetch(url, init)
  const meta = {
    graph: (token) => clienteGraphHttp({ base: env.GRAPH_URL, fetch: red, token }),
    bsp: graphBspHttp({ base: env.GRAPH_URL, appId: env.META_APP_ID, appSecret: env.META_APP_SECRET, ...(env.META_TOKEN_SISTEMA ? { tokenSistema: env.META_TOKEN_SISTEMA } : {}), fetch: red }),
  }
  const puertaDePrueba = env.CUSTODIO_PUERTA_PRUEBA === '1'
  const custodio = creaCustodio({ llaves: leeLlavesMaestras(env.CUSTODIO_LLAVES), llaveSeudonimos: env.CUSTODIO_LLAVE_SEUDONIMOS, meta, reloj: Date.now, puertaDePrueba, ...cajones(env), ...(tokenSistemaVenceEn !== undefined ? { tokenSistemaVenceEn } : {}) })
  const credenciales = { app: env.CUSTODIO_CREDENCIAL_APP, ...(env.CUSTODIO_CREDENCIAL_APP_SIGUIENTE ? { 'app-siguiente': env.CUSTODIO_CREDENCIAL_APP_SIGUIENTE } : {}) }
  return manejadorCustodio({ custodio, credenciales, ...(env.CUSTODIO_CREDENCIAL_ADMIN ? { admin: env.CUSTODIO_CREDENCIAL_ADMIN } : {}) })
}

export default {
  async fetch(req, env) {
    if (req.method !== 'POST') return json({ error: 'no existe' }, 404)
    let atiende
    try { atiende = armaCustodio(env) } catch (e) { return json({ error: e instanceof Error ? e.message : 'custodio sin configurar' }, 503) }
    const cuerpo = await req.json().catch(() => null)
    const r = await atiende({ ruta: new URL(req.url).pathname, autorizacion: req.headers.get('authorization'), cuerpo })
    return json(r.cuerpo, r.status)
  },
}
