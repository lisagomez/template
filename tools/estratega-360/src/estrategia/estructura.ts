/**
 * La estructura del caso: libros (quién reporta qué), entidades con su figura y su IVA, flujos intercompañía con su
 * base y su eliminación al consolidar, y quién tiene 25 % o más (beneficiario controlador). Las alertas salen de
 * reglas del método, no de intuición.
 */
import type { Caso } from '../caso.js'
import type { Simulacion } from '../motor/tipos.js'
import { consolida } from '../metodo/libro.js'
import { anioDe } from '../motor/util.js'

export interface Flujo { id: string; concepto: string; de: string; a: string; base: string; pct: number; monto: number; anual: number; seElimina: boolean; restringido: boolean }
export interface Alerta { id: string; texto: string; dictamen: 'abogado' | 'contador' | null }
export interface Beneficiario { parte: string; nombre: string; libro: string; pct: number }

export interface Estructura {
  libros: { id: string; nombre: string; entidad: string; principal: boolean; duenos: string }[]
  entidades: { id: string; nombre: string; figura: string; iva: string; rol: string; responsabilidad: string }[]
  flujos: Flujo[]; eliminado: { inflow: number; outflow: number }; beneficiarios: Beneficiario[]; alertas: Alerta[]
  rentaAFinanciamientoNif: number; ivaPorFigura: string[]
}

export function estructura(c: Caso, sim: Simulacion, pctPostRonda: Record<string, number>, inicial: Simulacion = sim): Estructura {
  const anio = anioDe(c.corte) + 1
  const movs = sim.movimientos.filter((m) => anioDe(m.mes) === anio)
  const flujos = c.intercompania.map((i) => {
    const anual = movs.filter((m) => m.esIntercompania && m.direccion === 'salida' && m.categoria === i.concepto && (m.entidad === entidadDe(c, i.de))).reduce((a, m) => a + m.monto, 0)
    return { id: i.id, concepto: i.concepto, de: i.de, a: i.a, base: i.base, pct: i.pct, monto: i.monto, anual: Math.round(anual), seElimina: true, restringido: i.restringido }
  })
  const ic = consolida(movs).intercompania
  const beneficiarios: Beneficiario[] = []
  for (const [pid, pct] of Object.entries(pctPostRonda)) if (pct >= 0.25) beneficiarios.push({ parte: pid, nombre: nombreDe(c, pid), libro: c.libros.find((l) => l.principal)!.id, pct })
  for (const l of c.libros.filter((x) => !x.principal)) for (const a of l.accionistas) if (a.pct >= 0.25) beneficiarios.push({ parte: a.parte, nombre: nombreDe(c, a.parte), libro: l.id, pct: a.pct })
  const renta = movs.filter((m) => m.categoria === 'renta').reduce((a, m) => a + m.monto, 0)
  return {
    libros: c.libros.map((l) => ({ id: l.id, nombre: l.nombre, entidad: l.entidad, principal: l.principal, duenos: l.accionistas.length ? l.accionistas.map((a) => `${nombreDe(c, a.parte)} ${Math.round(a.pct * 100)} %`).join(', ') : 'socios internos según la cap table' })),
    entidades: c.entidades.map((e) => ({ id: e.id, nombre: e.nombre, figura: e.figura, iva: e.iva, rol: e.rol, responsabilidad: e.responsabilidad })),
    flujos, eliminado: { inflow: Math.round(ic.inflow), outflow: Math.round(ic.outflow) }, beneficiarios, alertas: alertas(c, sim, inicial),
    rentaAFinanciamientoNif: Math.round(renta),
    ivaPorFigura: c.entidades.map((e) => `${e.nombre}: ${e.iva === 'exento' ? 'servicios exentos; el IVA de sus compras no se acredita y se vuelve costo' : e.iva === 'traslada' ? 'traslada 16 %: el IVA entra con el cobro y sale en la declaración (flujo de paso, fuera del IC)' : 'actividades mixtas: prorratear el IVA acreditable'}`),
  }
}

const entidadDe = (c: Caso, x: string) => c.libros.find((l) => l.id === x)?.entidad ?? c.segmentos.find((s) => s.id === x)?.entidad ?? x
const nombreDe = (c: Caso, id: string) => c.partes.find((p) => p.id === id)?.nombre ?? id

function alertas(c: Caso, sim: Simulacion, inicial: Simulacion): Alerta[] {
  const out: Alerta[] = []
  const conAnticipo = c.lineas.some((l) => l.monetizacion.some((m) => m.anticipoPct > 0))
  for (const i of c.intercompania.filter((x) => x.concepto === 'regalia' && x.base === 'ingresos' && conAnticipo))
    out.push({ id: `base-${i.id}`, texto: `La regalía ${i.id} se calcula sobre ingresos y el caso cobra anticipos: debe calcularse sobre cobros aplicados a servicios, sin IVA ni anticipos no aplicados.`, dictamen: 'contador' })
  const exentas = c.entidades.filter((e) => e.iva === 'exento').map((e) => e.id)
  const trasladan = new Set(c.entidades.filter((e) => e.iva === 'traslada').map((e) => e.id))
  const anio = anioDe(c.corte) + 1
  const ivaNoAcreditable = c.intercompania.filter((x) => exentas.includes(entidadDe(c, x.de)) && trasladan.has(entidadDe(c, x.a)))
  if (ivaNoAcreditable.length) {
    const ents = new Set(ivaNoAcreditable.map((i) => entidadDe(c, i.de)))
    const mide = (s: Simulacion) => {
      const base = s.movimientos.filter((m) => anioDe(m.mes) === anio && m.esIntercompania && m.direccion === 'salida' && m.categoria !== 'iva_intercompania' && ents.has(m.entidad)).reduce((a, m) => a + m.monto, 0)
      const ebitda = s.finanzas.filter((f) => anioDe(f.mes) === anio && ents.has(c.libros.find((l) => l.id === f.libro)?.entidad ?? '')).reduce((a, f) => a + f.ebitda, 0)
      return { iva: 0.16 * base, pct: ebitda > 0 ? Math.round(0.16 * base / ebitda * 100) : null }
    }
    const i = mide(inicial), p = mide(sim)
    const enFlujo = c.politica.ivaEnFlujo === 1
    out.push({ id: 'iva-no-acreditable', texto: `${[...ents].join(', ')} prestan servicios exentos y pagan regalía, fondo, fee y cuota a una sociedad que traslada IVA: ese 16 % no se acredita y es costo de la unidad. En ${anio}: ${Math.round(i.iva).toLocaleString('es-MX')} con los términos iniciales (${i.pct ?? '—'} % del EBITDA de esas unidades) y ${Math.round(p.iva).toLocaleString('es-MX')} con los de la propuesta (${p.pct ?? '—'} %). ${enFlujo ? 'El plan ya lo incluye.' : 'El plan no lo incluye (el motor sigue el ejemplo de la fuente, sin IVA): la sensibilidad con IVA va en la propuesta.'}`, dictamen: 'contador' })
  }
  for (const s of c.segmentos.filter((x) => x.aliado && c.entidades.find((e) => e.id === x.entidad)?.figura === 'unidad_de_negocio'))
    out.push({ id: `vehiculo-${s.id}`, texto: `${s.nombre} es una unidad de negocio sin personalidad propia: al detonar la conversión del aliado hay que constituir su vehículo (SAPI) antes de formalizar la JV.`, dictamen: 'abogado' })
  if (c.gastos.some((g) => g.categoria === 'renta'))
    out.push({ id: 'renta-nif', texto: 'La renta es operación en la vista gerencial y financiamiento en la vista NIF B-2 (pagos de arrendamiento, NIF D-5): el FCO cambia según la vista.', dictamen: 'contador' })
  const frenos = sim.eventos.filter((e) => e.tipo === 'dividendo_frenado').length
  if (frenos) out.push({ id: 'dividendo-frenado', texto: `La política de dividendos se frena ${frenos} veces en el horizonte: la caja quedaría debajo del colchón o con deuda.`, dictamen: null })
  return out
}
