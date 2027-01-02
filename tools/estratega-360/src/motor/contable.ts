/**
 * El libro de efectivo del mes: cada flujo se asienta como un movimiento redondeado al centavo, y la caja es la
 * suma de sus movimientos (por eso el saldo concilia con tolerancia cero). Las decisiones del mes (dividendo,
 * línea revolvente) se toman con la caja de cierre del mes anterior, como en el motor 0.1.0.
 */
import type { Actividad, ContraparteTipo, Direccion, Movimiento } from '../metodo/contrato.js'

export interface Asiento {
  categoria: string; actividad: Actividad; actividadNif?: Actividad; contraparte: string; contraparteTipo: ContraparteTipo
  entidad: string; mesServicio?: string | null; esIntercompania?: boolean; esAnticipoNoAplicado?: boolean; restringido?: boolean
}

export class Bufer {
  readonly movs: Movimiento[] = []
  private readonly mes: string
  constructor(mes: string) { this.mes = mes }

  /** Asienta un flujo con signo (+ entra, − sale). Devuelve los centavos que movió. */
  flujo(a: Asiento, monto: number): number {
    const cent = Math.round(monto * 100)
    if (cent === 0) return 0
    const direccion: Direccion = cent > 0 ? 'entrada' : 'salida'
    this.movs.push({
      mes: this.mes, mesServicio: a.mesServicio ?? null, entidad: a.entidad, direccion, actividad: a.actividad,
      actividadNif: a.actividadNif ?? a.actividad, categoria: a.categoria, contraparte: a.contraparte, contraparteTipo: a.contraparteTipo,
      esIntercompania: a.esIntercompania ?? false, esAnticipoNoAplicado: a.esAnticipoNoAplicado ?? false, restringido: a.restringido ?? false,
      monto: Math.abs(cent) / 100,
    })
    return cent
  }

  entra(a: Asiento, monto: number): number { return this.flujo(a, monto) }
  sale(a: Asiento, monto: number): number { return this.flujo(a, -monto) }

  /** Centavos netos del mes, sin o con lo restringido. */
  neto(restringido: boolean): number {
    return this.movs.filter((m) => m.restringido === restringido).reduce((a, m) => a + Math.round(m.monto * 100) * (m.direccion === 'entrada' ? 1 : -1), 0)
  }

  operativo(): number {
    return this.movs.filter((m) => m.actividad === 'operacion').reduce((a, m) => a + (m.direccion === 'entrada' ? m.monto : -m.monto), 0)
  }
}
