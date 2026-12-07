/**
 * La lectura de una clínica (PRP-025, fase 1): lo que Meta cuenta frente a lo que registra el consultorio, sobre la
 * conciliación del PRP-024 (`concilia`), sin cambiar una cifra de ella.
 *
 * En una clínica, Meta cuenta contactos (un lead del formulario o una conversación de WhatsApp) y el dinero llega cuando
 * un paciente nuevo empieza su tratamiento y paga. Son etapas distintas: comparar contactos con pacientes siempre da
 * «Meta se atribuye más», y ese aviso (RF-103) mentiría. Por eso la lectura exige declarar la etapa de cada fuente, da
 * el aviso solo entre etapas iguales y, entre distintas, cuántos pacientes nuevos hubo por cada contacto.
 *
 * Lo concluyente sale solo de lo observado (RF-105): «no se paga» si, aun contando como de Meta a todos los pacientes
 * nuevos, lo cobrado en el periodo por su margen no cubre el gasto (el MER no llega al equilibrio). El valor de vida que
 * declare la clínica sale aparte, como supuesto con su fuente, y nunca entra a lo concluyente.
 */
import { z } from 'zod';
import { actualizaGamma, intervalo, media, PRIOR_LLEGADA_DEBIL, type Gamma } from '../bayes/distribuciones.js';
import type { OpcionesDeLectura } from '../creativos/componentes.js';
import { concilia, leeVentasMeta, roasDeEquilibrio, type Cuadre, type RegistroDeVentas, type VentasDeMeta } from '../creativos/conciliacion.js';

export const ETAPAS_META = ['contacto', 'cita', 'paciente_nuevo'] as const;
export const ETAPAS_REGISTRO = ['cita', 'paciente_nuevo'] as const;
export type EtapaMeta = (typeof ETAPAS_META)[number];
export type EtapaRegistro = (typeof ETAPAS_REGISTRO)[number];

/**
 * Cómo se lee: qué acciones de Meta cuentan y en qué etapa está cada fuente. Sin etapas no hay lectura: una
 * conciliación con la etapa sin declarar daría el aviso de RF-103 en falso. Que Meta cuente citas o pacientes pide que
 * la clínica le mande esos eventos (conversiones offline), y eso es decisión suya, fuera de este análisis.
 */
export const esquemaLecturaClinica = z.strictObject({
  tipo: z.literal('clinica'),
  acciones: z.array(z.string().min(1)).min(1),
  etapaMeta: z.enum(ETAPAS_META),
  etapaRegistro: z.enum(ETAPAS_REGISTRO),
  ausenteEsCero: z.boolean().default(false),
});
export type LecturaClinica = z.output<typeof esquemaLecturaClinica>;

export function leeLecturaClinica(x: unknown): LecturaClinica {
  const r = esquemaLecturaClinica.safeParse(x);
  if (!r.success) throw new Error(`la lectura de la clínica no es válida: ${r.error.issues.map((i) => `${i.path.join('.') || 'raíz'}: ${i.message}`).join('; ')}`);
  return r.data;
}

export const ALCANCE_CLINICA = 'Atribución y registro, no causa: Meta cuenta los contactos que caen en la ventana de atribución, y el registro de la clínica incluye a los pacientes que no vinieron de Meta. El costo por paciente cuenta como de Meta a todos los pacientes nuevos: es el mejor caso para Meta. Cuántos trajo de verdad lo mide una prueba con grupo de control.';

/** Los contactos de Meta por día, sumando las acciones que cuentan (lead del formulario y conversación, por ejemplo). */
export function leeContactosDeMeta(respuesta: unknown, acciones: readonly string[], o: OpcionesDeLectura = {}): VentasDeMeta {
  const lecturas = acciones.map((a) => leeVentasMeta(respuesta, a, o));
  const [primera] = lecturas;
  if (!primera) throw new Error('falta el tipo de acción que cuenta como contacto');
  const suma = (xs: readonly (number | null)[]) => (xs.some((x) => x == null) ? null : xs.reduce<number>((s, x) => s + x!, 0));
  return {
    atribucion: primera.atribucion,
    dias: primera.dias.map((d, i) => ({ fecha: d.fecha, gasto: d.gasto, compras: suma(lecturas.map((l) => l.dias[i]!.compras)), valor: suma(lecturas.map((l) => l.dias[i]!.valor)) })),
  };
}

export interface CuadreDeClinica {
  readonly gasto: number;
  readonly contactos: number | null;
  readonly pacientes: number;
  readonly cobrado: number;
  readonly costoPorContacto: number | null;
  readonly costoPorPaciente: number | null;
  readonly mer: number | null;
}
export interface SemanaDeClinica extends CuadreDeClinica { readonly semana: string }

export interface LecturaDeClinica {
  readonly desde: string;
  readonly hasta: string;
  readonly etapas: { readonly meta: EtapaMeta; readonly registro: EtapaRegistro };
  readonly atribucion: string | null;
  readonly semanas: readonly SemanaDeClinica[];
  readonly total: CuadreDeClinica;
  /** Solo entre etapas distintas: pacientes nuevos por cada contacto que cuenta Meta (no todos vienen de Meta). */
  readonly pacientesPorContacto: { readonly media: number; readonly intervalo: readonly [number, number] } | null;
  readonly concluyente: { readonly tipo: 'no-se-paga' | 'sin-veredicto'; readonly texto: string; readonly equilibrio: number; readonly contribucionPorPaciente: number | null } | null;
  readonly valorDeVida: { readonly supuesto: true; readonly porPaciente: number; readonly fuente: string; readonly texto: string } | null;
  readonly avisos: readonly string[];
  readonly alcance: string;
}

const razon = (a: number | null, b: number | null) => (a == null || b == null || b === 0 ? null : a / b);
const cuadre = (c: Cuadre): CuadreDeClinica => ({
  gasto: c.gasto, contactos: c.comprasMeta, pacientes: c.pedidos, cobrado: c.ventas,
  costoPorContacto: razon(c.gasto, c.comprasMeta), costoPorPaciente: razon(c.gasto, c.pedidos), mer: c.mer,
});
const pesos = (x: number) => `$${(Math.round(x * 100) / 100).toLocaleString('es-MX')}`;
const dos = (x: number) => (Math.round(x * 100) / 100).toLocaleString('es-MX');
const NOMBRE_ETAPA: Record<EtapaMeta, string> = { contacto: 'contactos', cita: 'citas', paciente_nuevo: 'pacientes nuevos' };
const AVISO_RF103 = /Meta se atribuye más de lo registrado/;

function concluyenteDe(t: CuadreDeClinica, margen: number): LecturaDeClinica['concluyente'] {
  const equilibrio = roasDeEquilibrio(margen);
  if (t.mer == null) return null;
  const contribucionPorPaciente = t.pacientes ? (t.cobrado * margen) / t.pacientes : null;
  const eq = `el equilibrio (${dos(equilibrio)}, con margen de ${dos(margen * 100)} %)`;
  if (t.mer < equilibrio) {
    const porPaciente = t.costoPorPaciente != null && contribucionPorPaciente != null ? ` Cada paciente nuevo costó ${pesos(t.costoPorPaciente)} en anuncios y dejó ${pesos(contribucionPorPaciente)} de contribución con lo cobrado en el periodo.` : '';
    return { tipo: 'no-se-paga', equilibrio, contribucionPorPaciente, texto: `No se paga, ni contando como de Meta a todos los pacientes nuevos: el MER (${dos(t.mer)}) no llega a ${eq}.${porPaciente}` };
  }
  return { tipo: 'sin-veredicto', equilibrio, contribucionPorPaciente, texto: `Con lo cobrado en el periodo, el MER (${dos(t.mer)}) pasa ${eq}. Eso no dice que se pague: no todos los pacientes vienen de Meta, y cuántos trajo de verdad lo mide una prueba con grupo de control.` };
}

/** La lectura de la clínica sobre la conciliación del PRP-024. `margen`: el de contribución sobre lo cobrado (D-4). */
export function leeClinica(meta: VentasDeMeta, registro: RegistroDeVentas, lectura: LecturaClinica, o: { margen?: number; valorDeVida?: { porPaciente: number; fuente: string }; semilla?: number; muestras?: number } = {}): LecturaDeClinica {
  const c = concilia(meta, registro, { margen: o.margen, semilla: o.semilla, muestras: o.muestras });
  const mismas = lectura.etapaMeta === lectura.etapaRegistro;
  const total = cuadre(c.total);
  const avisos = mismas ? [...c.avisos] : [
    `Meta cuenta ${NOMBRE_ETAPA[lectura.etapaMeta]} y el registro, ${NOMBRE_ETAPA[lectura.etapaRegistro]}: son etapas distintas y no se comparan como si fueran lo mismo (siempre habrá más contactos que pacientes). Se da cuántos ${NOMBRE_ETAPA[lectura.etapaRegistro]} hubo por cada contacto, y no todos vienen de Meta.`,
    ...c.avisos.filter((a) => !AVISO_RF103.test(a)),
  ];
  let pacientesPorContacto: LecturaDeClinica['pacientesPorContacto'] = null;
  if (!mismas && total.contactos) {
    const post = actualizaGamma(PRIOR_LLEGADA_DEBIL.distribucion as Gamma, total.pacientes, total.contactos);
    pacientesPorContacto = { media: media(post), intervalo: intervalo(post, 0.9) };
  }
  let valorDeVida: LecturaDeClinica['valorDeVida'] = null;
  if (o.valorDeVida) {
    const { porPaciente, fuente } = o.valorDeVida;
    if (!(porPaciente > 0) || !fuente.trim()) throw new RangeError('el valor de vida es un monto mayor que 0 con su fuente');
    const lado = total.costoPorPaciente == null ? 'sin costo por paciente que comparar' : total.costoPorPaciente <= porPaciente ? 'debajo' : 'encima';
    valorDeVida = { supuesto: true, porPaciente, fuente, texto: `Supuesto, no observado: si cada paciente nuevo dejara ${pesos(porPaciente)} de contribución en su vida (fuente: ${fuente}), el costo por paciente quedaría ${lado === 'debajo' || lado === 'encima' ? `${lado} de ese valor` : lado}. No entra a lo concluyente.` };
  }
  return {
    desde: c.desde, hasta: c.hasta, etapas: { meta: lectura.etapaMeta, registro: lectura.etapaRegistro }, atribucion: c.atribucion,
    semanas: c.semanas.map((s) => ({ semana: s.semana, ...cuadre(s) })), total, pacientesPorContacto,
    concluyente: o.margen == null ? null : concluyenteDe(total, o.margen), valorDeVida, avisos, alcance: ALCANCE_CLINICA,
  };
}
