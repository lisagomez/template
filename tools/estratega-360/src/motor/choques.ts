/**
 * Un choque es un ajuste con fecha (plan 017, enmienda de escenarios). Hasta aquí los términos cambiaban una sola vez,
 * en el corte; con choques, la proyección se parte en tramos: desde el mes de cada choque rige una copia del caso con
 * ese choque aplicado, y lo que no es un término (los clientes que se pierden) se aplica al estado ese mes. Un
 * escenario sin choques no tiene tramos y corre exactamente igual que antes.
 */
import type { Caso } from '../caso.js'
import type { Choque } from '../choques.js'
import type { Mundo } from './mundo.js'
import { clona, ord } from './util.js'

export interface Tramo {
  /** mes de inicio (índice `ord`) */
  t: number
  /** los términos que rigen desde ese mes */
  S: Caso
  /** multiplicador del costo de adquisición acumulado */
  cac: number
  /** los choques que empiezan este mes (los que tocan el estado se aplican al entrar) */
  nuevos: Choque[]
}

const tope = (x: number) => Math.min(1, x)

/** Lo que un choque cambia en los términos de una copia del caso. */
export function aplicaTerminos(c: Caso, ch: Choque): void {
  if (ch.tipo === 'sale-aliado') {
    const p = c.partes.find((x) => x.id === ch.parte)
    if (p && (!p.hasta || p.hasta > ch.mes)) p.hasta = ch.mes
  } else if (ch.tipo === 'pide-margen') {
    const f = 1 + ch.pct
    const p = c.partes.find((x) => x.id === ch.parte)
    if (!p) return
    p.fee *= f; p.pct = tope(p.pct * f); p.honorarioPct = tope(p.honorarioPct * f)
    if (p.topeMensual > 0) p.topeMensual *= f
    for (const s of c.segmentos) if (s.aliado === p.id) s.revShare = tope(s.revShare * f)
  } else if (ch.tipo === 'paga-tarde') {
    const pg = c.pagadores.find((x) => x.id === ch.pagador)
    if (pg) pg.curva = [...Array<number>(ch.meses).fill(0), ...pg.curva]
  }
}

/** Los tramos de un escenario: uno por mes con choques, cada uno con todos los choques vigentes hasta ese mes. */
export function tramosDe(S: Caso, choques: readonly Choque[]): Tramo[] {
  if (!choques.length) return []
  const porMes = new Map<string, Choque[]>()
  for (const ch of [...choques].sort((a, b) => (a.mes < b.mes ? -1 : a.mes > b.mes ? 1 : a.id < b.id ? -1 : 1))) {
    const xs = porMes.get(ch.mes); if (xs) xs.push(ch); else porMes.set(ch.mes, [ch])
  }
  const out: Tramo[] = []
  let actual = S, cac = 1
  for (const [mes, nuevos] of porMes) {
    const sig = clona(actual)
    for (const ch of nuevos) { aplicaTerminos(sig, ch); if (ch.tipo === 'sube-cac') cac *= 1 + ch.pct }
    out.push({ t: ord(mes), S: sig, cac, nuevos })
    actual = sig
  }
  return out
}

/** Al empezar un mes de la proyección: si arranca un tramo, rigen sus términos y se aplica lo que toca al estado. */
export function entraTramo(M: Mundo, mes: string): void {
  const tr = M.tramos.find((x) => x.t === ord(mes))
  if (!tr) return
  M.S = tr.S
  M.aj.cac = tr.cac
  for (const ch of tr.nuevos) {
    if (ch.tipo !== 'pierde-cliente') continue
    for (const n of M.S.lineas.filter((l) => l.segmento === ch.segmento)) {
      const s = M.lineas.get(n.id)
      if (s) { s.activos *= 1 - ch.pct; s.leads *= 1 - ch.pct }
    }
    M.eventos.push({ mes, tipo: 'choque', ref: ch.segmento, valor: ch.pct, texto: `choque ${ch.id}: el segmento ${ch.segmento} pierde ${(ch.pct * 100).toFixed(0)} % de sus clientes (${ch.motivo})` })
  }
  for (const ch of tr.nuevos) if (ch.tipo !== 'pierde-cliente') M.eventos.push({ mes, tipo: 'choque', ref: ch.id, valor: 'pct' in ch ? ch.pct : 'meses' in ch ? ch.meses : 0, texto: `choque ${ch.id} (${ch.tipo}): ${ch.motivo}` })
}
