/**
 * Lo que sale del agente por cada skill del análisis de anuncios (PRP-024, fase 2): esquemas estrictos, solo agregados
 * (por componente, por celda, por día de la evolución, por semana y el total), con el alcance, las citas y el glosario
 * de la entrega. El manejador valida antes de responder: lo que no está en el esquema no sale, y una salida que no
 * cuadra se responde como fallida, nunca a medias.
 */
import { z } from 'zod';

const num = z.number();
const intervalo = z.tuple([num, num, num]).nullable();
/** Cada cita dice de qué entrada de `tools/glosario-meta` sale (RF-130): quien la lea puede ir a su entrada. */
const cita = z.strictObject({ url: z.string().regex(/^https:\/\//), texto: z.string().min(1), glosario: z.string().regex(/^[a-z0-9_]+$/) });
const decision = z.strictObject({ tipo: z.enum(['decidido', 'explorar']), porque: z.string(), umbral: num }).nullable();

const estimacion = {
  componente: z.string(), etiqueta: z.string(), estado: z.enum(['medido', 'no_medido']), motivo: z.string().nullable(),
  impresiones: num.nullable(), clics: num.nullable(), gasto: num.nullable(), conversiones: num.nullable(), valor: num.nullable(),
  ctr: intervalo, conversionesPorMilImpresiones: intervalo, costoPorConversion: intervalo, roas: intervalo,
  probMejor: num.nullable(), perdidaEsperada: num.nullable(), repartoSugerido: num.nullable(),
};

export const esquemaEntradaDelGlosario = z.strictObject({
  campo: z.string(), etiqueta: z.string(), calculo: z.enum(['observado', 'estimado', 'modelo', 'regla']), id: z.string().nullable(),
  nombre: z.string(), clase: z.enum(['meta', 'centro-de-ayuda', 'derivada', 'negocio', 'no-verificada', 'propio']),
  definicion: z.strictObject({ texto: z.string(), url: z.string(), consultado: z.string() }).nullable(),
  formula: z.string(), versionApi: z.string().nullable(), vigencia: z.string().nullable(), trampas: z.array(z.string()), nota: z.string().nullable(),
});
const glosario = z.array(esquemaEntradaDelGlosario).min(1);

export const salidaComponentes = z.strictObject({
  tipo: z.literal('componentes'), dimension: z.string(), nombre: z.string(), accion: z.string(),
  componentes: z.array(z.strictObject(estimacion)), decision, advertencia: z.string().min(1), glosario,
});

export const salidaPruebaAB = z.strictObject({
  tipo: z.literal('prueba_ab'), accion: z.string(), control: z.string().nullable(),
  celdas: z.array(z.strictObject({ ...estimacion, porcentaje: num.nullable(), esControl: z.boolean(), cambioCostoVsControl: intervalo, probMasBarataQueControl: num.nullable() })),
  decision,
  ganador: z.strictObject({ celda: z.string(), etiqueta: z.string(), probMejor: num, reglaMeta: z.boolean(), reglaKernel: z.boolean() }).nullable(),
  diaDecisionKernel: num.nullable(), diaDecisionMeta: num.nullable(), dias: num,
  evolucion: z.array(z.strictObject({ dia: num, fecha: z.string(), celda: z.string(), etiqueta: z.string(), probMejor: num.nullable(), perdidaEsperada: num.nullable(), decidido: z.boolean() })),
  avisos: z.array(z.string()), alcance: z.string().min(1), citas: z.record(z.string(), cita), glosario,
});

const cuadre = {
  dias: num, diasConMeta: num, gasto: num, comprasMeta: num.nullable(), valorMeta: num.nullable(), pedidos: num, ventas: num,
  parteDePedidos: num.nullable(), parteDeVentas: num.nullable(), roasMeta: num.nullable(), mer: num.nullable(), excede: z.boolean(),
};

export const salidaConciliacion = z.strictObject({
  tipo: z.literal('conciliacion'), desde: z.string(), hasta: z.string(), atribucion: z.string().nullable(),
  semanas: z.array(z.strictObject({ semana: z.string(), ...cuadre })), total: z.strictObject(cuadre),
  rentabilidad: z.strictObject({ margen: num, equilibrio: num, roas: z.tuple([num, num, num]), probSobreEquilibrio: num, contribucionPorMil: z.tuple([num, num, num]) }).nullable(),
  veredicto: z.strictObject({ tipo: z.enum(['no-se-paga', 'no-se-paga-segun-meta', 'se-paga-segun-meta', 'incierto']), texto: z.string() }).nullable(),
  avisos: z.array(z.string()), alcance: z.string().min(1), citas: z.record(z.string(), cita), glosario,
});

export const SALIDAS = { componentes: salidaComponentes, prueba_ab: salidaPruebaAB, conciliacion: salidaConciliacion } as const;
export type SalidaDeAnuncios = z.output<typeof salidaComponentes> | z.output<typeof salidaPruebaAB> | z.output<typeof salidaConciliacion>;
