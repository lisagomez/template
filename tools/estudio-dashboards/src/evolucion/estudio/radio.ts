/**
 * El radio de impacto de una cápsula del Estudio (spec 022, RF-4): qué mueve antes de que nadie la apruebe.
 *
 *   métricas  las que cambia (los `de` de sus pasos)
 *   tableros  los del cliente que usan alguna de ellas, en cualquier versión que se le dé
 *   procesos  las alertas del cliente sobre alguna de ellas
 *   vueltas   las de su historia donde la cápsula dispara
 *
 * Se calcula con lo que el Supervisor lee de su lado; el número que diga el Ejecutor no cuenta.
 */
import { planEsquema } from '../../agente/plan.js'
import type { Catalogo } from '../../catalogo.js'
import type { Capsula, Gene } from '../nucleo/esquemas.js'
import type { Conteos } from '../nucleo/estrategia.js'
import type { Vuelta } from '../nucleo/libro.js'
import { aplicaCapsula, metricasTocadas } from './aplica.js'

export interface Radio {
  readonly metricas: readonly string[]
  readonly tableros: readonly string[]
  readonly procesos: readonly string[]
  /** Las huellas de las vueltas donde dispara. */
  readonly vueltas: readonly string[]
}

export interface EntradaRadio {
  readonly historia: readonly Vuelta[]
  readonly tableros: readonly { readonly id: string; readonly tablero: unknown }[]
  readonly alertas: readonly { readonly id: string; readonly metrica: string }[]
  readonly cat: Catalogo
}

/** Las métricas que nombra un tablero (cualquier `metrica` o `metricas`, a cualquier profundidad). */
export function metricasDe(v: unknown, fuera = new Set<string>()): Set<string> {
  if (Array.isArray(v)) for (const x of v) metricasDe(x, fuera)
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      if (k === 'metrica' && typeof x === 'string') {
        fuera.add(x)
      } else if (k === 'metricas' && Array.isArray(x)) {
        for (const y of x) if (typeof y === 'string') fuera.add(y)
      } else {
        metricasDe(x, fuera)
      }
    }
  }
  return fuera
}

/** Las vueltas de la historia donde la cápsula cambia el plan. Una vuelta con un plan ilegible cuenta: no se sabe. */
export function vueltasQueDispara(c: Capsula, gene: Gene, historia: readonly Vuelta[], cat: Catalogo): string[] {
  return historia.filter((v) => {
    const p = planEsquema.safeParse(v.salida)
    return !p.success || aplicaCapsula(p.data, v.instruccion, c, gene, cat).dispara
  }).map((v) => v.huella)
}

export function radioDe(c: Capsula, gene: Gene, e: EntradaRadio): Radio {
  const metricas = metricasTocadas(c, gene)
  return {
    metricas,
    tableros: e.tableros.filter((t) => metricas.some((m) => metricasDe(t.tablero).has(m))).map((t) => t.id),
    procesos: e.alertas.filter((a) => metricas.includes(a.metrica)).map((a) => a.id),
    vueltas: vueltasQueDispara(c, gene, e.historia, e.cat),
  }
}

export const conteosDe = (r: Radio): Conteos => ({ metricas: r.metricas.length, tableros: r.tableros.length, procesos: r.procesos.length, vueltas: r.vueltas.length })
