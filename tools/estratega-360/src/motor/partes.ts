/**
 * Lo que recibe cada parte en un mes y lo que eso cuesta al libro: fijo por fase de los socios (y su comisión de
 * director comercial), equipo que escala con los clientes, comisiones, rev share y honorarios de aliados,
 * fee con tope de transversales, honorarios de especialistas sobre lo cobrado y sueldo de operadores.
 */
import type { EstadoLibro, Mundo } from './mundo.js'
import { pago, parteT, politicaT } from './mundo.js'
import type { Factores, TotLineas } from './lineas.js'
import { ord } from './util.js'

export interface CostosPartes {
  retribSocios: number; costoSocios: number; nominaEquipo: number; nominaAdquisicion: number; costoTransv: number
  honorariosAtencion: number; retenciones: number; sueldos: number
  fte: Record<string, number>
}

const enLibro = (M: Mundo, pLibro: string | undefined, libro: string) => (pLibro ?? M.S.libros.find((l) => l.principal)!.id) === libro

function socios(M: Mundo, libro: string, mes: string, L: EstadoLibro, T: TotLineas, real: boolean): number {
  let retrib = 0
  for (const p of M.S.partes.filter((x) => x.tipo === 'socio_interno' && enLibro(M, x.libro, libro))) {
    const r = parteT(M, p.id, real)?.retrib ?? [0]
    const f = r[Math.min(L.fase, r.length - 1)] ?? 0
    retrib += f; pago(M, mes, libro, p.id, 'fijo', f)
    if (p.comisionCRO) pago(M, mes, libro, p.id, 'comision', T.comCRO)
  }
  return retrib
}

function equipo(M: Mundo, libro: string, L: EstadoLibro, T: TotLineas, f: Factores): { nomina: number; adquisicion: number; fte: Record<string, number> } {
  const fte: Record<string, number> = {}
  let suma = 0, adq = 0
  for (const r of M.S.equipo.filter((e) => e.libro === libro)) {
    let n: number
    if (r.porFase) n = r.porFase[Math.min(L.fase, r.porFase.length - 1)] ?? 0
    else if (r.metrica === 'fijo') n = r.base
    else {
      const v = r.metrica === 'activos' ? T.activos : r.metrica === 'nuevos' ? T.nuevos : T.setups
      n = r.umbral > 0 && v <= r.umbral ? 0 : r.base + (r.redondeo === 'techo' ? Math.ceil(v / (r.cada ?? 1)) : Math.floor(v / (r.cada ?? 1)))
      n = Math.max(r.minimo, n)
    }
    fte[r.id] = n; suma += n * r.costo
    if (r.adquisicion) adq += n * r.costo
  }
  const P = politicaT(M, f.real)
  return { nomina: suma * f.fCosto * P.cargaEquipo, adquisicion: adq * f.fCosto * P.cargaEquipo, fte }
}

function aliados(M: Mundo, libro: string, mes: string): void {
  for (const p of M.S.partes.filter((x) => x.tipo === 'aliado_vertical' && x.segmento && enLibro(M, x.libro, libro))) {
    let com = 0, rs = 0, hs = 0
    for (const x of M.filasPorMes.get(mes) ?? []) if (x.segmento_id === p.segmento) { com += x.comision_origen; rs += x.revshare; hs += x.honorario_setup }
    pago(M, mes, libro, p.id, 'comision', com); pago(M, mes, libro, p.id, 'revshare', rs); pago(M, mes, libro, p.id, 'honorario', hs)
  }
}

function transversales(M: Mundo, libro: string, mes: string, T: TotLineas, f: Factores, real: boolean): number {
  let costo = 0
  for (const p0 of M.S.partes.filter((x) => x.tipo === 'aliado_transversal' && enLibro(M, x.libro, libro))) {
    const p = parteT(M, p0.id, real)!
    if ((p.desde && ord(mes) < ord(p.desde)) || (p.hasta && mes >= p.hasta)) continue
    const fee = p.fee * f.fCosto, rs = Math.min(p.pct * T.ingresos, p.topeMensual ? p.topeMensual * f.fCosto : Infinity)
    costo += fee + rs; pago(M, mes, libro, p.id, 'fee', fee); pago(M, mes, libro, p.id, 'revshare', rs)
  }
  return costo
}

/** Honorarios sobre cobros aplicados (especialistas) y sueldos de operadores: se pagan en el mes; la retención se entera el siguiente. */
function honorariosYSueldos(M: Mundo, libro: string, mes: string, T: TotLineas, cobrosAplicados: number, f: Factores, real: boolean) {
  let atencion = 0, retenciones = 0, sueldos = 0
  for (const p0 of M.S.partes.filter((x) => enLibro(M, x.libro, libro))) {
    const p = parteT(M, p0.id, real)!
    if (p.hasta && mes >= p.hasta) continue
    if (p.honorarioPct > 0 && p.honorarioBase === 'cobros_aplicados') {
      const peso = p.segmento && T.ingresos > 0 ? (T.porSeg.get(p.segmento)?.ingresos ?? 0) / T.ingresos : 1
      const h = cobrosAplicados * peso * p.honorarioPct
      atencion += h; retenciones += h * p.retencionIsrPct
      pago(M, mes, libro, p.id, 'honorario', h)
    }
    if (p.sueldo > 0) { const s = p.sueldo * f.fCosto; sueldos += s; pago(M, mes, libro, p.id, 'sueldo', s) }
  }
  return { atencion, retenciones, sueldos }
}

export function pagaPartes(M: Mundo, libro: string, mes: string, L: EstadoLibro, T: TotLineas, cobrosAplicados: number, f: Factores): CostosPartes {
  const desde = M.S.libros.find((l) => l.id === libro)?.desde
  if (desde && mes < desde) return { retribSocios: 0, costoSocios: 0, nominaEquipo: 0, nominaAdquisicion: 0, costoTransv: 0, honorariosAtencion: 0, retenciones: 0, sueldos: 0, fte: {} }
  const retribSocios = socios(M, libro, mes, L, T, f.real)
  const eq = equipo(M, libro, L, T, f)
  aliados(M, libro, mes)
  const costoTransv = transversales(M, libro, mes, T, f, f.real)
  const h = honorariosYSueldos(M, libro, mes, T, cobrosAplicados, f, f.real)
  return {
    retribSocios, costoSocios: retribSocios * politicaT(M, f.real).cargaSocios, nominaEquipo: eq.nomina, nominaAdquisicion: eq.adquisicion,
    costoTransv, honorariosAtencion: h.atencion, retenciones: h.retenciones, sueldos: h.sueldos, fte: eq.fte,
  }
}
