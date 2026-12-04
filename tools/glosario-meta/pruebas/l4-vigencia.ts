/**
 * L4 · vigencia. Cada entrada dice contra qué versión de la API y en qué fecha se verificó; lo deprecado, en retiro o
 * retirado lleva desde cuándo, su reemplazo (o «sin reemplazo» declarado) y la cita de Meta que lo dice. Así nadie
 * compara una métrica vieja con su reemplazo como si fueran la misma serie.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GLOSARIO, type Entrada } from '../dist/index.js'

const FECHA = /^\d{4}-\d{2}-\d{2}$/
const VERSION = /^v\d{2}\.\d$/

export function revisaVigencia(entradas: readonly Entrada[]): string[] {
  const ids = new Set(entradas.map((e) => e.id))
  const errores: string[] = []
  for (const e of entradas) {
    const v = e.vigencia
    if (!FECHA.test(e.definicion.consultado)) errores.push(`${e.id}: sin fecha de consulta`)
    if (e.clase !== 'negocio' && e.definicion.fuente === 'meta' && (v.versionApi === null || !VERSION.test(v.versionApi)) && !/página sin versión/i.test(e.notas ?? '')) errores.push(`${e.id}: sin versión de la API (o «página sin versión» en notas)`)
    if (v.estado === 'vigente') continue
    if (!v.desde) errores.push(`${e.id}: ${v.estado} sin «desde»`)
    if (!v.cita) errores.push(`${e.id}: ${v.estado} sin la cita de Meta que lo dice`)
    if (v.reemplazo === null ? !/sin reemplazo/i.test(e.notas ?? '') : !ids.has(v.reemplazo)) errores.push(`${e.id}: reemplazo ${v.reemplazo === null ? 'no declarado (ni «sin reemplazo» en notas)' : `«${v.reemplazo}» no existe en el glosario`}`)
  }
  return errores
}

test('L4: versión y fecha por entrada; lo deprecado con su reemplazo, su fecha y su cita', () => {
  const errores = revisaVigencia(GLOSARIO)
  assert.deepEqual(errores, [], errores.join('\n'))
  const viejas = GLOSARIO.filter((e) => e.vigencia.estado !== 'vigente')
  const conReemplazo = viejas.filter((e) => e.vigencia.reemplazo).length
  console.log(`L4: ${GLOSARIO.length} entradas con versión y fecha; ${viejas.length} no vigentes (${conReemplazo} con reemplazo, ${viejas.length - conReemplazo} sin reemplazo declarado), p. ej.: ${viejas.filter((e) => e.vigencia.reemplazo).slice(0, 4).map((e) => `${e.id} → ${e.vigencia.reemplazo}`).join(" · ")}`)
})

test('L4 (siembra): una deprecada sin reemplazo ni cita cae, y una sin versión también', () => {
  const vieja = GLOSARIO.find((e) => e.vigencia.estado !== 'vigente') ?? GLOSARIO[0]!
  const rota = { ...vieja, notas: '', vigencia: { ...vieja.vigencia, estado: 'deprecada' as const, reemplazo: null, cita: null } }
  const errores = revisaVigencia([rota])
  assert.ok(errores.some((x) => x.includes('sin la cita')) && errores.some((x) => x.includes('reemplazo')), errores.join(' | '))
  const deMeta = GLOSARIO.find((e) => e.definicion.fuente === 'meta')!
  assert.ok(revisaVigencia([{ ...deMeta, notas: '', vigencia: { ...deMeta.vigencia, versionApi: null } }]).some((x) => x.includes('sin versión')))
})
