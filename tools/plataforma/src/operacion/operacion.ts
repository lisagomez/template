/**
 * Operación de largo plazo (§9), lo que se puede MEDIR en el laboratorio. Los umbrales que la propuesta deja «por
 * medir en E1» siguen siendo `null` aquí: una cifra inventada para que la tabla se vea completa es peor que un hueco.
 */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Base } from '../base/tipos.js'
import { registraComoDueno } from '../control/plano.js'
import type { Release } from '../release/manifiesto.js'

/** La matriz de compatibilidad, GENERADA de los `release.json` del registro (no escrita a mano). */
export function matrizCompat(registro: string): string {
  const vs = readdirSync(join(registro, 'releases')).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  const filas = vs.map((v) => JSON.parse(readFileSync(join(registro, 'releases', v, 'release.json'), 'utf8')) as Release)
  const l = ['| Release | Tipo | Oráculo | Estudio | Plataforma | MCP | A2A | Semántica | MetricFlow | Mínimo instalado |', '|---|---|---|---|---|---|---|---|---|---|']
  for (const r of filas) l.push(`| ${r.version} | ${r.tipo ?? 'normal'} | ${r.productos['oraculo']?.version} | ${r.productos['estudio']?.version} | ${r.productos['plataforma']?.version} | ${r.protocolos.mcp.join(', ')} | ${r.protocolos.a2a.join(', ')} | ${r.semantica.paquete}@${r.semantica.version} | ×${r.runtime.metricflow.procesos} | ${r.minimoInstalado ?? '—'} |`)
  return l.join('\n')
}

export function bytesDe(dir: string): number {
  if (!existsSync(dir)) return 0
  return readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).reduce((s, e) => s + statSync(join(e.parentPath, e.name)).size, 0)
}

/** sha256 de un árbol (rutas relativas + contenido): para comprobar que un traslado o una restauración no perdió nada. */
export function huellaArbol(dir: string, excluye: RegExp = /(^|\/)(sombra|hogar)(\/|$)/): { sha256: string; archivos: number } {
  const h = createHash('sha256')
  const archivos = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name).slice(dir.length + 1)).filter((r) => !excluye.test(r)).sort()
  for (const r of archivos) h.update(r).update('\0').update(readFileSync(join(dir, r)))
  return { sha256: h.digest('hex'), archivos: archivos.length }
}

/** Restaura un respaldo `.tgz` en `raiz` y comprueba la huella de cada árbol contra la registrada al respaldar. */
export function restauraYVerifica(respaldo: string, raiz: string, esperadas: Readonly<Record<string, string>>): { ok: boolean; distintas: string[] } {
  execFileSync('tar', ['-xzf', respaldo, '-C', raiz])
  const distintas = Object.entries(esperadas).filter(([dir, h]) => !existsSync(join(raiz, dir)) || huellaArbol(join(raiz, dir)).sha256 !== h).map(([dir]) => dir)
  return { ok: distintas.length === 0, distintas }
}

/** Error budget por celda: los releases revertidos en la ventana (de los reportes del sync en el plano de control). */
export async function errorBudget(base: Base, celda: string, maximo: number, dias = 30): Promise<{ revertidos: number; maximo: number; agotado: boolean }> {
  const [r] = await base.consulta<{ n: string }>("select count(*) n from t25.estado_release e join t25.tenants t on t.id = e.tenant_id where t.celda_id = $1 and e.estado = 'revertido' and e.en > now() - ($2 || ' days')::interval", [celda, String(dias)])
  const revertidos = Number(r?.n ?? 0)
  return { revertidos, maximo, agotado: revertidos >= maximo }
}

/** Costo por tenant: LLM medido (con lo «sin dato» contado aparte); infraestructura sin precio medido → `null`. */
export async function costoPorTenant(base: Base): Promise<{ tenant: string; llmUsd: number; llmSinDato: number; infraUsd: null; margen: null; publicable: false }[]> {
  const f = await base.consulta<{ tenant_id: string; gastado: string; sin_dato: number }>('select tenant_id, sum(gastado_usd) gastado, sum(sin_dato)::int sin_dato from t25.presupuestos group by tenant_id order by tenant_id')
  return f.map((x) => ({ tenant: x.tenant_id, llmUsd: Number(x.gastado), llmSinDato: x.sin_dato, infraUsd: null, margen: null, publicable: false }))
}

/**
 * Mover un tenant de celda como OPERACIÓN DE PRODUCTO: copia su disco a la celda destino, comprueba la huella del
 * árbol, cambia la celda en el plano de control (los tokens viejos, emitidos con la celda vieja, dejan de servir) y
 * deja la ubicación nueva; el disco viejo se borra solo después de verificar. La ventana la mide quien llama.
 */
export async function mueveTenant(base: Base, o: { tenant: string; desde: string; hacia: string; dirViejo: string; dirNuevo: string; quien: string }): Promise<{ antes: string; despues: string; archivos: number }> {
  // Origen y destino en la misma ruta (o uno dentro del otro): el `rmSync` de abajo borraría el tenant ANTES de copiarlo.
  // Lo destapó repetir el simulacro con el tenant ya movido; se rechaza antes de tocar nada.
  const [viejo, nuevo] = [resolve(o.dirViejo), resolve(o.dirNuevo)]
  if (viejo === nuevo || nuevo.startsWith(`${viejo}/`) || viejo.startsWith(`${nuevo}/`)) throw new Error(`origen y destino se pisan: ${viejo} → ${nuevo}`)
  if (o.desde === o.hacia) throw new Error(`el tenant ya está en ${o.hacia}`)
  const antes = huellaArbol(o.dirViejo)
  rmSync(o.dirNuevo, { recursive: true, force: true })
  cpSync(o.dirViejo, o.dirNuevo, { recursive: true, filter: (s) => !/\/(sombra|hogar)(\/|$)/.test(s) })
  const despues = huellaArbol(o.dirNuevo)
  if (antes.sha256 !== despues.sha256) throw new Error(`el traslado no cuadra: ${antes.sha256} ≠ ${despues.sha256}`)
  const movidos = await base.consulta<{ id: string }>('update t25.tenants set celda_id = $2 where id = $1 and celda_id = $3 returning id', [o.tenant, o.hacia, o.desde])
  // Si el tenant no estaba en `desde`, el disco se copió pero el plano no cambió: se deshace la copia y se dice.
  if (movidos.length !== 1) { rmSync(o.dirNuevo, { recursive: true, force: true }); throw new Error(`${o.tenant} no está en la celda ${o.desde}: no se mueve`) }
  await registraComoDueno(base, o.tenant, o.quien, 'operacion:mover_celda', { desde: o.desde, hacia: o.hacia, huella: despues.sha256, archivos: despues.archivos })
  return { antes: antes.sha256, despues: despues.sha256, archivos: despues.archivos }
}
