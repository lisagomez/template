/**
 * Los puentes del método: identidades de cuentas, no estimaciones. Cada función es una línea del documento
 * `METODO.md` y una prueba de identidad en `pruebas/metodo.ts`.
 */
import { insumosMesEsquema, type InsumosMes } from './contrato.js'

/** Cobros operativos = IC − castigos − ΔCxC + ΔAnticipos (identidad de cuentas por cobrar). */
export const cobrosOperativos = (x: Pick<InsumosMes, 'ic' | 'castigos' | 'dCxc' | 'dAnticipos'>): number =>
  x.ic - x.castigos - x.dCxc + x.dAnticipos

/** Cobros aplicados a servicios = IC − castigos − ΔCxC (= cobros − ΔAnticipos). Es la base de una regalía. */
export const cobrosAplicados = (x: Pick<InsumosMes, 'ic' | 'castigos' | 'dCxc'>): number => x.ic - x.castigos - x.dCxc

/** Pagos operativos = costos devengados − ΔCxP + ΔInventario + ΔPrepagos + impuestos pagados. */
export const pagosOperativos = (x: Pick<InsumosMes, 'costoAtencion' | 'opex' | 'dCxp' | 'dInventario' | 'dPrepagos' | 'impuestosPagados'>): number =>
  x.costoAtencion + x.opex - x.dCxp + x.dInventario + x.dPrepagos + x.impuestosPagados

/** EBITDA devengado = IC − castigos − costo de atención − opex. El margen divide entre IC, no entre lo cobrado. */
export const ebitdaDevengado = (x: Pick<InsumosMes, 'ic' | 'castigos' | 'costoAtencion' | 'opex'>): number =>
  x.ic - x.castigos - x.costoAtencion - x.opex

/** ΔCT = ΔCxC + ΔInventario + ΔPrepagos − ΔCxP − ΔAnticipos. */
export const deltaCapitalTrabajo = (x: Pick<InsumosMes, 'dCxc' | 'dInventario' | 'dPrepagos' | 'dCxp' | 'dAnticipos'>): number =>
  x.dCxc + x.dInventario + x.dPrepagos - x.dCxp - x.dAnticipos

/** FCO = EBITDA devengado − ΔCT − impuestos pagados (método indirecto). */
export const flujoOperativo = (x: InsumosMes): number => ebitdaDevengado(x) - deltaCapitalTrabajo(x) - x.impuestosPagados

/** FCL del inversionista = FCO − CapEx de mantenimiento − servicio de deuda. */
export const flujoLibreInversionista = (x: InsumosMes): number => flujoOperativo(x) - x.capexMantenimiento - x.servicioDeuda

/** Cash-on-cash = Σ 12 meses de FCL del inversionista ÷ efectivo invertido. */
export function cashOnCash(fcl12: readonly number[], efectivoInvertido: number): number | null {
  if (fcl12.length !== 12 || !(efectivoInvertido > 0)) return null
  return fcl12.reduce((a, b) => a + b, 0) / efectivoInvertido
}

/** El proxy que usaban los prototipos: EBITDA anualizado ÷ efectivo invertido. Se conserva como `coc_ebitda`. */
export function cashOnCashEbitda(ebitda12: readonly number[], efectivoInvertido: number): number | null {
  if (ebitda12.length !== 12 || !(efectivoInvertido > 0)) return null
  return ebitda12.reduce((a, b) => a + b, 0) / efectivoInvertido
}

/** Ciclo de conversión de efectivo = DSO + DIO − DPO. */
export const cicloConversion = (dso: number, dio: number, dpo: number): number => dso + dio - dpo

/** DSO de un pagador = CxC ÷ (IC del periodo ÷ días del periodo). */
export const diasCobro = (cxc: number, icPeriodo: number, dias: number): number | null => (icPeriodo > 0 ? cxc / (icPeriodo / dias) : null)

/**
 * Cobranza esperada de un pagador en el mes t: Σ_k IC(t−k) × (1 − denegación) × p(k), con Σ p(k) = 1.
 * `icPorMes[i]` es el IC del mes i (0 = el más viejo); devuelve el cobro del mes `t`.
 */
export function cobranzaEsperada(icPorMes: readonly number[], curva: readonly number[], denegacion: number, t: number): number {
  let total = 0
  for (let k = 0; k < curva.length; k++) {
    const i = t - k
    if (i < 0 || i >= icPorMes.length) continue
    total += (icPorMes[i] ?? 0) * (1 - denegacion) * (curva[k] ?? 0)
  }
  return total
}

/** El estado de un mes, de punta a punta: lo que imprime la prueba del golden. */
export interface EstadoMes {
  ic: number; castigos: number; ciOperativo: number; cobrosAplicados: number; costoAtencion: number; opex: number
  ebitdaDevengado: number; margenEbitdaSobreIc: number; deltaCapitalTrabajo: number; fco: number; coOperativo: number
  fcoDirecto: number; fcl: number; ebitdaCajaMezclada: number
}

export function estadoDelMes(entrada: unknown): EstadoMes {
  const x = insumosMesEsquema.parse(entrada)
  const ci = cobrosOperativos(x)
  const co = pagosOperativos(x)
  const ebitda = ebitdaDevengado(x)
  return {
    ic: x.ic, castigos: x.castigos, ciOperativo: ci, cobrosAplicados: cobrosAplicados(x), costoAtencion: x.costoAtencion, opex: x.opex,
    ebitdaDevengado: ebitda, margenEbitdaSobreIc: x.ic ? ebitda / x.ic : 0, deltaCapitalTrabajo: deltaCapitalTrabajo(x),
    fco: flujoOperativo(x), coOperativo: co, fcoDirecto: ci - co, fcl: flujoLibreInversionista(x),
    // la fórmula vieja de los prototipos: lo cobrado (caja) menos costos devengados; mezcla dos relojes
    ebitdaCajaMezclada: ci - x.costoAtencion - x.opex,
  }
}
