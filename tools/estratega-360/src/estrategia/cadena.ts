/**
 * La cadena de valor (spec 017, RF-59 a RF-67). Los eslabones son las partes que no están en la mesa: los aliados,
 * proveedores, especialistas y franquiciatarios que no negocian, y los futuros. De cada uno:
 * - lo que ganaría en otra parte: la entrevista con su fuente; si no, la referencia de mercado del catálogo FIRMADO de
 *   su giro, dicha como referencia; si no, desconocido;
 * - su piso (el valor más bajo de su palanca propia con el que recibe, a valor presente, lo mismo que en otra parte) y
 *   su techo (el más alto con el que la deuda puente no crece más de un 25 %), en el peor escenario que cuente;
 * - las marcas de cada opción: bajo su piso en un escenario, o piso desconocido.
 */
import { enLaMesa, entradaDe, type Ajustes, type Caso, type Parte } from '../caso.js'
import type { CatalogoRangos } from '../rangos.js'
import { simula } from '../motor/simula.js'
import { lecturaPartes, maxDeuda } from '../terminos/lectura.js'
import { ord } from '../motor/util.js'
import { conPalanca, formatea, palancasDe, valorDe, type Palanca } from './palancas.js'
import type { Marca } from './eleccion.js'
import type { OpcionEvaluada } from './escenarios.js'

/** Lo que ganaría al mes en otra parte, y el capital que tendría de vuelta al final de su ventana (0 si no pone). */
export interface AlternativaResuelta { mensual: number; capital: number; origen: 'entrevista' | 'catalogo'; fuente: string }
export interface Eslabon { id: string; nombre: string; tipo: Parte['tipo']; alternativa: AlternativaResuelta | null; palanca: Palanca | null }
export interface Limite { valor: number; escenario: string }
export interface PisoTecho {
  eslabon: string; palanca: string | null
  /** null: ni con el máximo del rango alcanza lo que ganaría en otra parte; 'desconocido': no se sabe ese dato */
  piso: Limite | null | 'desconocido'; techo: Limite | null
  viable: boolean | null; texto: string
}

const nombreDe = (p: Parte) => p.nombre.replace(/\s*\(fictici[ao]s?\)/, '')
/**
 * La palanca propia de un eslabón: de las que solo lo afectan a él fuera de la mesa, la primera en este orden. Las que
 * no están en la lista van al final: el sueldo de director de un franquiciatario lo paga su propia unidad, así que
 * subirlo le pasa el dinero de un bolsillo suyo a otro, y el factor de JV o el tope mensual no son su pago principal.
 */
const PRIORIDAD = ['rev-share', 'fee-mensual', 'fee-contable', 'fee-marketing', 'fee-ti', 'pct-ingresos', 'honorario-especialista', 'honorario-setup', 'comision-origen', 'regalia-unidad', 'participacion-virtual']
const rango = (tipo: string) => { const i = PRIORIDAD.indexOf(tipo); return i < 0 ? PRIORIDAD.length : i }

export function alternativaDe(c: Caso, p: Parte, rangos: CatalogoRangos | null): AlternativaResuelta | null {
  if (p.alternativa) return { mensual: p.alternativa.mensual, capital: 0, origen: 'entrevista', fuente: p.alternativa.fuente }
  // un socio que el caso declara fuera de la mesa no tiene referencia de mercado: su alternativa la trae la entrevista
  const ref = c.giro && rangos?.firma && p.tipo !== 'socio_interno' ? rangos.giros[c.giro]?.referencias?.[p.tipo] : undefined
  if (!ref) return null
  // la referencia va por hora de aporte; el capital que todavía no pone rinde la tasa sin riesgo y vuelve al final
  const tasa = ref.tasaCapital ?? 0, cuentaCapital = tasa > 0 && p.efectivo > 0, capital = cuentaCapital && aunNoInvierte(c, p) ? p.efectivo : 0
  const mx = (x: number) => x.toLocaleString('es-MX', { maximumFractionDigits: 2 })
  const sobreCapital = capital > 0 ? `, más ${mx(tasa * 100)} % anual sobre ${mx(capital)} de capital, que vuelve al final`
    : cuentaCapital ? `; su capital (${mx(p.efectivo)}) ya está invertido y no cuenta` : ''
  const cuenta = `${mx(ref.porHora)} por hora × ${mx(p.horasMes)} horas al mes${sobreCapital}`
  return { mensual: ref.porHora * p.horasMes + (capital * tasa) / 12, capital, origen: 'catalogo', fuente: `referencia de mercado del catálogo ${rangos!.version} (${cuenta}): ${ref.fuente} (${ref.fecha})` }
}

/**
 * Si el eslabón todavía no pone su dinero: entra, o abre su libro, después del corte. Quien ya lo metió no puede
 * llevárselo a CETES, así que a él no se le cuenta (decidido por el laboratorio el 2026-11-24).
 */
function aunNoInvierte(c: Caso, p: Parte): boolean {
  const libro = c.libros.find((l) => l.id === p.libro)
  return [p.desde, libro?.desde].some((mes) => mes !== undefined && mes > c.corte)
}

export function eslabonesDe(c: Caso, rangos: CatalogoRangos | null): Eslabon[] {
  const mesa = new Set(c.partes.filter(enLaMesa).map((p) => p.id))
  const palancas = palancasDe(c, rangos)
  return c.partes.filter((p) => !mesa.has(p.id)).map((p) => {
    const propias = palancas.filter((x) => { const fuera = x.afecta.filter((id) => !mesa.has(id)); return fuera.length === 1 && fuera[0] === p.id })
    const palanca = propias.sort((a, b) => rango(a.tipo) - rango(b.tipo))[0] ?? null
    return { id: p.id, nombre: nombreDe(p), tipo: p.tipo, alternativa: alternativaDe(c, p, rangos), palanca }
  })
}

/**
 * Valor presente de lo que ganaría en otra parte mientras participa, con la misma tasa y ventana que la lectura: lo de
 * cada mes, y el capital de vuelta en el último mes de su ventana.
 */
export function vpAlternativa(c: Caso, p: Parte, alt: Pick<AlternativaResuelta, 'mensual' | 'capital'>): number {
  const tasaMes = Math.pow(1 + c.politica.wacc, 1 / 12) - 1
  const t0 = ord(c.corte) + 1
  const entrada = entradaDe(c, p)
  const desde = Math.max(t0, entrada ? ord(entrada) : t0), hasta = Math.min(ord(c.fin), p.hasta ? ord(p.hasta) - 1 : ord(c.fin))
  if (desde > hasta) return 0
  let vp = 0
  for (let i = desde; i <= hasta; i++) vp += alt.mensual / Math.pow(1 + tasaMes, i - t0)
  return vp + alt.capital / Math.pow(1 + tasaMes, hasta - t0)
}

/** Si el eslabón se va en ese escenario (un choque `sale-aliado`): ahí su piso no aplica, su salida ES el choque. */
const seVaEn = (c: Caso, eslabon: string, escenario: string) => (c.escenarios[escenario]?.choques ?? []).some((x) => x.tipo === 'sale-aliado' && x.parte === eslabon)

/** RF-65 y RF-67: las marcas de cada opción, por eslabón y escenario. */
export function marcasDe(c: Caso, tabla: readonly OpcionEvaluada[], rangos: CatalogoRangos | null): Record<string, Marca[]> {
  const out: Record<string, Marca[]> = {}
  for (const e of eslabonesDe(c, rangos)) {
    const p = c.partes.find((x) => x.id === e.id)!
    const vpAlt = e.alternativa ? vpAlternativa(c, p, e.alternativa) : null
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

/** Las palancas que paga el eslabón: subirlas le baja el margen, así que su piso es el valor más ALTO que acepta. */
const PAGA: readonly string[] = ['regalia-unidad', 'regalia-red']

/**
 * RF-62 a RF-64: piso y techo de un eslabón sobre unas opciones, en los escenarios que cuentan. Los dos son de margen
 * (spec 017, glosario): en una palanca que cobra, el piso es su valor más bajo y el techo el más alto; en una que paga
 * (una regalía), al revés.
 */
export function pisoYTecho(c: Caso, ajustes: Ajustes, e: Eslabon, escenarios: readonly string[]): PisoTecho {
  const base = { eslabon: e.id, palanca: e.palanca?.id ?? null }
  if (!e.palanca) return { ...base, piso: e.alternativa ? null : 'desconocido', techo: null, viable: null, texto: `${e.nombre}: no tiene una palanca propia; su margen no se mueve sin mover a otros` }
  const pl = e.palanca, p = c.partes.find((x) => x.id === e.id)!, paga = PAGA.includes(pl.tipo)
  /** si el valor `a` de la palanca le deja más margen que `b` */
  const masMargen = (a: number, b: number) => (paga ? a < b - 1e-12 : a > b + 1e-12)
  const corre = (v: number, esc: string) => simula(c, { escenario: esc, ajustes: conPalanca(c, ajustes, pl, v), movimientos: false })
  const cuentan = escenarios.filter((esc) => !seVaEn(c, e.id, esc))
  // techo: el margen más alto con el que la deuda puente no crece más de un 25 %; manda el escenario más estricto
  let techo: Limite | null = null
  for (const esc of cuentan) {
    const limite = maxDeuda(corre(valorDe(pl, ajustes), esc)) * 1.25 + 1
    const v = biseca(pl.min, pl.max, (x) => maxDeuda(corre(x, esc)) <= limite, paga)
    if (v !== null && (!techo || masMargen(techo.valor, v))) techo = { valor: v, escenario: esc }
  }
  if (!e.alternativa) return { ...base, piso: 'desconocido', techo, viable: null, texto: `${e.nombre}: su piso es desconocido; nada que dependa de él se recomienda` }
  // piso: el margen más bajo con el que recibe lo que ganaría en otra parte; manda el escenario que más le pide
  const vpAlt = vpAlternativa(c, p, e.alternativa)
  let piso: Limite | null = { valor: paga ? pl.max : pl.min, escenario: cuentan[0] ?? escenarios[0]! }, sinPiso: string | null = null
  for (const esc of cuentan) {
    const v = biseca(pl.min, pl.max, (x) => (lecturaPartes(corre(x, esc)).partes.find((y) => y.id === e.id)?.vpRecibe ?? 0) >= vpAlt, !paga)
    if (v === null) { sinPiso = esc; break }
    if (masMargen(v, piso!.valor)) piso = { valor: v, escenario: esc }
  }
  if (sinPiso) return { ...base, piso: null, techo, viable: false, texto: `${e.nombre}: ni con ${paga ? 'el mínimo' : 'el máximo'} de su rango gana en ${sinPiso} lo que ganaría en otra parte; la cadena no es viable como está diseñada` }
  const viable = techo !== null && !masMargen(piso!.valor, techo.valor)
  const [bajo, alto] = paga ? [`${formatea(pl, techo?.valor ?? 0)} (techo de su margen, ${techo?.escenario})`, `${formatea(pl, piso!.valor)} (piso de su margen, ${piso!.escenario})`]
    : [`${formatea(pl, piso!.valor)} (piso, ${piso!.escenario})`, `${formatea(pl, techo?.valor ?? 0)} (techo, ${techo?.escenario})`]
  return {
    ...base, piso, techo, viable,
    texto: viable ? `${e.nombre}: su ${pl.etiqueta.toLowerCase()} puede ir de ${bajo} a ${alto}; hoy es ${formatea(pl, valorDe(pl, ajustes))}`
      : `${e.nombre}: su piso (${formatea(pl, piso!.valor)}, ${piso!.escenario}) pide más margen que su techo (${techo ? `${formatea(pl, techo.valor)}, ${techo.escenario}` : 'ninguno'}); la cadena no es viable como está diseñada`,
  }
}
