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
  private readonly guarda: boolean
  // las sumas que el mes pide, llevadas al asentar y en el orden de los movimientos: dan la misma cifra que recorrerlos
  // al final, y no necesitan guardarlos
  private netoLibre = 0
  private netoRestringido = 0
  private fco = 0
  private pagosOperacion = 0
  private fondo = 0
  /** Con `guarda` en falso no se guarda ningún movimiento (`movs` queda vacío); la caja y las sumas del mes son las mismas. */
  constructor(mes: string, guarda = true) { this.mes = mes; this.guarda = guarda }

  /** Asienta un flujo con signo (+ entra, − sale). Devuelve los centavos que movió. */
  flujo(a: Asiento, monto: number): number {
    const cent = Math.round(monto * 100)
    if (cent === 0) return 0
    const direccion: Direccion = cent > 0 ? 'entrada' : 'salida'
    const abs = Math.abs(cent) / 100, restringido = a.restringido ?? false
    if (this.guarda) this.movs.push({
      mes: this.mes, mesServicio: a.mesServicio ?? null, entidad: a.entidad, direccion, actividad: a.actividad,
      actividadNif: a.actividadNif ?? a.actividad, categoria: a.categoria, contraparte: a.contraparte, contraparteTipo: a.contraparteTipo,
      esIntercompania: a.esIntercompania ?? false, esAnticipoNoAplicado: a.esAnticipoNoAplicado ?? false, restringido,
      monto: abs,
    })
    const centavos = Math.round(abs * 100) * (direccion === 'entrada' ? 1 : -1)
    if (restringido === true) this.netoRestringido += centavos
    else if (restringido === false) this.netoLibre += centavos
    if (a.actividad === 'operacion') {
      this.fco += direccion === 'entrada' ? abs : -abs
      if (direccion === 'salida') this.pagosOperacion += abs
    }
    if (direccion === 'entrada' && a.categoria === 'fondo_marketing') this.fondo += abs
    return cent
  }

  entra(a: Asiento, monto: number): number { return this.flujo(a, monto) }
  sale(a: Asiento, monto: number): number { return this.flujo(a, -monto) }

  /** Centavos netos del mes, sin o con lo restringido. */
  neto(restringido: boolean): number { return restringido ? this.netoRestringido : this.netoLibre }

  /** Flujo de operación del mes: entradas menos salidas de operación. */
  operativo(): number { return this.fco }

  /** Lo que salió del mes por operación. */
  salidasOperativas(): number { return this.pagosOperacion }

  /** Lo que entró al fondo de marketing en el mes. */
  fondoMarketing(): number { return this.fondo }
}
