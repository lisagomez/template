/**
 * La lista de cumplimiento: cada término del caso se cruza con una regla citada. La regla la resuelve un puerto
 * inyectado (en el laboratorio, `tools/conocimiento` con su versión fijada); el núcleo no la inventa. Lo que no tiene
 * regla queda «por sembrar» y como dictamen pendiente de abogado o contador. Nada se siembra desde aquí.
 */
import type { Caso } from '../caso.js'
import type { Simulacion } from '../motor/tipos.js'
import { anioDe } from '../motor/util.js'

export interface ReglaCitada { clave: string; titulo: string; cita: string; url: string | null; vigenteDesde: string | null; vigenteHasta: string | null; parametros: Record<string, number> }
export interface ConsultaReglas { version: string; regla(clave: string): ReglaCitada | null }

export type EstadoCumplimiento = 'con_regla' | 'por_sembrar' | 'regla_no_disponible'
export interface Termino {
  id: string; termino: string; clave: string | null; citaPorSembrar: string | null; dictamen: 'abogado' | 'contador'
  estado: EstadoCumplimiento; regla: ReglaCitada | null; hallazgo: string | null
}

interface Definicion { id: string; termino: string; clave: string | null; citaPorSembrar: string | null; dictamen: 'abogado' | 'contador'; aplica: (c: Caso, s: Simulacion) => boolean; hallazgo?: (c: Caso, s: Simulacion, r: ReglaCitada | null) => string | null }

const conDividendos = (s: Simulacion) => s.pagos.some((p) => p.concepto === 'dividendo')
const figuras = (c: Caso) => new Set(c.entidades.map((e) => e.figura))

/** Ingreso anual máximo de las entidades SAS (sus libros). */
function ingresoSas(c: Caso, s: Simulacion): { entidad: string; anio: number; ingresos: number } | null {
  let peor: { entidad: string; anio: number; ingresos: number } | null = null
  for (const l of c.libros.filter((x) => c.entidades.find((e) => e.id === x.entidad)?.figura === 'sas')) {
    const porAnio = new Map<number, number>()
    for (const f of s.finanzas.filter((x) => x.libro === l.id)) porAnio.set(anioDe(f.mes), (porAnio.get(anioDe(f.mes)) ?? 0) + f.ingresos)
    for (const [anio, ingresos] of porAnio) if (!peor || ingresos > peor.ingresos) peor = { entidad: l.entidad, anio, ingresos }
  }
  return peor
}

export const DEFINICIONES: Definicion[] = [
  { id: 'dividendos-reserva', termino: 'Reparto de utilidades y reserva legal', clave: 'MX-LGSM-19-20-UTILIDADES-RESERVA', citaPorSembrar: null, dictamen: 'abogado', aplica: (c, s) => conDividendos(s) || c.libros.some((l) => l.reservaLegal),
    hallazgo: (c) => { const sas = c.libros.filter((l) => l.reservaLegal && c.entidades.find((e) => e.id === l.entidad)?.figura === 'sas'); return sas.length ? `La SAS está exceptuada de la reserva legal (LGSM art. 20) y el caso la separa en ${sas.map((l) => l.nombre).join(', ')}: quitarla libera esa utilidad para reparto.` : null } },
  { id: 'tope-sas', termino: 'Tope de ingresos de la SAS', clave: 'MX-LGSM-260-263-SAS', citaPorSembrar: null, dictamen: 'abogado', aplica: (c) => figuras(c).has('sas'),
    hallazgo: (c, s, r) => { const x = ingresoSas(c, s); const tope = r?.parametros.tope_ingresos_anuales_mxn ?? null; if (!x || tope === null) return 'Tope de ingresos de la SAS por cotejar: la regla no trae el parámetro.'; return x.ingresos > tope ? `${x.entidad} factura ${Math.round(x.ingresos).toLocaleString('es-MX')} en ${x.anio}, arriba del tope de la SAS (${tope.toLocaleString('es-MX')}): transformarla en otro régimen antes de rebasarlo.` : null } },
  { id: 'beneficiario-cff', termino: 'Beneficiario controlador (CFF)', clave: 'MX-CFF-32BTER-BENEFICIARIO-CONTROLADOR', citaPorSembrar: null, dictamen: 'abogado', aplica: () => true },
  { id: 'beneficiario-25', termino: 'Beneficiario controlador desde 25 % (LFPIORPI)', clave: null, citaPorSembrar: 'LFPIORPI reformada DOF 16-07-2025 (umbral de 25 %)', dictamen: 'abogado', aplica: () => true },
  { id: 'asesoria-valores', termino: 'El agente no recomienda comprar ni vender valores', clave: 'MX-LMV-225-ASESOR-INVERSIONES', citaPorSembrar: null, dictamen: 'abogado', aplica: () => true },
  { id: 'arrendamiento', termino: 'Arrendamientos en la vista NIF', clave: 'MX-NIF-D5-ARRENDAMIENTOS', citaPorSembrar: null, dictamen: 'contador', aplica: (c) => c.gastos.some((g) => g.categoria === 'renta') },
  { id: 'retencion-honorarios', termino: 'Retención de ISR a honorarios de persona física', clave: 'MX-LISR-27-V', citaPorSembrar: null, dictamen: 'contador', aplica: (c) => c.partes.some((p) => p.retencionIsrPct > 0) },
  { id: 'resico', termino: 'Retención de 1.25 % si el especialista tributa en RESICO', clave: null, citaPorSembrar: 'LISR, régimen RESICO: retención de 1.25 % (cotejar el artículo)', dictamen: 'contador', aplica: (c) => c.partes.some((p) => p.retencionIsrPct > 0) },
  { id: 'sapi', termino: 'Régimen de la SAPI (cláusulas de socios)', clave: null, citaPorSembrar: 'LMV art. 13', dictamen: 'abogado', aplica: (c) => figuras(c).has('sapi') },
  { id: 'isr-dividendos', termino: 'ISR adicional de 10 % sobre dividendos a personas físicas', clave: null, citaPorSembrar: 'LISR art. 140', dictamen: 'contador', aplica: (_c, s) => conDividendos(s) },
  { id: 'ptu', termino: 'PTU del equipo contratado', clave: null, citaPorSembrar: 'LFT arts. 117 y 127', dictamen: 'contador', aplica: (_c, s) => s.finanzas.some((f) => f.ptu > 0) },
  { id: 'asimilados', termino: 'Retribución de socios como asimilados a salarios', clave: null, citaPorSembrar: 'LISR art. 94 (cotejar vigencia del umbral)', dictamen: 'contador', aplica: (c) => c.partes.some((p) => p.tipo === 'socio_interno' && (p.retrib?.some((x) => x > 0) ?? false)) },
  { id: 'iva-exento', termino: 'Servicios exentos de IVA (salud)', clave: null, citaPorSembrar: 'LIVA art. 15 fr. XIV y RLIVA art. 41', dictamen: 'contador', aplica: (c) => c.entidades.some((e) => e.iva === 'exento') },
  { id: 'ingresos-nif', termino: 'Reconocimiento del ingreso a tarifa contratada, anticipos y cuotas diferidas', clave: null, citaPorSembrar: 'NIF D-1 (ingresos por contratos con clientes)', dictamen: 'contador', aplica: (c) => c.lineas.some((l) => l.monetizacion.some((m) => m.ajustePct > 0 || m.anticipoPct > 0)) || c.intercompania.some((i) => i.concepto === 'cuota_inicial') },
  { id: 'flujo-nif', termino: 'Estado de flujos de efectivo', clave: null, citaPorSembrar: 'NIF B-2', dictamen: 'contador', aplica: () => true },
]

/** Cruza cada término que aplica al caso con su regla. Sin puerto, todo lo que tenía clave queda «regla no disponible». */
export function cumplimiento(c: Caso, s: Simulacion, reglas: ConsultaReglas | null): { version: string | null; terminos: Termino[] } {
  const terminos = DEFINICIONES.filter((d) => d.aplica(c, s)).map((d): Termino => {
    const regla = d.clave && reglas ? reglas.regla(d.clave) : null
    const estado: EstadoCumplimiento = d.clave === null ? 'por_sembrar' : regla ? 'con_regla' : 'regla_no_disponible'
    return { id: d.id, termino: d.termino, clave: d.clave, citaPorSembrar: d.citaPorSembrar, dictamen: d.dictamen, estado, regla, hallazgo: d.hallazgo ? d.hallazgo(c, s, regla) : null }
  })
  return { version: reglas?.version ?? null, terminos }
}
