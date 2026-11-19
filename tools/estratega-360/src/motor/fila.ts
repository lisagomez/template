/** La fila mensual de un libro: resultados devengados, puente a caja (FCO directo) y balance con su descuadre. */
import type { EstadoLibro, Mundo } from './mundo.js'
import type { MesLibro } from './resultados.js'
import type { CajaMes } from './caja.js'
import type { Cobranza } from './cobranza.js'
import type { Bufer } from './contable.js'
import type { FilaFinanzas } from './tipos.js'
import { r2 } from './util.js'

export function balance(L: EstadoLibro, cxc: number, cxp: number) {
  const activoFijo = L.activoFijoBruto + L.intangible - L.depAcum
  const activos = L.caja + L.cajaRestringida + cxc + L.inventario + activoFijo
  const pasivos = cxp + L.deuda + L.isrPP + L.ptuPP + L.bonoPP + L.anticipos + L.ingresoDiferido + L.retencionesPorEnterar + L.ivaPorPagar
  const capital = L.capitalSocial + L.resultados
  return { activoFijo, activos, pasivos, capital }
}

const sumaCat = (b: Bufer, pred: (c: string) => boolean, dir: 'entrada' | 'salida') =>
  b.movs.filter((m) => m.direccion === dir && pred(m.categoria)).reduce((a, m) => a + m.monto, 0)

export function filaFinanzas(M: Mundo, L: EstadoLibro, x: MesLibro, k: CajaMes, cob: Cobranza, d: { disposicion: number; amortizacion: number }, b: Bufer): FilaFinanzas {
  const T = x.T, p = x.partes, S = M.S
  const bal = balance(L, x.cxc, k.cxp)
  const fco = b.operativo()
  // servicio de deuda: intereses y amortización pactada; barrer la revolvente con caja sobrante es decisión, no servicio
  const servicioDeuda = x.intereses + (x.amortizacionReg ?? 0)
  const ingresos = T.ingresos + x.ingresosInter + x.devengoDiferido
  const costoAtencion = T.costoDirecto + p.honorariosAtencion
  const fte = (id: string) => p.fte[id] ?? 0
  return {
    mes: x.mes, libro: x.libro, tipo: x.real ? 'real' : 'plan', origen: x.registrado ? 'registrado' : 'simulado', fase: S.fases[L.fase]!.id,
    clientes_activos: r2(T.activos), clientes_nuevos: r2(T.nuevos), clientes_bajas: r2(T.bajas), mrr: r2(T.mrr), ingreso_setup: r2(T.setup),
    produccion_bruta: r2(T.produccion + x.ingresosInter + x.devengoDiferido), ajustes_contractuales: r2(T.ajustes), ingresos: r2(ingresos), castigos: r2(x.castigos),
    costo_directo: r2(T.costoDirecto), costo_atencion: r2(costoAtencion), adquisicion: r2(T.adquisicion), comisiones_aliados: r2(T.comOrigen + T.revShare), comision_cro: r2(T.comCRO),
    retribucion_socios: r2(p.costoSocios), nomina_equipo: r2(p.nominaEquipo), nomina_adquisicion: r2(p.nominaAdquisicion), aliados_transversales: r2(p.costoTransv),
    gastos_generales: r2(x.gastosGenerales), intercompania_cargos: r2(x.cargosInter), intercompania_ingresos: r2(x.ingresosInter + x.devengoDiferido), gasto_fijo: r2(x.gastoFijo),
    opex: r2(T.adquisicion + x.comisiones + x.gastoFijo + x.bono), bono_socios: r2(x.bono), ebitda: r2(x.ebitda), depreciacion: r2(x.da), intereses: r2(x.intereses), uai: r2(x.uai),
    isr: r2(x.isr), ptu: r2(x.ptu), utilidad_neta: r2(x.utilidadNeta),
    fte_soporte: fte('soporte'), fte_desarrollo: fte('desarrollo'), fte_ventas: fte('ventas'), fte_implementacion: fte('implementacion'), fte_gerencias: fte('gerencias'),
    capex: r2(x.capex), aportaciones: r2(k.aportaciones), aportaciones_socios: r2(k.aportacionesSocios), dividendos: r2(k.dividendo), dividendos_minoritarios: r2(k.divMinor),
    reserva_separada: r2(k.reservaSep),
    cobros_operativos: r2(cob.cobroCaja + T.anticiposRecibidos), cobros_aplicados: r2(cob.cobrosAplicados), anticipos_recibidos: r2(T.anticiposRecibidos), anticipos_aplicados: r2(T.anticiposAplicados),
    // sin la intercompañía dentro del mismo libro: sale de una sociedad y entra a otra del libro, y se cancela
    pagos_operativos: r2(b.movs.filter((m) => m.actividad === 'operacion' && m.direccion === 'salida').reduce((a, m) => a + m.monto, 0) - x.cargos.filter((c) => c.mismoLibro).reduce((a, c) => a + c.monto, 0)),
    impuestos_pagados: r2(k.isrPagado + k.ptuPagada), fco: r2(fco), fcl: r2(fco - x.capexMant - servicioDeuda), servicio_deuda: r2(servicioDeuda),
    caja: r2(L.caja), caja_restringida: r2(L.cajaRestringida), cxc: r2(x.cxc), cxp: r2(k.cxp), anticipos: r2(L.anticipos), inventario: r2(L.inventario),
    capital_trabajo: r2(x.cxc - k.cxp), deuda: r2(L.deuda), disposicion: r2(d.disposicion), amortizacion: r2(d.amortizacion), activo_fijo: r2(bal.activoFijo), intangible: r2(L.intangible),
    ingreso_diferido: r2(L.ingresoDiferido), fondo_por_aplicar: r2(sumaCat(b, (c) => c === 'fondo_marketing', 'entrada')), isr_por_pagar: r2(L.isrPP), ptu_por_pagar: r2(L.ptuPP),
    bono_por_pagar: r2(L.bonoPP), retenciones_por_enterar: r2(L.retencionesPorEnterar), iva_por_pagar: r2(L.ivaPorPagar), capital_social: r2(L.capitalSocial), resultados_acumulados: r2(L.resultados),
    reserva_legal: r2(L.reserva), participacion_no_controladora: r2(L.minoritario), capital_contable: r2(bal.capital), activo_total: r2(bal.activos), pasivo_total: r2(bal.pasivos),
    descuadre: r2(bal.activos - bal.pasivos - bal.capital), redondeo: r2(x.redondeo),
  }
}
