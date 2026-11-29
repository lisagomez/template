/**
 * Dos simulacros de §9 con el servidor DETENIDO:
 *   · SALIDA DE CLOUDFLARE: el mismo tenant, con el MISMO release.json, responde lo mismo desde el borde emulado (D1)
 *     y desde el runtime de Node (SQLite): el núcleo no depende de la plataforma, así que irse es posible.
 *   · BAJA DE UN TENANT efímero: alta → instalación por su sync → exportación completa en formatos abiertos →
 *     borrado de punta a punta → constancia (qué se borró con su huella, qué se conserva y por qué).
 */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { basePglite, migra } from '../base/pglite.js'
import { binding, cargaD1, levantaBorde } from '../borde/index.js'
import { acceso, altaTenant, registraComoDueno } from '../control/plano.js'
import { aJwk, firmaJwt } from '../control/tokens.js'
import { fuenteDirectorio } from '../release/fuente.js'
import { ciclo } from '../sync/agente.js'
import { enRanura, leeActual, rutas } from '../sync/ranuras.js'
import { altaTenantLab, aprueba } from './alta.js'
import { DIR_REGISTRO } from './construye-release.js'
import { EMISOR_IDP, llavesIdp } from './idp-llaves.js'
import { derivaUno, dirDe, DIR_EVIDENCIA, DIR_LAB, type DefTenant } from './tenants.js'

const out: string[] = []
const di = (s = '') => { out.push(s); console.log(s) }
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex')
const consultaFts = (q: string) => q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((p) => p.length >= 2).map((p) => `"${p}"`).join(' OR ')

di('## Simulacro · salida de Cloudflare (mismo release.json, dos plataformas)\n')
const l = llavesIdp(); const AUD = 'http://127.0.0.1:7450/borde'
const borde = await levantaBorde({ tenants: ['t-golfo', 't-centro'], jwks: { keys: [aJwk(l)] }, emisor: EMISOR_IDP, aud: AUD, persistencia: mkdtempSync(join(tmpdir(), 't25-salida-')) })
const preguntas = ['política de descuentos', 'conciliacion cancelaciones', 'deducible 69-B', 'devolución aprobación Dirección', 'pago en efectivo']
try {
  for (const t of ['t-golfo', 't-centro']) {
    const dir = dirDe(t); const r = enRanura(rutas(dir).ranura(leeActual(dir)!.version))
    await cargaD1(await borde.d1(binding(t)), r.oraculoDb)
    const db = new DatabaseSync(r.oraculoDb, { readOnly: true })
    const tok = firmaJwt(l, { iss: EMISOR_IDP, sub: `x@${t}`, aud: AUD, tenant: t, celda: 'pool-1', roles: ['analista'], tipo: 'persona', exp: Math.floor(Date.now() / 1000) + 600 })
    let iguales = 0
    for (const q of preguntas) {
      const enBorde = ((await (await borde.fetch('http://borde/preguntar', { method: 'POST', headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' }, body: JSON.stringify({ pregunta: q }) })).json()) as { impactos: { titulo: string }[] }).impactos.map((x) => x.titulo)
      const enNode = (db.prepare('select titulo from indice_busqueda where indice_busqueda match ? order by rank limit 5').all(consultaFts(q)) as { titulo: string }[]).map((x) => x.titulo)
      if (JSON.stringify(enBorde) === JSON.stringify(enNode)) iguales++
    }
    db.close()
    di(`- ${t} @ release ${leeActual(dir)!.version} (release.json ${sha(readFileSync(r.release)).slice(0, 12)}): ${iguales}/${preguntas.length} preguntas con los mismos resultados y el mismo orden en D1 (borde emulado) y en SQLite (Node, fuera de Cloudflare)`)
  }
} finally { await borde.cierra() }

di('\n## Simulacro · baja de un tenant (efímero, sintético)\n')
const EF: DefTenant = { id: 't-efimero', nombre: 'Tenant efímero del simulacro de baja (sintético)', region: 'Occidente', modo: 'pool', celda: 'pool-2', rfc: 'EFI200101LM6', clave: 'EFIMERO-8Z4' }
derivaUno(EF)
altaTenantLab(EF)
const dir = dirDe(EF.id)
const base = await basePglite({ dataDir: join(DIR_LAB, 'control', 'pg') })
await migra(base)
await altaTenant(base, { id: EF.id, nombre: EF.nombre, modo: EF.modo, celda: EF.celda, rfc: EF.rfc })
const fuente = fuenteDirectorio(DIR_REGISTRO)
await ciclo(dir, { fuente })
aprueba(dir, JSON.parse(readFileSync(join(DIR_REGISTRO, 'canales', 'estable.json'), 'utf8')).version)
const inst = await ciclo(dir, { fuente, vigilancia: { rondas: 2, concurrencia: 2 } })
di(`- alta e instalación por su sync: ${inst.estado} ${inst.version}`)
const ranura = enRanura(rutas(dir).ranura(leeActual(dir)!.version))
const exp = mkdtempSync(join(tmpdir(), 't25-export-'))
cpSync(ranura.oraculoDb, join(exp, 'oraculo.sqlite'))
cpSync(rutas(dir).datos, join(exp, 'datos-csv'), { recursive: true })
cpSync(rutas(dir).tableros, join(exp, 'tableros-json'), { recursive: true })
cpSync(rutas(dir).doradas, join(exp, 'doradas.json'))
cpSync(join(dir, 'sync'), join(exp, 'historial-sync'), { recursive: true })
writeFileSync(join(exp, 'LEEME.txt'), 'Exportación completa del tenant en formatos abiertos: SQLite (oraculo.sqlite), CSV (datos), JSON (tableros, doradas, historial del sync).\n')
mkdirSync(join(DIR_LAB, 'exportaciones'), { recursive: true })
const paquete = join(DIR_LAB, 'exportaciones', `${EF.id}.tgz`)
execFileSync('tar', ['-czf', paquete, '-C', exp, '.'])
di(`- exportación: ${paquete.replace(DIR_LAB, '<lab>')} · ${(statSync(paquete).size / 1e6).toFixed(1)} MB · sha256 ${sha(readFileSync(paquete)).slice(0, 16)} · ${readdirSync(exp).join(', ')}`)
const borrados = [dir, join(DIR_LAB, 'reportes', EF.id)].filter(existsSync).map((p) => ({ ruta: p.replace(DIR_LAB, '<lab>'), archivos: readdirSync(p, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).length }))
for (const p of [dir, join(DIR_LAB, 'reportes', EF.id)]) rmSync(p, { recursive: true, force: true })
await base.consulta("update t25.tenants set baja = now() where id = $1", [EF.id])
await base.consulta("update t25.credenciales set revocada = now(), motivo = coalesce(motivo, '') || ' · baja del tenant' where tenant_id = $1 and revocada is null", [EF.id])
const [bit] = await base.consulta<{ n: string }>('select count(*) n from t25.bitacora where tenant_id = $1', [EF.id])
await registraComoDueno(base, EF.id, 'operacion@t25-lab', 'operacion:baja', { exportacion: sha(readFileSync(paquete)), borrados })
const tok = firmaJwt(l, { iss: EMISOR_IDP, sub: `admin_org@${EF.id}`, aud: 'x', tenant: EF.id, celda: EF.celda, roles: ['admin_org'], tipo: 'persona', exp: Math.floor(Date.now() / 1000) + 60 })
const acc = await acceso(base, JSON.parse(Buffer.from(tok.split('.')[1]!, 'base64url').toString()))
const constancia = { tenant: EF.id, en: new Date().toISOString(), exportacion: { paquete: `${EF.id}.tgz`, sha256: sha(readFileSync(paquete)) }, borrado: borrados, conservado: [{ que: 'bitácora del plano de control', filas: Number(bit?.n ?? 0) + 1, porque: 'append-only con cadena SHA-256: es la evidencia de lo que se hizo, incluida esta baja; su retención la fija la AISIA del producto' }, { que: 'la fila del tenant con fecha de baja', porque: 'para negar el acceso de tokens vivos (tenant_de_baja)' }], d1TimeTravel: 'no aplica en el laboratorio (sin D1 real); con D1, el borrado de la base no es inmediato durante los 30 días de Time Travel: va a la AISIA', accesoTrasBaja: acc }
writeFileSync(join(DIR_LAB, 'exportaciones', `${EF.id}-constancia.json`), JSON.stringify(constancia, null, 1))
di(`- borrado de punta a punta: ${borrados.map((b) => `${b.ruta} (${b.archivos} archivos)`).join(' · ')} · disco del tenant existe: ${existsSync(dir)}`)
di(`- se conserva: bitácora (${constancia.conservado[0]!.filas} filas, append-only) y la fila del tenant con su baja · un token vivo del tenant ahora: ${acc.ok ? 'ENTRA (MAL)' : (acc as { motivo: string }).motivo}`)
di(`- constancia: <lab>/exportaciones/${EF.id}-constancia.json (sha256 ${sha(JSON.stringify(constancia)).slice(0, 16)})`)
await base.cierra()
mkdirSync(DIR_EVIDENCIA, { recursive: true })
writeFileSync(join(DIR_EVIDENCIA, 'operacion-9-salida-y-baja.md'), `${out.join('\n')}\n`)
