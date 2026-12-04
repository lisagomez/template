/**
 * L2 · cita o no entra. Toda entrada lleva URL, fecha y cita; la clase dice de dónde sale y la URL tiene que ser de
 * ese lugar (una entrada `meta` cita developers.facebook.com; `centro-de-ayuda`, facebook.com/business/help; una de
 * `negocio` nunca cita a Meta como fuente de su fórmula). Y cada cita está LITERAL en su página: lo comprobó
 * `scripts/verifica-citas.mjs` bajando la página (registro en `fuentes/citas.json`), no la palabra del extractor.
 * Nunca se atribuye a Meta lo que Meta no dice: si Meta no escribe la fórmula, la entrada es derivada (con su
 * derivación) o no verificada.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GLOSARIO, type Entrada, type Cita } from '../dist/index.js'
import { json } from './_comun.ts'

interface Registro { readonly paginas: Record<string, { readonly citas: readonly { readonly texto: string; readonly encontrada: boolean }[] }> }

const host = (u: string): string => { try { return new URL(u).hostname } catch { return '' } }
const deMeta = (u: string) => host(u) === 'developers.facebook.com'
const deAyuda = (u: string) => /(^|\.)facebook\.com$/.test(host(u)) && !deMeta(u) && new URL(u).pathname.startsWith('/business/help')

export function revisaCitas(entradas: readonly Entrada[], registro: Registro): string[] {
  const errores: string[] = []
  const verificada = (c: Cita) => registro.paginas[c.url]?.citas.some((x) => x.texto === c.texto && x.encontrada) ?? false
  for (const e of entradas) {
    const d = e.definicion
    if (!d.texto.trim() || !/^https:\/\//.test(d.url) || !/^\d{4}-\d{2}-\d{2}$/.test(d.consultado)) { errores.push(`${e.id}: definición sin cita, URL o fecha`); continue }
    for (const [que, c] of [['definición', d], ['fórmula', e.formula?.cita], ['agregación', e.agregacionCita], ['vigencia', e.vigencia.cita]] as const) {
      if (c && !verificada(c)) errores.push(`${e.id}: la cita de ${que} no está literal en ${c.url} (o no se verificó)`)
      if (c && c.fuente === 'meta' && !deMeta(c.url)) errores.push(`${e.id}: cita de ${que} marcada «meta» pero la URL no es de developers.facebook.com`)
      if (c && c.fuente === 'centro-de-ayuda' && !deAyuda(c.url)) errores.push(`${e.id}: cita de ${que} marcada «centro-de-ayuda» con URL ajena`)
    }
    if (e.clase === 'meta' && (d.fuente !== 'meta' || !deMeta(d.url))) errores.push(`${e.id}: clase meta sin definición de developers.facebook.com`)
    if (e.clase === 'meta' && e.formula && e.formula.cita === null && e.formula.variables.length > 1 && !e.campoMeta) errores.push(`${e.id}: clase meta con una fórmula que Meta no escribe ni devuelve: es derivada`)
    if (e.clase === 'centro-de-ayuda' && ![d, e.formula?.cita].some((c) => c && c.fuente === 'centro-de-ayuda')) errores.push(`${e.id}: clase centro-de-ayuda sin cita del Centro de ayuda`)
    if (e.clase === 'derivada' && e.tipo === 'metrica' && !e.formula?.derivacion?.trim()) errores.push(`${e.id}: derivada sin su derivación`)
    if (e.tipo === 'regla' && !e.regla?.trim()) errores.push(`${e.id}: regla sin su enunciado`)
    if (e.clase === 'negocio' && (deMeta(d.url) || deAyuda(d.url))) errores.push(`${e.id}: de negocio pero cita a Meta como fuente`)
    if (e.clase === 'negocio' && d.fuente === 'meta') errores.push(`${e.id}: negocio con la definición atribuida a Meta`)
  }
  return errores
}

test('L2: toda entrada citada, de la fuente que dice su clase, y cada cita literal en su página', () => {
  const registro = json<Registro>('fuentes/citas.json')
  const errores = revisaCitas(GLOSARIO, registro)
  assert.deepEqual(errores, [], errores.join('\n'))
  const citas = Object.values(registro.paginas).reduce((s, p) => s + p.citas.length, 0)
  console.log(`L2: ${GLOSARIO.length} entradas · ${Object.keys(registro.paginas).length} páginas · ${citas} citas literales verificadas`)
})

test('L2 (siembra): una cita retocada, una de blog atribuida a Meta y una derivada sin derivación caen', () => {
  const registro = json<Registro>('fuentes/citas.json')
  const meta = GLOSARIO.find((e) => e.clase === 'meta')!
  const retocada = { ...meta, definicion: { ...meta.definicion, texto: `${meta.definicion.texto} (retocada)` } }
  assert.ok(revisaCitas([retocada], registro).some((x) => x.includes('no está literal')))
  const blog = { ...meta, definicion: { ...meta.definicion, url: 'https://blog.ejemplo.com/que-es-el-cpm' } }
  assert.ok(revisaCitas([blog], registro).some((x) => x.includes('no es de developers.facebook.com') || x.includes('clase meta sin definición')))
  const derivada = GLOSARIO.find((e) => e.clase === 'derivada')!
  assert.ok(revisaCitas([{ ...derivada, formula: { ...derivada.formula!, derivacion: '' } }], registro).some((x) => x.includes('sin su derivación')))
})
