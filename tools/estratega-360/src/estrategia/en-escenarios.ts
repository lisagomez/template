/**
 * La estrategia elegida en todos los escenarios (spec 017, enmienda del 2026-11-24): junta las cuatro opciones
 * candidatas, las prueba en cada escenario, marca a los eslabones que quedarían bajo su piso y recomienda (o no) según
 * las preferencias de quien decide. Determinista: el presupuesto de la búsqueda se cuenta en corridas del motor.
 */
import type { Ajustes, Caso } from '../caso.js'
import type { CatalogoRangos } from '../rangos.js'
import { busca } from './palancas.js'
import { tablaEscenarios, type OpcionCandidata, type OpcionEvaluada } from './escenarios.js'
import { elige, normaliza, type Eleccion, type Marca, type Preferencias, type Registro } from './eleccion.js'
import { eslabonesDe, marcasDe, pisoYTecho, type PisoTecho } from './cadena.js'

/** Tope de la búsqueda en corridas del motor: ~56 s con la corrida más cara del laboratorio (red dental, 7 ms). */
export const PRESUPUESTO_CORRIDAS = 8000

export interface EnEscenarios {
  escenarios: string[]
  tabla: OpcionEvaluada[]
  marcas: Record<string, Marca[]>
  eleccion: Eleccion
  /** piso y techo de cada eslabón con la opción recomendada (o la primera a la vista) */
  cadena: PisoTecho[]
  /** por qué la recomendada no es la de hoy (la que solo mira el base), o null si coinciden o no hay recomendada */
  frenteAHoy: string | null
  busqueda: { corridas: number; cortada: boolean }
  avisos: string[]
}

export function estrategiaEnEscenarios(c: Caso, rangos: CatalogoRangos | null, preferencias: Preferencias = {},
  o: { presupuesto?: number; aceptaciones?: readonly Registro[] } = {}): EnEscenarios {
  const escenarios = Object.keys(c.escenarios)
  const pesos = normaliza(escenarios, preferencias.pesos)
  const cuentan = pesos ? escenarios.filter((e) => pesos[e]! > 0) : escenarios
  const tope = o.presupuesto ?? PRESUPUESTO_CORRIDAS
  const avisos: string[] = []
  if (escenarios.length < 2) avisos.push('El caso trae un solo escenario: no hay elección entre escenarios y la estrategia es la del base.')
  const hoy = busca(c, rangos)
  const robusta = busca(c, rangos, 8, { escenarios: cuentan, pesos, presupuesto: tope })
  const minimax = pesos ? busca(c, rangos, 8, { escenarios: cuentan, pesos: null, presupuesto: Math.max(0, tope - robusta.corridas) }) : null
  const busqueda = { corridas: robusta.corridas + (minimax?.corridas ?? 0), cortada: robusta.cortada || !!minimax?.cortada }
  if (busqueda.cortada) avisos.push(`La búsqueda en todos los escenarios se cortó al llegar a ${tope} corridas del motor: entrega la mejor opción que encontró y no terminó.`)
  const candidatas: OpcionCandidata[] = [
    { id: 'inicial', nombre: 'Sin palancas', ajustes: {} },
    { id: 'hoy', nombre: 'La de hoy (solo mira el base)', ajustes: hoy.final.ajustes },
    { id: 'robusta', nombre: pesos ? 'La de menor pérdida esperada' : 'La que mejor aguanta el peor escenario', ajustes: robusta.final.ajustes },
    ...(minimax ? [{ id: 'aguanta', nombre: 'La que mejor aguanta el peor escenario', ajustes: minimax.final.ajustes }] : []),
  ]
  const tabla = tablaEscenarios(c, candidatas, escenarios)
  const marcas = marcasDe(c, tabla, rangos)
  const eleccion = elige(tabla, preferencias, marcas, o.aceptaciones ?? [])
  const foco = eleccion.opciones.find((x) => x.id === eleccion.recomendada) ?? eleccion.opciones[0]
  const ajustesFoco: Ajustes = tabla.find((x) => x.id === foco?.id)?.ajustes ?? {}
  const cadena = eslabonesDe(c, rangos).map((e) => pisoYTecho(c, ajustesFoco, e, cuentan))
  return { escenarios, tabla, marcas, eleccion, cadena, frenteAHoy: frente(c, tabla, eleccion), busqueda, avisos }
}

/**
 * Por qué la recomendada no es la de hoy, sin adornar: dónde se separan más (con pesos, el escenario que más aporta a
 * la diferencia de pérdida esperada; sin pesos, donde la de hoy pierde más que la recomendada) y qué pasa en cada
 * escenario que trae choques, con su motivo.
 */
function frente(c: Caso, tabla: readonly OpcionEvaluada[], e: Eleccion): string | null {
  const rec = tabla.find((x) => x.id === e.recomendada), hoy = tabla.find((x) => x.id === 'hoy')
  if (!rec || !hoy || rec.id === 'hoy' || JSON.stringify(rec.ajustes) === JSON.stringify(hoy.ajustes)) return null
  const en = (o: OpcionEvaluada, s: string) => o.porEscenario.find((x) => x.escenario === s)!.perdidaEquilibrio
  const w = (s: string) => (e.pesos ? e.pesos[s]! : 1)
  const donde = [...e.cuentan].sort((a, b) => w(b) * (en(hoy, b) - en(rec, b)) - w(a) * (en(hoy, a) - en(rec, a)))[0]!
  const nombre = rec.nombre.toLowerCase(), f = (x: number) => x.toFixed(3)
  const partes = [e.pesos
    ? `Con tus pesos, la de hoy espera una pérdida de equilibrio de ${f(e.cuentan.reduce((a, s) => a + w(s) * en(hoy, s), 0))} y ${nombre}, ${f(e.cuentan.reduce((a, s) => a + w(s) * en(rec, s), 0))}.`
    : 'Sin pesos, la de hoy no es igual o mejor que la recomendada en todos los escenarios.',
  `Donde más se separan es ${donde}: la de hoy pierde ${f(en(hoy, donde))} y ${nombre}, ${f(en(rec, donde))}.`]
  for (const s of e.cuentan.filter((x) => (c.escenarios[x]?.choques.length ?? 0) > 0)) {
    const ch = c.escenarios[s]!.choques
    partes.push(`En ${s} (${ch.map((x) => x.motivo).join('; ')}) la de hoy pierde ${f(en(hoy, s))} y ${nombre}, ${f(en(rec, s))}.`)
  }
  return partes.join(' ')
}
