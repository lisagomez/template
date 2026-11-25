/**
 * La cadena de valor (spec 017, RF-59 a RF-67). Los eslabones son las partes que no están en la mesa: los aliados,
 * proveedores, especialistas y franquiciatarios que no negocian, y los futuros. De cada uno:
 * - lo que ganaría en otra parte: la entrevista con su fuente; si no, la referencia de mercado del catálogo FIRMADO de
 *   su giro, dicha como referencia; si no, desconocido;
 * - su piso (el valor más bajo de su palanca propia con el que recibe, a valor presente, lo mismo que en otra parte) y
 *   su techo (el más alto con el que la deuda puente no crece más de un 25 %), en el peor escenario que cuente;
 * - las marcas de cada opción: bajo su piso en un escenario, o piso desconocido.
 */
import { enLaMesa, type Ajustes, type Caso, type Parte } from '../caso.js'
import type { CatalogoRangos } from '../rangos.js'
import { simula } from '../motor/simula.js'
import { lecturaPartes, maxDeuda } from '../terminos/lectura.js'
import { ord } from '../motor/util.js'
import { conPalanca, formatea, palancasDe, valorDe, type Palanca } from './palancas.js'
import type { Marca } from './eleccion.js'
import type { OpcionEvaluada } from './escenarios.js'

export interface AlternativaResuelta { mensual: number; origen: 'entrevista' | 'catalogo'; fuente: string }
export interface Eslabon { id: string; nombre: string; tipo: Parte['tipo']; alternativa: AlternativaResuelta | null; palanca: Palanca | null }
export interface Limite { valor: number; escenario: string }
export interface PisoTecho {
  eslabon: string; palanca: string | null
  /** null: ni con el máximo del rango alcanza lo que ganaría en otra parte; 'desconocido': no se sabe ese dato */
  piso: Limite | null | 'desconocido'; techo: Limite | null
  viable: boolean | null; texto: string
}

const nombreDe = (p: Parte) => p.nombre.replace(/\s*\(fictici[ao]s?\)/, '')
/** Las palancas cuyo único afectado fuera de la mesa es este eslabón (las de los socios no cuentan). */
const PRIORIDAD = ['rev-share', 'fee-mensual', 'pct-ingresos', 'honorario-especialista', 'honorario-setup', 'comision-origen', 'regalia-unidad', 'participacion-virtual']

export function alternativaDe(c: Caso, p: Parte, rangos: CatalogoRangos | null): AlternativaResuelta | null {
  if (p.alternativa) return { mensual: p.alternativa.mensual, origen: 'entrevista', fuente: p.alternativa.fuente }
  // un socio que el caso declara fuera de la mesa no tiene referencia de mercado: su alternativa la trae la entrevista
  const ref = c.giro && rangos?.firma && p.tipo !== 'socio_interno' ? rangos.giros[c.giro]?.referencias?.[p.tipo] : undefined
  return ref ? { mensual: ref.mensual, origen: 'catalogo', fuente: `referencia de mercado del catálogo ${rangos!.version}: ${ref.fuente} (${ref.fecha})` } : null
}

export function eslabonesDe(c: Caso, rangos: CatalogoRangos | null): Eslabon[] {
  const mesa = new Set(c.partes.filter(enLaMesa).map((p) => p.id))
  const palancas = palancasDe(c, rangos)
  return c.partes.filter((p) => !mesa.has(p.id)).map((p) => {
    const propias = palancas.filter((x) => { const fuera = x.afecta.filter((id) => !mesa.has(id)); return fuera.length === 1 && fuera[0] === p.id })
    const palanca = propias.sort((a, b) => PRIORIDAD.indexOf(a.tipo) - PRIORIDAD.indexOf(b.tipo))[0] ?? null
    return { id: p.id, nombre: nombreDe(p), tipo: p.tipo, alternativa: alternativaDe(c, p, rangos), palanca }
  })
}

/** Valor presente de lo que ganaría en otra parte mientras participa, con la misma tasa y ventana que la lectura. */
export function vpAlternativa(c: Caso, p: Parte, mensual: number): number {
  const tasaMes = Math.pow(1 + c.politica.wacc, 1 / 12) - 1
  const t0 = ord(c.corte) + 1
  const desde = Math.max(t0, p.desde ? ord(p.desde) : t0), hasta = Math.min(ord(c.fin), p.hasta ? ord(p.hasta) - 1 : ord(c.fin))
  let vp = 0
  for (let i = desde; i <= hasta; i++) vp += mensual / Math.pow(1 + tasaMes, i - t0)
  return vp
}

/** Si el eslabón se va en ese escenario (un choque `sale-aliado`): ahí su piso no aplica, su salida ES el choque. */
const seVaEn = (c: Caso, eslabon: string, escenario: string) => (c.escenarios[escenario]?.choques ?? []).some((x) => x.tipo === 'sale-aliado' && x.parte === eslabon)

/** RF-65 y RF-67: las marcas de cada opción, por eslabón y escenario. */
export function marcasDe(c: Caso, tabla: readonly OpcionEvaluada[], rangos: CatalogoRangos | null): Record<string, Marca[]> {
  const out: Record<string, Marca[]> = {}
  for (const e of eslabonesDe(c, rangos)) {
    const p = c.partes.find((x) => x.id === e.id)!
    const vpAlt = e.alternativa ? vpAlternativa(c, p, e.alternativa.mensual) : null
    for (const o of tabla) {
      if (o.porEscenario.every((x) => (x.vpRecibe[e.id] ?? 0) <= 0)) continue // no depende de él: no recibe nada en ningún escenario
      const marca = (m: Marca) => { (out[o.id] ??= []).push(m) }
      if (vpAlt === null) { marca({ eslabon: e.id, escenario: null, motivo: 'piso-desconocido', texto: `${e.nombre}: no se sabe lo que ganaría en otra parte, así que su piso es desconocido` }); continue }
      for (const x of o.porEscenario) {
        if (seVaEn(c, e.id, x.escenario) || (x.vpRecibe[e.id] ?? 0) >= vpAlt) continue
        marca({ eslabon: e.id, escenario: x.escenario, motivo: 'bajo-piso', texto: `${e.nombre} queda debajo de su piso en ${x.escenario}: recibe ${Math.round(x.vpRecibe[e.id] ?? 0).toLocaleString('es-MX')} contra ${Math.round(vpAlt).toLocaleString('es-MX')} en otra parte (valor presente)` })
      }
    }
  }
  return out
}

const ITER = 7
/** El valor más bajo (o más alto) de [a, b] que cumple `ok`, suponiendo que cumple de un lado y no del otro. */
function biseca(a: number, b: number, ok: (v: number) => boolean, buscaMin: boolean): number | null {
  if (buscaMin ? !ok(b) : !ok(a)) return null
  if (buscaMin ? ok(a) : ok(b)) return buscaMin ? a : b
  let lo = a, hi = b
  for (let i = 0; i < ITER; i++) { const m = (lo + hi) / 2; if (ok(m) === buscaMin) hi = m; else lo = m }
  return buscaMin ? hi : lo
}

/** RF-62 a RF-64: piso y techo de un eslabón sobre unas opciones, en los escenarios que cuentan. */
export function pisoYTecho(c: Caso, ajustes: Ajustes, e: Eslabon, escenarios: readonly string[]): PisoTecho {
  const base = { eslabon: e.id, palanca: e.palanca?.id ?? null }
  if (!e.palanca) return { ...base, piso: e.alternativa ? null : 'desconocido', techo: null, viable: null, texto: `${e.nombre}: no tiene una palanca propia; su margen no se mueve sin mover a otros` }
  const pl = e.palanca, p = c.partes.find((x) => x.id === e.id)!
  const corre = (v: number, esc: string) => simula(c, { escenario: esc, ajustes: conPalanca(c, ajustes, pl, v) })
  const cuentan = escenarios.filter((esc) => !seVaEn(c, e.id, esc))
  let techo: Limite | null = null
  for (const esc of cuentan) {
    const limite = maxDeuda(corre(valorDe(pl, ajustes), esc)) * 1.25 + 1
    const v = biseca(pl.min, pl.max, (x) => maxDeuda(corre(x, esc)) <= limite, false)
    if (v !== null && (!techo || v < techo.valor)) techo = { valor: v, escenario: esc }
  }
  if (!e.alternativa) return { ...base, piso: 'desconocido', techo, viable: null, texto: `${e.nombre}: su piso es desconocido; nada que dependa de él se recomienda` }
  const vpAlt = vpAlternativa(c, p, e.alternativa.mensual)
  let piso: Limite | null = { valor: pl.min, escenario: cuentan[0] ?? escenarios[0]! }, sinPiso: string | null = null
  for (const esc of cuentan) {
    const v = biseca(pl.min, pl.max, (x) => (lecturaPartes(corre(x, esc)).partes.find((y) => y.id === e.id)?.vpRecibe ?? 0) >= vpAlt, true)
    if (v === null) { sinPiso = esc; break }
    if (v > piso!.valor) piso = { valor: v, escenario: esc }
  }
  if (sinPiso) return { ...base, piso: null, techo, viable: false, texto: `${e.nombre}: ni con el máximo de su rango gana en ${sinPiso} lo que ganaría en otra parte; la cadena no es viable como está diseñada` }
  const viable = techo !== null && piso!.valor <= techo.valor + 1e-12
  return {
    ...base, piso, techo, viable,
    texto: viable ? `${e.nombre}: su ${pl.etiqueta.toLowerCase()} puede ir de ${formatea(pl, piso!.valor)} (piso, ${piso!.escenario}) a ${formatea(pl, techo!.valor)} (techo, ${techo!.escenario}); hoy es ${formatea(pl, valorDe(pl, ajustes))}`
      : `${e.nombre}: su piso (${formatea(pl, piso!.valor)}, ${piso!.escenario}) queda arriba de su techo (${techo ? `${formatea(pl, techo.valor)}, ${techo.escenario}` : 'ninguno'}); la cadena no es viable como está diseñada`,
  }
}
