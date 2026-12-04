/**
 * L6 · anti auto-sello. La revisión ciega la hizo otro modelo (el de `fuentes/revision-ciega.json`, distinto del de
 * los extractores) sin ver sus notas: solo el glosario y las URLs. Cada discrepancia queda resuelta, cero abiertas:
 *   - corregida: la entrada CAMBIÓ como dice `verifica` (se comprueba contra el glosario de hoy, no contra la palabra);
 *   - bajada: la entrada es `no-verificada`;
 *   - rechazada: con su cita (o la constatación de una ausencia), y la cita está literal en el registro de L2.
 * La siembra reabre una discrepancia y deshace una corrección, y exige que se note.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GLOSARIO, formulaTexto, type Entrada } from '../dist/index.js'
import { json } from './_comun.ts'

interface Verifica { readonly campo: string; readonly valor: unknown }
interface Discrepancia { readonly n: number; readonly id: string; readonly resolucion: string; readonly como: string; readonly verifica: readonly Verifica[]; readonly citaRechazo?: { readonly url: string; readonly cita: string | null } }
interface Revision { readonly modelo: string; readonly discrepancias: readonly Discrepancia[] }
interface Registro { readonly paginas: Record<string, { readonly citas: readonly { readonly texto: string; readonly encontrada: boolean }[] }> }

const MODELO_EXTRACTORES = 'claude-opus-5-5'

function campo(e: Entrada, ruta: string): unknown {
  if (ruta === 'formula') return formulaTexto(e)
  return ruta.split('.').reduce<unknown>((x, k) => (x && typeof x === 'object' ? (x as Record<string, unknown>)[k] : undefined), e)
}

export function revisaRevision(r: Revision, entradas: readonly Entrada[], registro: Registro): string[] {
  const errores: string[] = []
  if (!r.modelo || r.modelo === MODELO_EXTRACTORES) errores.push(`el revisor (${r.modelo}) no es otro modelo que el de los extractores`)
  const porId = new Map(entradas.map((e) => [e.id, e]))
  for (const d of r.discrepancias) {
    const e = porId.get(d.id)
    if (!e) { errores.push(`#${d.n} ${d.id}: la entrada no existe`); continue }
    if (!['corregida', 'bajada', 'rechazada'].includes(d.resolucion)) errores.push(`#${d.n} ${d.id}: abierta (${d.resolucion})`)
    if (!d.como?.trim()) errores.push(`#${d.n} ${d.id}: sin explicación de la resolución`)
    if (d.resolucion === 'bajada' && e.clase !== 'no-verificada') errores.push(`#${d.n} ${d.id}: bajada pero sigue «${e.clase}»`)
    if (d.resolucion === 'rechazada') {
      const c = d.citaRechazo
      if (!c?.url) errores.push(`#${d.n} ${d.id}: rechazada sin cita`)
      else if (c.cita && !registro.paginas[c.url]?.citas.some((x) => x.encontrada && x.texto.includes(c.cita!))) errores.push(`#${d.n} ${d.id}: la cita del rechazo no está verificada en ${c.url}`)
    }
    for (const v of d.verifica) {
      const contiene = v.campo.endsWith('~')
      const real = campo(e, contiene ? v.campo.slice(0, -1) : v.campo)
      const ok = contiene ? typeof real === 'string' && real.includes(String(v.valor)) : JSON.stringify(real ?? null) === JSON.stringify(v.valor)
      if (!ok) errores.push(`#${d.n} ${d.id}: ${v.campo} es ${JSON.stringify(real)}, la resolución dice ${JSON.stringify(v.valor)}`)
    }
  }
  return errores
}

test('L6: cada discrepancia de la revisión ciega está resuelta y la corrección está en el glosario', () => {
  const r = json<Revision>('fuentes/revision-ciega.json')
  const errores = revisaRevision(r, GLOSARIO, json<Registro>('fuentes/citas.json'))
  assert.deepEqual(errores, [], errores.join('\n'))
  const cuenta = (x: string) => r.discrepancias.filter((d) => d.resolucion === x).length
  console.log(`L6: revisor ${r.modelo} · ${r.discrepancias.length} discrepancias · ${cuenta('corregida')} corregidas · ${cuenta('bajada')} bajadas a no-verificada · ${cuenta('rechazada')} rechazadas con cita · 0 abiertas`)
})

test('L6 (siembra): una discrepancia abierta y una corrección deshecha caen', () => {
  const r = json<Revision>('fuentes/revision-ciega.json')
  const registro = json<Registro>('fuentes/citas.json')
  const abierta = { ...r, discrepancias: [{ ...r.discrepancias[0]!, resolucion: 'pendiente' }] }
  assert.ok(revisaRevision(abierta, GLOSARIO, registro).some((x) => x.includes('abierta')))
  const d = r.discrepancias.find((x) => x.verifica.some((v) => v.campo === 'agregacion'))!
  const deshecha = GLOSARIO.map((e) => (e.id === d.id ? { ...e, agregacion: 'razon-de-sumas' as const } : e))
  assert.ok(revisaRevision({ ...r, discrepancias: [d] }, deshecha, registro).length > 0)
  assert.ok(revisaRevision({ ...r, modelo: MODELO_EXTRACTORES }, GLOSARIO, registro).some((x) => x.includes('no es otro modelo')))
})
