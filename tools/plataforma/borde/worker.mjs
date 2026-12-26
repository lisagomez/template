// El Worker del borde (§8.6): el Oráculo leído desde D1 POR BINDING (nunca por la API REST de administración), UNA
// base por tenant, un Durable Object por tenant para coordinar (cuota) y R2 para artefactos con prefijo del tenant.
// El tenant sale del token (JWT ES256 del IdP, audiencia = este borde, verificado con WebCrypto); un `tenant` en el
// cuerpo o la URL se ignora. Este archivo es ADAPTADOR: el núcleo de la plataforma no importa nada de Cloudflare.
// La metadata de los workspaces (`GET /workspaces`, `GET /workspace`) va en la misma D1 del tenant: `workspaces.mjs`.

import { atiendeWorkspaces } from './workspaces.mjs'

const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0))
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } })

async function verifica(token, env) {
  const [h, c, f] = (token ?? '').split('.')
  if (!h || !c || !f) return null
  const cab = JSON.parse(new TextDecoder().decode(b64(h)))
  const jwk = JSON.parse(env.JWKS).keys.find((k) => k.kid === cab.kid)
  if (!jwk || cab.alg !== 'ES256') return null
  const llave = await crypto.subtle.importKey('jwk', { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, llave, b64(f), new TextEncoder().encode(`${h}.${c}`))
  if (!ok) return null
  const claims = JSON.parse(new TextDecoder().decode(b64(c)))
  if (claims.iss !== env.EMISOR || claims.aud !== env.AUD || claims.exp <= Date.now() / 1000) return null
  return claims
}

// La normalización del Oráculo: minúsculas, sin acentos, palabras de 2+ letras, en OR.
const consultaFts = (q) => q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((p) => p.length >= 2).map((p) => `"${p}"`).join(' OR ')

export class Coordinador {
  constructor(estado) { this.estado = estado }
  async fetch() {
    const n = ((await this.estado.storage.get('peticiones')) ?? 0) + 1
    await this.estado.storage.put('peticiones', n)
    return json({ peticiones: n })
  }
}

const borde = {
  async fetch(req, env) {
    const url = new URL(req.url)
    const claims = await verifica((req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''), env)
    if (!claims) return json({ error: 'no autorizado' }, 401)
    const db = env[`DB_${claims.tenant.replace(/-/g, '_').toUpperCase()}`]
    if (!db) return json({ error: 'el tenant no tiene base en este borde' }, 404)
    // En una cuenta real, el Durable Object se fija a la jurisdicción de la AISIA (`us`); en la emulación no hay.
    const ns = env.COORD_JURISDICCION ? env.COORD.jurisdiction(env.COORD_JURISDICCION) : env.COORD
    const coord = await ns.get(ns.idFromName(claims.tenant)).fetch('https://coord/')
    const { peticiones } = await coord.json()
    const deWorkspaces = await atiendeWorkspaces(req, claims, db)
    if (deWorkspaces) return deWorkspaces
    if (url.pathname === '/preguntar' && req.method === 'POST') {
      const { pregunta } = await req.json()
      const q = consultaFts(String(pregunta ?? ''))
      const impactos = q ? (await db.prepare('select tipo, titulo, snippet(indice_busqueda, 4, \'[\', \']\', \'…\', 12) fragmento from indice_busqueda where indice_busqueda match ?1 order by rank limit 5').bind(q).all()).results : []
      const reglas = (await db.prepare('select count(*) n from reglas').first()).n
      return json({ tenant: claims.tenant, impactos, reglas, peticiones })
    }
    if (url.pathname === '/artefacto' && req.method === 'PUT') {
      const clave = `${claims.tenant}/${url.searchParams.get('nombre') ?? 'sin-nombre'}`
      await env.ARTEFACTOS.put(clave, await req.arrayBuffer())
      return json({ clave })
    }
    if (url.pathname === '/artefactos' && req.method === 'GET') {
      const lista = await env.ARTEFACTOS.list({ prefix: `${claims.tenant}/` })
      return json({ claves: lista.objects.map((o) => o.key) })
    }
    return json({ error: 'no existe' }, 404)
  },
}

export default borde
