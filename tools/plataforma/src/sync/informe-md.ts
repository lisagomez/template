/** El informe de preflight en Markdown: lo que lee el admin del cliente antes de aprobar. */
import type { Informe } from './preflight.js'

// El formato se elige UNA vez por par y con la cifra ya redondeada (revisor fresco, 2026-11-25): 999.99999 se pintaba
// «1000.0000», sin separador, al lado de un «1,000». Con 1000 o más, el separador se conserva también al subir la
// precisión (N21), y las dos cifras salen con los mismos dígitos significativos.
const grande = (...xs: (number | null)[]) => xs.some((x) => x !== null && Math.abs(Number(x.toFixed(4))) >= 1000)
const n = (x: number | null, conMiles: boolean, digitos?: number) => (x === null ? 'sin dato'
  : conMiles ? x.toLocaleString('es-MX', digitos ? { minimumSignificantDigits: digitos, maximumSignificantDigits: digitos } : { maximumFractionDigits: 2 })
  : digitos ? String(Number(x.toPrecision(digitos))) : x.toFixed(4))

/**
 * Esperado y obtenido de una dorada. Si NO son iguales pero el redondeo los pinta iguales, se escriben con la precisión
 * que haga visible la diferencia: «10.4541 | 10.4541 | ✗ DISTINTA» no se puede aprobar ni rechazar con criterio.
 */
export function cifrasDorada(esperado: number | null, obtenido: number | null, igual: boolean): [string, string] {
  const m = grande(esperado, obtenido)
  let [e, o] = [n(esperado, m), n(obtenido, m)]
  for (let d = 8; !igual && e === o && esperado !== null && obtenido !== null && d <= 17; d++) [e, o] = [n(esperado, m, d), n(obtenido, m, d)]
  return [e, o]
}

export function informeMd(i: Informe): string {
  const l: string[] = []
  l.push(`## Preflight ${i.tenant}: ${i.desde ?? '(nada)'} → ${i.hacia} — **${i.veredicto.toUpperCase()}**`)
  l.push(`Firmado por \`${i.firmante}\` · informe \`${i.sha256.slice(0, 16)}\` · ${i.notas}`)
  l.push('', '| Paso | Resultado |', '|---|---|')
  l.push(`| Migraciones | ${i.migraciones.rechazo ? `✗ ${i.migraciones.rechazo}` : `✓ aplica ${i.migraciones.aplicar.join(', ') || '—'}${i.migraciones.saltadas.length ? ` · ya estaban ${i.migraciones.saltadas.join(', ')}` : ''}`} |`)
  if (i.capa) {
    l.push(`| dbt build + test | ${i.capa.dbt.ok ? '✓' : '✗'} ${i.capa.dbt.resumen} (${i.capa.dbt.ms} ms) |`)
    l.push(`| MetricFlow validate-configs | ${i.capa.mf.ok ? '✓' : '✗'} ${i.capa.mf.resumen} (${i.capa.mf.ms} ms) |`)
  }
  if (i.diff) l.push(`| Diff semántico | agregadas: ${i.diff.agregadas.join(', ') || '—'} · quitadas: ${i.diff.quitadas.join(', ') || '—'} · cambiadas: ${i.diff.cambiadas.join(', ') || '—'} · tableros tocados: ${Object.entries(i.diff.tablerosTocados).map(([t, m]) => `${t} (${m.join(', ')})`).join('; ') || '—'} |`)
  for (const [p, c] of Object.entries(i.contrato)) l.push(`| Contrato ${p} | ${c.cubre && c.huellaCoincide ? '✓' : '✗'} cambio ${c.cambio} · ${c.desde ?? '—'} → ${c.hasta}${c.motivos.length ? ` · ${c.motivos.join('; ')}` : ''}${c.huellaCoincide ? '' : ' · HUELLA DISTINTA'} |`)
  // RF-66: qué aplicaciones y módulos del índice del tenant toca este release. Sin índice declarado se DICE, no se
  // calla: un guion en blanco se lee como «no toca nada», que es lo contrario de «no lo sé».
  if (i.indice === null) l.push('| Índice de aplicaciones | sin índice declarado en el tenant: este informe no dice qué aplicaciones toca |')
  else {
    const toca = i.indice.aplicaciones.filter((a) => a.tocada)
    const sinEntregar = i.indice.aplicaciones.filter((a) => a.hasta === null)
    const trozos = [
      toca.length ? `toca ${toca.map((a) => `${a.aplicacion} ${a.porque === 'semantica' ? `(capa semántica ${a.semantica?.desde ?? '—'} → ${a.semantica?.hasta})` : `${a.desde ?? '—'} → ${a.hasta}`} (módulos: ${a.encendidos.join(', ') || 'ninguno encendido'})`).join('; ')}` : 'no toca ninguna aplicación del índice',
      sinEntregar.length ? `⚠ el release NO trae ${sinEntregar.map((a) => a.aplicacion).join(', ')}, que el tenant tiene en su índice` : '',
      `índice tomado ${i.indice.tomada.slice(0, 10)}`,
    ].filter(Boolean)
    l.push(`| Índice de aplicaciones | ${trozos.join(' · ')} |`)
  }
  if (i.regresion) l.push(`| Regresión de conducta | ${i.regresion.ok ? '✓' : '✗'} ${i.regresion.casos.filter((c) => c.ok).length}/${i.regresion.casos.length} casos${i.regresion.fallas.length ? ` · ${i.regresion.fallas.join('; ')}` : ''} |`)
  l.push(`| Runtime declarado | MetricFlow ×${i.runtime.metricflow.procesos} · SLO error ≤ ${100 * i.runtime.slo.errorMax} % · memoria ≤ ${i.runtime.slo.memoriaMb} MB · p95 ${i.runtime.slo.p95Ms ?? 'por medir'} |`)
  if (i.doradas.length) {
    l.push('', '| Consulta dorada | Esperado (conteo directo) | Versión nueva (MetricFlow) | Veredicto |', '|---|---|---|---|')
    for (const d of i.doradas) l.push(`| ${d.texto} | ${cifrasDorada(d.esperado, d.obtenido, d.veredicto === 'igual').join(' | ')} | ${d.veredicto === 'igual' ? '✓ igual' : d.veredicto === 'explicada' ? `≈ explicada: ${d.explicacion}` : '✗ DISTINTA, sin explicación'} |`)
  }
  if (i.motivos.length) l.push('', `**Bloquea:** ${i.motivos.join(' · ')}`)
  l.push('', `_Límites declarados: ${i.limites.join(' ')}_`)
  return l.join('\n')
}
