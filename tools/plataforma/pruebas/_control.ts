/** Un plano de control sembrado con los cinco tenants sintéticos, para las pruebas. */
import { basePglite, migra } from '../dist/base/pglite.js'
import { altaCelda, altaTenant, altaUsuario, siembraCatalogo } from '../dist/control/plano.js'
import { creaLlaves, firmaJwt, type ClaimsT25, type ParLlaves } from '../dist/control/tokens.js'
import { TENANTS } from '../dist/laboratorio/tenants.js'
import type { Base } from '../dist/base/tipos.js'

export const EMISOR = 'http://127.0.0.1:7401'
export const AUD = 'http://127.0.0.1:7410/mcp'

export async function controlSembrado(): Promise<{ base: Base; llaves: ParLlaves; token: (t: string, roles: string[], extra?: Partial<ClaimsT25>) => string }> {
  const base = await basePglite()
  await migra(base)
  await siembraCatalogo(base)
  const anillo = { 'pool-1': 'anillo-1', 'pool-2': 'anillo-2', 'silo-occidente': 'lts', 'red-sureste': 'anillo-2' } as const
  for (const t of TENANTS) {
    await altaCelda(base, { id: t.celda, region: 'mx-lab', modo: t.modo, anillo: anillo[t.celda as keyof typeof anillo] })
    await altaTenant(base, { id: t.id, nombre: t.nombre, modo: t.modo, celda: t.celda, rfc: t.rfc })
    await altaUsuario(base, { id: `admin@${t.id}`, tenant: t.id, nombre: 'Admin sintético', roles: ['admin_org'] })
  }
  const llaves = creaLlaves('idp-lab-1')
  const celdaDe = Object.fromEntries(TENANTS.map((t) => [t.id, t.celda]))
  const token = (t: string, roles: string[], extra: Partial<ClaimsT25> = {}) =>
    firmaJwt(llaves, { iss: EMISOR, sub: `u@${t}`, aud: AUD, tenant: t, celda: celdaDe[t]!, roles, tipo: 'persona', exp: Math.floor(Date.now() / 1000) + 600, ...extra })
  return { base, llaves, token }
}
