/**
 * El estratega: lee un caso cualquiera y DETERMINA su estrategia (modalidades, relojes, estructura, términos, NOVA,
 * plan y cumplimiento). Todo sale de reglas del método y de corridas del motor: es determinista y no usa un modelo
 * de lenguaje. Un cerebro, si se inyecta, solo redacta las razones (`redaccion.ts`); nunca pone una cifra.
 */
import type { Ajustes, Caso } from '../caso.js'
import { simula } from '../motor/simula.js'
import { consolidado, indicadores, lecturaPartes } from '../terminos/lectura.js'
import { anioDe } from '../motor/util.js'
import { modalidades, nichos, relojes, type Modalidad, type Nicho, type Relojes } from './diagnostico.js'
import { estructura, type Estructura } from './estructura.js'
import { busca, formatea, palancasDe, type Paso } from './palancas.js'
import { cumplimiento, type ConsultaReglas, type Termino } from './cumplimiento.js'

export interface Efecto { parte: string; nombre: string; antes: number; despues: number; bandaAntes: string; bandaDespues: string }
export interface PalancaPropuesta { id: string; palanca: string; de: string; a: string; quien: string[]; porque: string; efecto: Efecto[]; deudaAntes: number; deudaDespues: number; hechos: Record<string, string> }

export interface Plan { puenteMaximo: number; mesEquilibrio: string | null; cajaMinima: number; tirSocios: number | null; porAnio: { anio: number; ingresos: number; ebitda: number; fco: number; fcl: number }[]; coc: { libro: string; efectivoInvertido: number; coc: number | null }[] }

export interface Estrategia {
  caso: string; nombre: string; modalidades: Modalidad[]; relojes: Relojes; estructura: Estructura; nichos: Nicho[]
  terminos: { inicial: { enBanda: number; partes: number; fuera: string[] }; final: { enBanda: number; partes: number; fuera: string[] } }
  propuesta: { ajustes: Ajustes; palancas: PalancaPropuesta[]; razones: { palanca: string; quien: string[]; porque: string }[] }
  /** Si una entidad exenta paga servicios a una que traslada: la propuesta con el IVA no acreditable dentro del flujo. */
  sensibilidadIva: { anio: number; enBandaSin: number; enBandaCon: number; ebitdaUnidadesSin: number; ebitdaUnidadesCon: number; fcoRedSin: number; fcoRedCon: number } | null
  /** Quién sigue fuera de banda con la propuesta y por qué: lo que los términos no resuelven es decisión del laboratorio. */
  limites: { parte: string; nombre: string; equilibrio: number; banda: string; porque: string }[]
  plan: { inicial: Plan; propuesta: Plan }; cumplimiento: { version: string | null; terminos: Termino[] }
  redactadoPor: 'plantilla' | string
}

const nombreDe = (c: Caso, id: string) => c.partes.find((p) => p.id === id)?.nombre.replace(/\s*\(fictici[ao]s?\)/, '') ?? id
const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)
const banda = (c: Caso, x: number) => (x < c.politica.banda.min ? 'debajo' : x > c.politica.banda.max ? 'arriba' : 'en banda')
const dos = (x: number) => x.toFixed(2)

function plan(c: Caso, aj: Ajustes): Plan {
  const sim = simula(c, { ajustes: aj })
  const I = indicadores(sim)
  const serie = consolidado(sim)
  const anios = [...new Set(serie.map((f) => anioDe(f.mes)))]
  const porAnio = anios.map((anio) => {
    const y = serie.filter((f) => anioDe(f.mes) === anio)
    return { anio, ingresos: Math.round(y.reduce((a, f) => a + f.ingresos, 0)), ebitda: Math.round(y.reduce((a, f) => a + f.ebitda, 0)), fco: Math.round(y.reduce((a, f) => a + f.fco, 0)), fcl: Math.round(y.reduce((a, f) => a + f.fcl, 0)) }
  })
  const coc = c.libros.map((l) => {
    const filas = sim.finanzas.filter((f) => f.libro === l.id)
    const invertido = l.saldosIniciales.capitalSocial + filas.reduce((a, f) => a + f.aportaciones, 0)
    const fcl12 = filas.slice(-12).reduce((a, f) => a + f.fcl, 0)
    return { libro: l.id, efectivoInvertido: Math.round(invertido), coc: invertido > 0 ? fcl12 / invertido : null }
  })
  return { puenteMaximo: I.maxDeuda, mesEquilibrio: I.equilibrioMes, cajaMinima: I.minCaja, tirSocios: I.tirSociosAnual, porAnio, coc }
}

/** La razón en una frase, con las cifras del motor. Es la plantilla; un cerebro puede reescribirla si no cambia cifras. */
function razon(c: Caso, paso: Paso, efecto: Efecto[]): { porque: string; quien: string[]; hechos: Record<string, string> } {
  const movidos = efecto.filter((e) => e.bandaAntes !== e.bandaDespues || Math.abs(e.despues - e.antes) >= 0.05).sort((a, b) => Math.abs(b.despues - b.antes) - Math.abs(a.despues - a.antes))
  const quien = movidos.map((e) => e.parte)
  const principal = movidos[0]
  const de = formatea(paso.palanca, paso.de), a = formatea(paso.palanca, paso.a)
  const hechos: Record<string, string> = { de, a }
  if (paso.compensa) {
    const p = principal ?? efecto[0]!
    return { porque: `Compensa el paso anterior para que ${p.nombre} no quede peor: ${minuscula(paso.palanca.etiqueta)} de ${de} a ${a}.`, quien, hechos }
  }
  if (!principal) return { porque: `${paso.palanca.etiqueta} de ${de} a ${a} afina el equilibrio sin sacar a nadie de su banda.`, quien, hechos }
  hechos.antes = dos(principal.antes); hechos.despues = dos(principal.despues)
  const otros = movidos.slice(1, 3).map((e) => `${e.nombre} ${dos(e.antes)}→${dos(e.despues)}`)
  otros.forEach((o, i) => { hechos[`otro${i}`] = o })
  const porque = `${principal.nombre} recibía ${dos(principal.antes)} veces lo que aporta frente a su referencia (${principal.bandaAntes}); ${minuscula(paso.palanca.etiqueta)} de ${de} a ${a} lo deja en ${dos(principal.despues)}${otros.length ? `, y mueve a ${otros.join(' y a ')}` : ''}.`
  return { porque, quien, hechos }
}

function limites(c: Caso, eq: Record<string, number>, nPalancas: number): Estrategia['limites'] {
  return Object.entries(eq).filter(([, x]) => banda(c, x) !== 'en banda').map(([pid, x]) => {
    const p = c.partes.find((y) => y.id === pid)!
    const libro = c.libros.find((l) => l.id === p.libro)
    const porque = banda(c, x) === 'debajo'
      ? `${libro?.principal ? 'El libro principal' : `${libro?.nombre ?? 'Su libro'}`} no genera lo suficiente para pagar su aportación con los términos dentro de rango: es una decisión estructural (escala, costo o aportación), no de términos.`
      : `Recibe más de lo que aporta y bajarle más empeoraría a otra parte con las ${nPalancas} palancas disponibles: revisarlo en la mesa con todas las partes.`
    return { parte: pid, nombre: nombreDe(c, pid), equilibrio: x, banda: banda(c, x), porque }
  })
}

/** La propuesta con el IVA no acreditable dentro del flujo (si el caso tiene esa exposición y aún no lo incluye). */
function sensibilidadIva(c: Caso, ajustes: Ajustes, enBandaSin: number): Estrategia['sensibilidadIva'] {
  const exentas = new Set(c.entidades.filter((e) => e.iva === 'exento').map((e) => e.id))
  const expone = c.intercompania.some((i) => exentas.has(c.libros.find((l) => l.id === i.de)?.entidad ?? c.segmentos.find((s) => s.id === i.de)?.entidad ?? ''))
  if (!expone || c.politica.ivaEnFlujo === 1) return null
  const con = { ...ajustes, politica: { ...(ajustes.politica ?? {}), ivaEnFlujo: 1 } }
  const sin = simula(c, { ajustes }), sim = simula(c, { ajustes: con })
  const { min, max } = c.politica.banda
  const enBandaCon = lecturaPartes(sim).partes.filter((p) => p.equilibrio >= min && p.equilibrio <= max).length
  const anio = anioDe(c.corte) + 1
  const libros = new Set(c.libros.filter((l) => exentas.has(l.entidad)).map((l) => l.id))
  const ebitda = (s: typeof sim) => s.finanzas.filter((f) => libros.has(f.libro) && anioDe(f.mes) === anio).reduce((a, f) => a + f.ebitda, 0)
  const fco = (s: typeof sim) => consolidado(s).filter((f) => anioDe(f.mes) === anio).reduce((a, f) => a + f.fco, 0)
  return { anio, enBandaSin, enBandaCon, ebitdaUnidadesSin: Math.round(ebitda(sin)), ebitdaUnidadesCon: Math.round(ebitda(sim)), fcoRedSin: Math.round(fco(sin)), fcoRedCon: Math.round(fco(sim)) }
}

export function determina(c: Caso, reglas: ConsultaReglas | null = null): Estrategia {
  const base = simula(c, {})
  const r = busca(c)
  const palancas: PalancaPropuesta[] = r.pasos.map((paso) => {
    const efecto = Object.keys(paso.antes.eq).map((pid) => ({ parte: pid, nombre: nombreDe(c, pid), antes: paso.antes.eq[pid]!, despues: paso.despues.eq[pid]!, bandaAntes: banda(c, paso.antes.eq[pid]!), bandaDespues: banda(c, paso.despues.eq[pid]!) }))
    const x = razon(c, paso, efecto)
    return { id: paso.palanca.id, palanca: paso.palanca.etiqueta, de: formatea(paso.palanca, paso.de), a: formatea(paso.palanca, paso.a), quien: x.quien, porque: x.porque, efecto, deudaAntes: paso.antes.maxDeuda, deudaDespues: paso.despues.maxDeuda, hechos: x.hechos }
  })
  const ajustes = r.final.ajustes
  const final = simula(c, { ajustes })
  const pctPost: Record<string, number> = {}
  final.capTable.filas.forEach((f) => { pctPost[f.id] = f.pct * final.dilucion })
  return {
    caso: c.id, nombre: c.nombre, modalidades: modalidades(c, base), relojes: relojes(c, base), estructura: estructura(c, final, pctPost, base), nichos: nichos(c, base), sensibilidadIva: sensibilidadIva(c, ajustes, r.final.enBanda),
    terminos: { inicial: { enBanda: r.inicial.enBanda, partes: Object.keys(r.inicial.eq).length, fuera: r.inicial.fuera }, final: { enBanda: r.final.enBanda, partes: Object.keys(r.final.eq).length, fuera: r.final.fuera } },
    propuesta: { ajustes, palancas, razones: palancas.map((p) => ({ palanca: `${p.palanca}: ${p.de} → ${p.a}`, quien: p.quien, porque: p.porque })) },
    limites: limites(c, r.final.eq, palancasDe(c).length), plan: { inicial: plan(c, {}), propuesta: plan(c, ajustes) }, cumplimiento: cumplimiento(c, final, reglas), redactadoPor: 'plantilla',
  }
}

export const lecturaFinal = (c: Caso, e: Estrategia) => lecturaPartes(simula(c, { ajustes: e.propuesta.ajustes }))
