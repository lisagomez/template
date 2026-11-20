/**
 * El cerebro de lenguaje, inyectado y opcional: solo REESCRIBE la razón de una palanca para que se lea mejor. No
 * decide palancas, no mueve términos y no pone cifras: toda cifra de su texto tiene que estar entre los hechos que el
 * motor le pasa; si inventa una, se descarta su texto y queda la plantilla. Sin cerebro, la estrategia es la misma.
 */
import type { Estrategia } from './determina.js'

export interface PeticionRedaccion { palanca: string; plantilla: string; hechos: Record<string, string> }
export interface Redactor { readonly id: string; redacta(p: PeticionRedaccion): Promise<string> }

const numeros = (t: string): string[] => (t.match(/\d[\d.,]*/g) ?? []).map((x) => x.replace(/[.,]$/, ''))

/** Toda cifra del texto propuesto aparece en la plantilla o en los hechos del motor. */
export function cifrasRespaldadas(texto: string, p: PeticionRedaccion): boolean {
  const permitidas = new Set([...numeros(p.plantilla), ...Object.values(p.hechos).flatMap(numeros)])
  return numeros(texto).every((n) => permitidas.has(n))
}

export async function redacta(e: Estrategia, r: Redactor): Promise<{ estrategia: Estrategia; rechazadas: string[] }> {
  const rechazadas: string[] = []
  const palancas = []
  for (const p of e.propuesta.palancas) {
    const pet = { palanca: `${p.palanca}: ${p.de} → ${p.a}`, plantilla: p.porque, hechos: p.hechos }
    let texto = p.porque
    try {
      const propuesto = (await r.redacta(pet)).trim()
      if (propuesto && propuesto.length <= 400 && cifrasRespaldadas(propuesto, pet)) texto = propuesto
      else rechazadas.push(p.id)
    } catch { rechazadas.push(p.id) }
    palancas.push({ ...p, porque: texto })
  }
  const razones = palancas.map((p) => ({ palanca: `${p.palanca}: ${p.de} → ${p.a}`, quien: p.quien, porque: p.porque }))
  return { estrategia: { ...e, propuesta: { ...e.propuesta, palancas, razones }, redactadoPor: r.id }, rechazadas }
}
