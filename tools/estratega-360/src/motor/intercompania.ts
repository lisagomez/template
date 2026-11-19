/**
 * Gastos fijos del libro y flujos intercompañía. Lo que una unidad paga a otra sociedad del grupo es outflow de una
 * e inflow de la otra en el mismo mes, y se elimina al consolidar. La regalía se calcula sobre lo COBRADO APLICADO
 * (sin anticipos no aplicados ni IVA); el fondo de marketing queda restringido; la cuota inicial entra completa a
 * caja y se difiere en devengo.
 */
import type { Caso } from '../caso.js'
import type { Mundo } from './mundo.js'
import type { Factores, TotLineas } from './lineas.js'
import { mesNum, ord } from './util.js'

export interface GastoMes { id: string; categoria: string; entidad: string; monto: number }

/** Gastos generales, renta, nómina fija y marketing: mensuales y anuales. Misma suma que el motor 0.1.0. */
export function gastosDelMes(c: Caso, libro: string, mes: string, f: Factores): { total: number; partidas: GastoMes[] } {
  const ent = c.libros.find((l) => l.id === libro)!.entidad
  const vigente = (g: Caso['gastos'][number]) => g.libro === libro && (!g.desde || ord(mes) >= ord(g.desde))
  const mensuales = c.gastos.filter((g) => vigente(g) && g.mes === undefined)
  const anuales = c.gastos.filter((g) => vigente(g) && g.mes === mesNum(mes))
  let total = mensuales.reduce((a, g) => a + g.monto, 0) * f.fCosto
  for (const g of anuales) total += g.monto * f.fCosto
  const partidas = [...mensuales, ...anuales].map((g) => ({ id: g.id, categoria: g.categoria, entidad: g.entidad ?? ent, monto: g.monto * f.fCosto }))
  return { total, partidas }
}

export interface Cargo { id: string; concepto: string; de: string; a: string; deEntidad: string; aEntidad: string; monto: number; restringido: boolean; devengoMeses: number | null; mismoLibro: boolean
  /** IVA que traslada quien cobra y que quien paga, exento, no acredita (costo); 0 si el IVA va fuera del flujo */
  iva: number }

const ivaDe = (c: Caso, ent: string) => c.entidades.find((e) => e.id === ent)?.iva
const libroDe = (c: Caso, x: string): string | null => c.libros.find((l) => l.id === x)?.id ?? c.segmentos.find((s) => s.id === x)?.libro ?? null
const entidadDe = (c: Caso, x: string): string => c.libros.find((l) => l.id === x)?.entidad ?? c.segmentos.find((s) => s.id === x)?.entidad ?? x
/** El libro que recibe: un libro, o el libro de la entidad (si la entidad es el ancla de un libro o de un segmento). */
const libroReceptor = (c: Caso, a: string): string | null =>
  c.libros.find((l) => l.id === a)?.id ?? c.libros.find((l) => l.entidad === a)?.id ?? c.segmentos.find((s) => s.entidad === a)?.libro ?? null

/** Los cargos que el libro paga este mes. */
/** Los términos intercompañía también son términos: en meses reales rigen los iniciales. */
export function cargosQuePaga(M: Mundo, libro: string, mes: string, T: TotLineas, cobrosAplicados: number, real: boolean): Cargo[] {
  const c = real ? M.S0 : M.S
  const out: Cargo[] = []
  for (const i of c.intercompania) {
    if (libroDe(c, i.de) !== libro || (i.desde && ord(mes) < ord(i.desde))) continue
    const esSeg = c.segmentos.some((s) => s.id === i.de)
    const ingresos = esSeg ? (T.porSeg.get(i.de)?.ingresos ?? 0) : T.ingresos
    const cobrado = esSeg && T.ingresos > 0 ? cobrosAplicados * ingresos / T.ingresos : cobrosAplicados
    let monto = 0
    if (i.base === 'cobros_aplicados') monto = i.pct * cobrado
    else if (i.base === 'ingresos') monto = i.pct * ingresos
    else if (i.base === 'fijo') monto = i.monto
    else if (i.base === 'unica' && i.mes === mes) monto = i.monto
    if (monto === 0) continue
    // una entidad del grupo que no ancla un libro propio vive en el libro de quien paga (p. ej. una licencia entre sociedades del mismo libro)
    const receptor = libroReceptor(c, i.a) ?? (c.entidades.some((e) => e.id === i.a) ? libro : null)
    out.push({
      id: i.id, concepto: i.concepto, de: libro, a: receptor ?? i.a, deEntidad: entidadDe(c, i.de), aEntidad: entidadDe(c, i.a),
      monto, restringido: i.restringido, devengoMeses: i.base === 'unica' ? (i.devengoMeses ?? 1) : null, mismoLibro: receptor === libro,
      iva: c.politica.ivaEnFlujo && ivaDe(c, entidadDe(c, i.de)) === 'exento' && ivaDe(c, entidadDe(c, i.a)) === 'traslada' ? 0.16 * monto : 0,
    })
  }
  return out
}
