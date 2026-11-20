/**
 * Valor al final del horizonte, por libro: ARR × múltiplo o EBITDA de 12 meses × múltiplo, más caja menos deuda.
 * En el libro principal se descuentan las JV (participación no controladora) y la participación virtual de los
 * transversales, y lo que queda se reparte entre socios, bolsa de opciones e inversionista; en los demás libros,
 * entre sus dueños.
 */
import type { Mundo } from './mundo.js'
import type { Terminal } from './tipos.js'
import { r2 } from './util.js'

function evDe(M: Mundo, libro: string): { ev: number; arr: number; caja: number; deuda: number; mrrFin: number } {
  const filas = M.finanzas.filter((f) => f.libro === libro)
  const fin = filas[filas.length - 1]!
  const l = M.S.libros.find((x) => x.id === libro)!
  const arr = fin.mrr * 12
  const ebitda12 = filas.slice(-12).reduce((a, f) => a + f.ebitda, 0)
  const ev = l.salida.base === 'arr' ? arr * l.salida.multiplo : Math.max(0, ebitda12) * l.salida.multiplo
  return { ev, arr, caja: fin.caja, deuda: fin.deuda, mrrFin: fin.mrr }
}

export function valorTerminal(M: Mundo): Terminal {
  const principal = M.S.libros.find((l) => l.principal)!
  const P = M.S.politica
  const porParticipante: Record<string, number> = {}
  const porLibro: Record<string, number> = {}
  const suma = (k: string, v: number) => { porParticipante[k] = (porParticipante[k] || 0) + v }
  const pr = evDe(M, principal.id)
  const equityGrupo = pr.ev + pr.caja - pr.deuda
  const ultimo = M.finanzas[M.finanzas.length - 1]!.mes
  let valorMinor = 0
  for (const s of M.S.segmentos.filter((x) => x.libro === principal.id)) {
    const v = M.segs.get(s.id)!
    if (!v.convertido) continue
    const mrrV = (M.filasPorMes.get(ultimo) ?? []).filter((x) => x.segmento_id === s.id).reduce((a, x) => a + x.mrr, 0)
    const val = v.jvPct * (pr.mrrFin > 0 ? mrrV / pr.mrrFin : 0) * pr.ev
    valorMinor += val; if (s.aliado) suma(s.aliado, val)
  }
  const equityControladora = equityGrupo - valorMinor
  let phantomTotal = 0
  M.S.partes.filter((p) => p.tipo === 'aliado_transversal').forEach((p) => { const val = (p.phantom || 0) * equityControladora; phantomTotal += val; suma(p.id, val) })
  const equityHolding = equityControladora - phantomTotal
  M.cap.filas.forEach((f) => suma(f.id, equityHolding * f.pct * M.dilucion))
  const valorPool = equityHolding * P.pool * M.dilucion
  const valorInversionista = equityHolding * (1 - M.dilucion)
  if (valorInversionista > 0) porParticipante.INV = valorInversionista
  porLibro[principal.id] = equityGrupo
  for (const l of M.S.libros.filter((x) => !x.principal)) {
    const e = evDe(M, l.id)
    const equity = e.ev + e.caja - e.deuda
    porLibro[l.id] = equity
    l.accionistas.forEach((a) => suma(a.parte, equity * a.pct))
  }
  return {
    mes: ultimo, arr: r2(pr.arr), ev: r2(pr.ev), equityGrupo: r2(equityGrupo), valorMinoritario: r2(valorMinor), phantom: r2(phantomTotal),
    equityHolding: r2(equityHolding), equitySocios: r2(equityHolding * (1 - P.pool) * M.dilucion), pool: r2(valorPool), inversionista: r2(valorInversionista),
    porParticipante: Object.fromEntries(Object.entries(porParticipante).map(([k, v]) => [k, r2(v)])), porLibro: Object.fromEntries(Object.entries(porLibro).map(([k, v]) => [k, r2(v)])),
  }
}
