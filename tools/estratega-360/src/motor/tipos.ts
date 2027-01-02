/** Lo que devuelve una corrida del motor. Las filas van redondeadas al centavo; el libro de movimientos también. */
import type { Movimiento } from '../metodo/contrato.js'
import type { Caso } from '../caso.js'

export interface FilaLinea {
  mes: string; libro: string; linea_id: string; segmento_id: string; tipo: 'real' | 'plan'
  nuevos: number; bajas: number; activos: number; ticket: number; mrr: number; setup: number; ingresos: number
  produccion_bruta: number; ajustes_contractuales: number; costo_directo: number; adquisicion: number
  comision_origen: number; comision_cro: number; revshare: number; honorario_setup: number
}

/** Una fila mensual por libro contable: estado de resultados devengado, puente a caja y balance. */
export interface FilaFinanzas {
  mes: string; libro: string; tipo: 'real' | 'plan'; origen: 'simulado' | 'registrado'; fase: string
  clientes_activos: number; clientes_nuevos: number; clientes_bajas: number; mrr: number; ingreso_setup: number
  produccion_bruta: number; ajustes_contractuales: number; ingresos: number; castigos: number
  costo_directo: number; costo_atencion: number; adquisicion: number; comisiones_aliados: number; comision_cro: number
  retribucion_socios: number; nomina_equipo: number; nomina_adquisicion: number; aliados_transversales: number
  gastos_generales: number; intercompania_cargos: number; intercompania_ingresos: number; gasto_fijo: number; opex: number
  bono_socios: number; ebitda: number; depreciacion: number; intereses: number; uai: number; isr: number; ptu: number
  utilidad_neta: number
  fte_soporte: number; fte_desarrollo: number; fte_ventas: number; fte_implementacion: number; fte_gerencias: number
  capex: number; aportaciones: number; aportaciones_socios: number; dividendos: number; dividendos_minoritarios: number
  reserva_separada: number
  cobros_operativos: number; cobros_aplicados: number; anticipos_recibidos: number; anticipos_aplicados: number
  pagos_operativos: number; impuestos_pagados: number; fco: number; fcl: number; servicio_deuda: number
  caja: number; caja_restringida: number; cxc: number; cxp: number; anticipos: number; inventario: number
  capital_trabajo: number; deuda: number; disposicion: number; amortizacion: number; activo_fijo: number; intangible: number
  ingreso_diferido: number; fondo_por_aplicar: number; isr_por_pagar: number; ptu_por_pagar: number; bono_por_pagar: number
  retenciones_por_enterar: number; iva_por_pagar: number; capital_social: number; resultados_acumulados: number; reserva_legal: number
  participacion_no_controladora: number; capital_contable: number; activo_total: number; pasivo_total: number; descuadre: number
  /** diferencia por redondear al centavo los movimientos de caja, llevada a resultados (≤ 1 peso; más que eso queda como descuadre) */
  redondeo: number
}

export interface Pago { mes: string; participante: string; concepto: string; monto: number; libro: string }
export interface Evento { mes: string; tipo: string; ref: string; valor: number; texto: string }

export interface FilaCap { id: string; nombre: string; efectivo: number; ip: number; red: number; brechaMes: number; tiempoEnRiesgo: number; valor: Record<string, number>; valorTotal: number; pctSocios: number; pct: number }
export interface CapTable { filas: FilaCap[]; pool: number; multiplicadores: Record<string, number>; valorTotal: number }

export interface Terminal {
  mes: string; arr: number; ev: number; equityGrupo: number; valorMinoritario: number; phantom: number; equityHolding: number
  equitySocios: number; pool: number; inversionista: number; porParticipante: Record<string, number>; porLibro: Record<string, number>
}

export interface Simulacion {
  caso: Caso; escenario: string; capTable: CapTable; dilucion: number; pctSocioFinal: Record<string, number>
  lineas: FilaLinea[]; finanzas: FilaFinanzas[]; pagos: Pago[]; eventos: Evento[]; movimientos: Movimiento[]
  terminal: Terminal; segmentos: Record<string, { convertido: boolean; jvPct: number; mesConversion: string | null }>
  aportacionesSocios: number
}

export interface Opciones {
  escenario?: string; ruido?: boolean; ajustes?: import('../caso.js').Ajustes; ronda?: Caso['ronda'] | undefined; compat010?: boolean
  /**
   * En falso, la corrida no guarda el libro de movimientos (`movimientos` sale vacío) y todo lo demás sale idéntico. Es
   * para quien corre el motor cientos de veces y solo lee partes, filas y deuda, como la búsqueda de palancas.
   */
  movimientos?: boolean
}
