/**
 * Alta de un tenant sintético: su config (canal, ancla FIJADA por sha256, llave del IdP con la que se verifican sus
 * aprobaciones, presupuesto de la celda), su overlay semántico (una métrica propia, solo bajo `models/overlay/`), sus
 * tableros y sus consultas doradas fijadas con el conteo directo. Después de esto el tenant solo cambia por el sync.
 */
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
// El Estudio por ruta relativa a su `dist`, como `src/contratos/estudio.ts`: solo carga DENTRO del monorepo.
import { aseguraEntorno } from '../../../estudio-dashboards/dist/metricflow/index.js'
import { firmaJwt } from '../control/tokens.js'
import { conteoDirecto, fijaDoradas } from '../semantica/doradas.js'
import type { ConfigTenant } from '../sync/ranuras.js'
import { rutas } from '../sync/ranuras.js'
import type { Informe } from '../sync/preflight.js'
import { ANCLA } from './llaves.js'
import { APLICACIONES_LAB, INDICE_LAB } from './indice-lab.js'
import type { IndiceInstantanea } from '../control/indice.js'
import { EMISOR_IDP, jwkPublica, llavesIdp } from './idp-llaves.js'
import { dirDe, DIR_GN, DIR_LAB, DIR_TOOLS, TENANTS, type DefTenant } from './tenants.js'

const INSIGNIA: Readonly<Record<string, string>> = { 't-golfo': 'Veracruz Centro', 't-centro': 'Polanco', 't-norte': 'San Pedro', 't-occidente': 'Guadalajara Providencia', 't-sureste': 'Mérida' }
const CANAL: Readonly<Record<string, ConfigTenant['canal']>> = { 'pool-1': 'estable', 'pool-2': 'estable', 'silo-occidente': 'lts', 'red-sureste': 'estable' }

export const dirTenant = (id: string, lab = DIR_LAB) => dirDe(id, lab)

function overlay(d: DefTenant): string {
  return `version: 2\n\n# Overlay del tenant ${d.id}: solo agrega. La base del paquete semántico no se edita aquí; una propuesta a la base\n# sube como diff al laboratorio.\nmetrics:\n  - name: ventas_tienda_insignia\n    label: "Ventas de la tienda insignia"\n    description: "Ventas netas de ${INSIGNIA[d.id]}, la tienda que el tenant sigue aparte."\n    type: simple\n    type_params:\n      measure: venta_neta\n    filter: |\n      {{ Dimension('tienda__tienda_nombre') }} = '${INSIGNIA[d.id]}'\n    meta: {dueno: "Dirección del tenant (overlay)", unidad: "MXN"}\n`
}

/**
 * El Python del lock, CREÁNDOLO si falta. Lo llama solo el alta, que corre en la máquina de quien provisiona el
 * tenant: el preflight NO lo crea (en F1 el tenant monta el venv read-only y ahí no se puede), solo lo exige.
 */
export function aseguraPythonDelLock(): string {
  aseguraEntorno()
  return pythonDelLock()
}

/** La RUTA del Python del lock, sin crear nada: para el compose de F1, que solo necesita montarla. */
export function pythonDelLock(): string {
  const lock = join(DIR_TOOLS, 'estudio-dashboards', 'semantica', 'requirements.lock')
  const huella = createHash('sha256').update(readFileSync(lock)).digest('hex').slice(0, 12)
  return process.env['ESTUDIO_MF_VENV'] ? join(process.env['ESTUDIO_MF_VENV'], 'bin', 'python') : join(process.env['HOME'] ?? '', '.cache', 'estudio-dashboards-semantica', `venv-${huella}`, 'bin', 'python')
}

export function altaTenantLab(d: DefTenant, lab = DIR_LAB, presupuestoMb = 1536): ConfigTenant {
  const dir = dirTenant(d.id, lab)
  const r = rutas(dir)
  if (!existsSync(r.datos)) throw new Error(`${d.id}: faltan sus datos (deriva los tenants primero)`)
  mkdirSync(join(r.overlay, 'models', 'overlay'), { recursive: true })
  writeFileSync(join(r.overlay, 'models', 'overlay', `${d.id.replace('-', '_')}_metricas.yml`), overlay(d))
  mkdirSync(r.tableros, { recursive: true })
  for (const t of ['growth', 'ejecutivo']) cpSync(join(DIR_GN, 'tableros', `${t}.json`), join(r.tableros, `${t}.json`))
  const manifiesto = JSON.parse(readFileSync(join(lab, 'tenants.json'), 'utf8')) as { tenants: { tenant: { id: string }; archivos: Record<string, string> }[] }
  const archivos = manifiesto.tenants.find((t) => t.tenant.id === d.id)?.archivos ?? { datos: createHash('sha256').update(readFileSync(join(r.datos, 'pedidos.csv'))).digest('hex') }
  const huellaDatos = createHash('sha256').update(JSON.stringify(archivos)).digest('hex')
  writeFileSync(r.doradas, `${JSON.stringify(fijaDoradas(d.id, r.datos, huellaDatos, conteoDirecto(aseguraPythonDelLock(), join(DIR_TOOLS, 'plataforma', 'laboratorio', 'directo-doradas.py'), r.datos)), null, 1)}\n`)
  // La instantánea del índice que el preflight leerá en el tenant (RF-66). Sale de INDICE_LAB, la misma constante que
  // siembra el plano de control: una sola fuente, para que las dos copias no se separen en silencio.
  const instantanea: IndiceInstantanea = { tenant: d.id, tomada: new Date().toISOString(), aplicaciones: (INDICE_LAB[d.id] ?? []).map((a) => ({ aplicacion: a.aplicacion, alcance: a.alcance, encendidos: [...a.encendidos], usaSemantica: APLICACIONES_LAB.find((x) => x.id === a.aplicacion)?.usaSemantica ?? false })) }
  writeFileSync(r.indice, `${JSON.stringify(instantanea, null, 1)}\n`)
  const cfg: ConfigTenant = {
    tenant: d.id, celda: d.celda, modo: d.modo, canal: CANAL[d.celda] ?? 'estable', rfc: d.rfc,
    ancla: ANCLA, anclaSha256: createHash('sha256').update(readFileSync(ANCLA)).digest('hex'),
    idp: { emisor: EMISOR_IDP, jwk: jwkPublica() }, presupuesto: { memoriaMb: presupuestoMb },
  }
  writeFileSync(r.config, `${JSON.stringify(cfg, null, 1)}\n`)
  instalaAgente(dir)
  return cfg
}

export const altaTodos = (lab = DIR_LAB) => TENANTS.map((d) => altaTenantLab(d, lab))

/**
 * Instala el agente de sync en el tenant: `dist` de la plataforma + `zod` pineado, autocontenido. Es lo único de la
 * plataforma que el tenant tiene fuera de una ranura, y no se actualiza solo (actualizarlo es una operación aparte).
 */
export function instalaAgente(dir: string): string {
  const destino = join(dir, 'agente')
  const src = join(DIR_TOOLS, 'plataforma')
  cpSync(join(src, 'dist'), join(destino, 'dist'), { recursive: true })
  cpSync(join(src, 'package.json'), join(destino, 'package.json'))
  cpSync(join(DIR_TOOLS, '..', 'node_modules', 'zod'), join(destino, 'node_modules', 'zod'), { recursive: true })
  return destino
}

/** La aprobación del admin del tenant: un JWT para ESTE release y ESTE informe (lo que en el cliente firma su IdP). */
export function aprueba(dir: string, version: string, quien = 'admin', roles: string[] = ['admin_org']): string {
  const cfg = JSON.parse(readFileSync(rutas(dir).config, 'utf8')) as ConfigTenant
  const informe = JSON.parse(readFileSync(rutas(dir).informe(version), 'utf8')) as Informe
  const jwt = firmaJwt(llavesIdp(), { iss: EMISOR_IDP, sub: `${quien}@${cfg.tenant}`, aud: `t25-sync:${cfg.tenant}`, tenant: cfg.tenant, celda: cfg.celda, roles, tipo: 'persona', exp: Math.floor(Date.now() / 1000) + 3600, ...({ release: version, informe: informe.sha256 } as object) } as never)
  mkdirSync(join(dir, 'sync', 'aprobaciones'), { recursive: true })
  writeFileSync(rutas(dir).aprobacion(version), `${jwt}\n`)
  return jwt
}
