/**
 * Agregar bien (L7): la regla de cada entrada aplicada a N filas (días, campañas, anuncios).
 *
 *  - Lo aditivo se suma; una fila sin el dato NO cuenta como cero: el resultado lleva cuántas filas faltaron
 *    (`huecos`) y `completa: false`. Si a todas les falta, el valor es `null`.
 *  - Una razón se recalcula con las SUMAS de sus componentes: nunca es el promedio de las razones de cada fila.
 *  - Lo no aditivo (alcance, frecuencia, únicos) y lo estimado solo lo da Meta en el nivel pedido: con una fila se usa;
 *    con varias, `null` y el motivo. No se suma ni se recalcula desde filas.
 *  - Una razón que Meta da hecha sin publicar sus componentes tampoco se recombina: con varias filas, `null`.
 *  - Una foto (seguidores) se suma entre entidades y se toma la última en el tiempo.
 *  - Un pico (`maximo`) es el valor más alto entre filas: no es la cifra del periodo y lo dice su nombre.
 *  - Tipos de resultado o ventanas de atribución distintos no se mezclan: `null` y el motivo.
 *  - Dividir entre cero da `null`.
 */
import { ejecuta } from './expresion.js'
import type { Entrada, Variable } from './tipos.js'

export type Fila = Readonly<Record<string, unknown>>

export interface Resultado {
  readonly id: string
  readonly valor: number | null
  readonly unidad: string
  /** Ninguna fila le faltó a ninguna variable. */
  readonly completa: boolean
  /** Filas a las que les faltó al menos una variable (no se tomaron como cero). */
  readonly huecos: number
  readonly filas: number
  /** Por qué el valor es `null` o está incompleto; `null` si salió entero. */
  readonly motivo: string | null
  /** `meta`: el valor que Meta ya calculó en ese nivel · `formula`: calculado con la fórmula del glosario. */
  readonly origen: 'meta' | 'formula' | 'ninguno'
}

export interface OpcionesAgrega {
  /** Tipo de resultado o de acción de una fila (por defecto, su clave `tipo`). */
  readonly tipoDe?: (f: Fila) => unknown
  /** Ventana de atribución de una fila (por defecto, su clave `ventana`). */
  readonly ventanaDe?: (f: Fila) => unknown
  /** Instante de una fila, para las fotos (por defecto `fecha`, `date_stop` o `end_time`). */
  readonly tiempoDe?: (f: Fila) => unknown
  /** Entidad de una fila, para las fotos (por defecto `entidad`). */
  readonly entidadDe?: (f: Fila) => unknown
}

/** Un número de Meta: llega como número o como cadena numérica (`"12.34"`). Vacío, `-` o ausente: `null`. */
export function numero(x: unknown): number | null {
  if (typeof x === 'number') return Number.isFinite(x) ? x : null
  if (typeof x !== 'string') return null
  const t = x.trim()
  if (t === '' || t === '-' || t === '--') return null
  const y = Number(t)
  return Number.isFinite(y) ? y : null
}

const distintos = (filas: readonly Fila[], f: (x: Fila) => unknown): string[] =>
  [...new Set(filas.map(f).filter((x) => x !== undefined && x !== null && x !== '').map(String))]

function nulo(e: Entrada, filas: number, motivo: string, huecos = 0): Resultado {
  return { id: e.id, valor: null, unidad: e.unidad, completa: false, huecos, filas, motivo, origen: 'ninguno' }
}

/** Suma una variable aditiva sin tomar los huecos como cero. */
export function suma(filas: readonly Fila[], nombre: string): { valor: number | null; huecos: number } {
  let total = 0
  let vistos = 0
  for (const f of filas) {
    const x = numero(f[nombre])
    if (x === null) continue
    total += x
    vistos++
  }
  return { valor: vistos ? total : null, huecos: filas.length - vistos }
}

/** La última foto de cada entidad, sumadas entre entidades. */
function foto(filas: readonly Fila[], nombre: string, o: Required<Pick<OpcionesAgrega, 'tiempoDe' | 'entidadDe'>>): { valor: number | null; motivo: string | null } {
  if (filas.length > 1 && filas.some((f) => o.tiempoDe(f) === undefined || o.tiempoDe(f) === null)) return { valor: null, motivo: 'es una foto y alguna fila no trae su fecha: no se sabe cuál es la última' }
  const ultima = new Map<string, Fila>()
  for (const f of filas) {
    const k = String(o.entidadDe(f) ?? '')
    const previa = ultima.get(k)
    if (!previa || String(o.tiempoDe(f)) >= String(o.tiempoDe(previa))) ultima.set(k, f)
  }
  const s = suma([...ultima.values()], nombre)
  return { valor: s.valor, motivo: s.huecos ? `${s.huecos} entidad(es) sin dato en su última foto` : null }
}

export function agregaEntrada(e: Entrada, filas: readonly Fila[], o: OpcionesAgrega = {}): Resultado {
  if (!e.formula) throw new Error(`«${e.id}» es una regla, no una cifra: no se agrega`)
  if (filas.length === 0) return nulo(e, 0, 'sin filas')
  const tipoDe = o.tipoDe ?? ((f: Fila) => f['tipo'])
  const ventanaDe = o.ventanaDe ?? ((f: Fila) => f['ventana'])
  if (e.dependencias.ventanaAtribucion) {
    const vs = distintos(filas, ventanaDe)
    if (vs.length > 1) return nulo(e, filas.length, `mezcla ventanas de atribución (${vs.join(', ')}): no se suman ni se comparan`)
  }
  if (e.dependencias.tipoAccion !== null) {
    const ts = distintos(filas, tipoDe)
    if (ts.length > 1) return nulo(e, filas.length, `mezcla tipos de resultado (${ts.join(', ')}): no se suman`)
  }
  // Con una sola fila, el valor que Meta ya calculó en ese nivel manda. Solo si `campoMeta` es la CIFRA de la entrada,
  // no uno de sus insumos (un costo por venta no es su `spend`).
  const esInsumo = e.formula.variables.some((x) => x.nombre === e.campoMeta) && !('v' in e.formula.expr && e.formula.expr.v === e.campoMeta)
  if (filas.length === 1 && e.campoMeta && !esInsumo) {
    const directo = numero(filas[0]![e.campoMeta])
    if (directo !== null) return { id: e.id, valor: directo, unidad: e.unidad, completa: true, huecos: 0, filas: 1, motivo: null, origen: 'meta' }
  }
  const vars: readonly Variable[] = e.formula.variables
  if (filas.length > 1 && (['no-aditiva-deduplicada', 'estimada-modelada', 'razon-sin-componentes'].includes(e.agregacion) || vars.some((x) => x.agregacion === 'no-aditiva'))) {
    return nulo(e, filas.length, e.agregacion === 'estimada-modelada'
      ? 'es estimada o modelada por Meta: se usa en el nivel en que Meta la da, no se recombina desde filas'
      : e.agregacion === 'razon-sin-componentes'
        ? 'es una razón que Meta da ya calculada sin publicar sus componentes: no se suma ni se promedia (pídela a Meta en el nivel)'
        : 'no es aditiva: Meta la deduplica en el nivel pedido; con varias filas no se suma ni se recalcula (pídela a Meta en ese nivel)')
  }
  const valores: Record<string, number | null> = {}
  let huecos = 0
  const motivos: string[] = []
  if (e.agregacion === 'maximo') {
    for (const x of vars) {
      const vs = filas.map((f) => numero(f[x.nombre])).filter((y): y is number => y !== null)
      valores[x.nombre] = vs.length ? Math.max(...vs) : null
      huecos = Math.max(huecos, filas.length - vs.length)
    }
    if (huecos) motivos.push(`${huecos} de ${filas.length} fila(s) sin dato: el pico es de las que sí lo traen`)
  } else if (e.agregacion === 'semiaditiva') {
    const tiempoDe = o.tiempoDe ?? ((f: Fila) => f['fecha'] ?? f['date_stop'] ?? f['end_time'])
    const entidadDe = o.entidadDe ?? ((f: Fila) => f['entidad'])
    for (const x of vars) {
      const r = foto(filas, x.nombre, { tiempoDe, entidadDe })
      valores[x.nombre] = r.valor
      if (r.motivo) motivos.push(r.motivo)
    }
  } else {
    const faltan = new Set<number>()
    for (const x of vars) {
      const s = suma(filas, x.nombre)
      valores[x.nombre] = s.valor
      filas.forEach((f, i) => { if (numero(f[x.nombre]) === null) faltan.add(i) })
    }
    huecos = faltan.size
    if (huecos) motivos.push(`${huecos} de ${filas.length} fila(s) sin dato: no se tomaron como cero`)
  }
  const valor = ejecuta(e.formula.expr, valores)
  if (valor === null) {
    const sin = vars.filter((x) => valores[x.nombre] === null).map((x) => x.nombre)
    return nulo(e, filas.length, sin.length ? `sin dato de ${sin.join(', ')}` : 'división entre cero', huecos)
  }
  return { id: e.id, valor, unidad: e.unidad, completa: motivos.length === 0, huecos, filas: filas.length, motivo: motivos.length ? motivos.join('; ') : null, origen: 'formula' }
}
