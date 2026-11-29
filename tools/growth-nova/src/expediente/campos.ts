/**
 * El catálogo de campos del expediente: UN esquema del cliente. Cada campo dice qué pregunta lo cierra (y de dónde
 * sale esa pregunta), qué piezas lo leen y en qué orden se pregunta. Es también el banco de preguntas de la entrevista:
 * no hay una lista aparte que se pueda desincronizar.
 *
 * El orden sigue a The Mom Test (Fitzpatrick, 2013) y a la entrevista de cambio de Jobs to be Done (Moesta y Spiek):
 * primero hechos del pasado y «la última vez que…», después números, después planes y, al final, el pre-mortem (Klein,
 * HBR, 2007). Las ocho de new-app (`.claude/skills/new-app/SKILL.md`) se conservan con su número.
 */
import { z } from 'zod';

export type Grupo = 'identidad' | 'negocio' | 'nicho' | 'oferta' | 'vehiculo' | 'adquisicion' | 'finanzas' | 'red' | 'plan' | 'escenarios';
export type Letra = 'N' | 'O' | 'V' | 'A' | '$' | 'plan' | 'escenarios' | 'identidad';
export type Pieza = 'casos-uso' | 'estratega' | 'bayes' | 'finanzas' | 'diagnostico' | 'escenarios' | 'estrategia' | 'marca';

const centavos = z.number().int().nonnegative();
const proporcion = z.number().min(0).max(1);
const id = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,39}$/);

export const esquemaCanalObservado = z.strictObject({
  canal: id, nombre: z.string().min(1), gastoCentavos: centavos, leads: z.number().int().nonnegative(), clientes: z.number().int().nonnegative(),
  /** a qué tipo de cliente le llega (el id de su segmento); null si no lo sabe */
  segmento: id.nullable(),
});
export const esquemaSegmentoDeclarado = z.strictObject({
  id, nombre: z.string().min(1), activos: z.number().int().nonnegative(), ticketMensualCentavos: centavos,
  bajasMes: z.number().int().nonnegative(), pagador: z.enum(['cliente', 'empresa', 'distribuidor']), diasDeCobro: z.number().int().min(0).max(180),
  aliado: id.nullable(),
});
export const esquemaEslabon = z.strictObject({
  id, nombre: z.string().min(1), tipo: z.enum(['socio_interno', 'aliado_vertical', 'aliado_transversal', 'especialista']), rol: z.string().min(1),
  enLaMesa: z.boolean(), horasMes: z.number().min(0).max(400), segmento: id.nullable(),
  /** lo que gana hoy en la red, al mes (rev share o fee); null si no se sabe */
  recibeMensualCentavos: centavos.nullable(),
  /** lo que ganaría en otra parte por lo mismo, al mes, y de dónde sale; null = desconocido (su piso también) */
  alternativaMensualCentavos: centavos.nullable(),
  fuenteAlternativa: z.string().min(1).nullable(),
  aportaCapitalCentavos: centavos,
});
export const esquemaPlanDeVida = z.strictObject({
  parte: id, objetivoHoyCentavos: centavos, objetivo3aCentavos: centavos, patrimonio10aCentavos: centavos, salidaAnios: z.number().int().min(0).max(40),
  riesgo: z.enum(['bajo', 'medio', 'alto']), prioridad: z.enum(['liquidez', 'equilibrio', 'crecimiento', 'patrimonio']), dedicacion: z.enum(['completa', 'parcial']),
});
export const esquemaPesos = z.record(z.string(), z.number().min(0));
export const esquemaEslabonFuturo = esquemaEslabon.extend({ desdeMes: z.number().int().min(1).max(60) });
const choqueEstructurado = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('sale-aliado'), parte: id }),
  z.strictObject({ tipo: z.literal('pide-margen'), parte: id, pct: z.number().positive().max(2) }),
  z.strictObject({ tipo: z.literal('paga-tarde'), pagador: id, meses: z.number().int().min(1).max(12) }),
  z.strictObject({ tipo: z.literal('pierde-cliente'), segmento: id, pct: z.number().positive().max(1) }),
  z.strictObject({ tipo: z.literal('sube-cac'), pct: z.number().positive().max(5) }),
]);
export const esquemaChoqueCitado = z.strictObject({
  id, escenario: z.string().regex(/^[a-z0-9-]+$/), mesesDespuesDelCorte: z.number().int().min(1).max(60), choque: choqueEstructurado,
  cita: z.string().min(1), huellaCita: z.string().regex(/^sha256:[0-9a-f]{64}$/),
});

export interface Campo {
  readonly id: string;
  readonly grupo: Grupo;
  readonly letra: Letra;
  readonly orden: number;
  /** El texto de plantilla. Con `{cliente}` y `{marca}`. Sin modelo: es la pregunta que se hace. */
  readonly pregunta: string;
  readonly origenPregunta: string;
  readonly piezas: readonly Pieza[];
  /** La forma del valor. Un campo de texto guarda el literal; uno estructurado exige su forma. */
  readonly valor: z.ZodType;
  /** Si sus respuestas se leen buscando dolores (casos de uso). */
  readonly dolor: boolean;
  /** Si lo puede cerrar el inventario; los de la entrevista sola nunca se infieren de un documento. */
  readonly inventariable: boolean;
}

const texto = z.string().min(1).max(2000);

const c = (x: Omit<Campo, 'dolor' | 'inventariable'> & Partial<Pick<Campo, 'dolor' | 'inventariable'>>): Campo => ({ dolor: false, inventariable: false, ...x });

export const CAMPOS: readonly Campo[] = [
  c({ id: 'identidad.nombre', grupo: 'identidad', letra: 'identidad', orden: 0, pregunta: '¿Cómo se llama el negocio?', origenPregunta: 'alta del inquilino', piezas: ['marca', 'estratega'], valor: texto, inventariable: true }),
  c({ id: 'identidad.giro', grupo: 'identidad', letra: 'identidad', orden: 1, pregunta: '¿A qué se dedica {cliente}, en una línea?', origenPregunta: 'alta del inquilino', piezas: ['estratega', 'diagnostico'], valor: texto, inventariable: true }),
  c({ id: 'negocio.usuario', grupo: 'negocio', letra: 'N', orden: 10, pregunta: 'Piense en su último cliente nuevo: ¿quién era y a qué se dedica?', origenPregunta: 'new-app §5 Usuario («¿Quién va a usar esto específicamente?»), en pasado (The Mom Test)', piezas: ['casos-uso', 'diagnostico'], valor: texto, dolor: true }),
  c({ id: 'negocio.dolor', grupo: 'negocio', letra: 'N', orden: 11, pregunta: 'La última vez que un cliente le buscó, ¿qué se le estaba complicando? Cuénteme lo que pasó.', origenPregunta: 'new-app §1 Dolor («¿Qué proceso está roto, es lento o costoso hoy?»), como historia de la última vez (Torres, 2024)', piezas: ['casos-uso', 'diagnostico'], valor: texto, dolor: true }),
  c({ id: 'negocio.costo', grupo: 'negocio', letra: 'N', orden: 12, pregunta: '¿Cuánto le costaba a ese cliente ese problema: tiempo, dinero o clientes que perdía?', origenPregunta: 'new-app §2 Costo', piezas: ['casos-uso'], valor: texto, dolor: true }),
  c({ id: 'negocio.flujo', grupo: 'negocio', letra: 'V', orden: 13, pregunta: 'Desde que ese cliente le encontró hasta que le pagó, ¿qué pasó paso a paso?', origenPregunta: 'new-app §4 Flujo; la línea de tiempo de la entrevista de cambio (Moesta y Spiek)', piezas: ['diagnostico', 'casos-uso'], valor: texto, dolor: true }),
  c({ id: 'negocio.solucion', grupo: 'negocio', letra: 'O', orden: 14, pregunta: 'En una sola frase, ¿qué le resuelve {cliente} a ese cliente?', origenPregunta: 'new-app §3 Solución', piezas: ['diagnostico', 'casos-uso'], valor: texto }),
  c({ id: 'negocio.datos', grupo: 'negocio', letra: '$', orden: 15, pregunta: '¿Qué registros de sus ventas tiene y dónde (facturas, hojas, WhatsApp)?', origenPregunta: 'new-app §6 Datos', piezas: ['diagnostico'], valor: texto, inventariable: true }),
  c({ id: 'negocio.kpi', grupo: 'negocio', letra: '$', orden: 16, pregunta: '¿Qué número revisa cada mes para saber si va bien?', origenPregunta: 'new-app §7 KPI', piezas: ['diagnostico', 'estrategia'], valor: texto, dolor: true }),
  c({ id: 'negocio.destino', grupo: 'negocio', letra: 'V', orden: 17, pregunta: '¿Cómo le llega al cliente lo que vende: en persona, por envío o en digital?', origenPregunta: 'new-app §8 Destino, leído como vehículo de entrega', piezas: ['diagnostico'], valor: texto }),
  c({ id: 'nicho.segmentos', grupo: 'nicho', letra: 'N', orden: 20, pregunta: 'Por tipo de cliente: ¿cuántos activos tiene, cuánto le paga cada uno al mes, cuántos se fueron el último mes y a cuántos días le pagan?', origenPregunta: 'NOVA · N (segmento con su tamaño); plan 017 RF-1 (líneas de ingreso)', piezas: ['estratega', 'finanzas', 'diagnostico'], valor: z.array(esquemaSegmentoDeclarado).min(1), inventariable: true }),
  c({ id: 'oferta.promesas', grupo: 'oferta', letra: 'O', orden: 21, pregunta: '¿Qué le promete a un cliente nuevo, y con qué lo puede demostrar?', origenPregunta: 'NOVA · O (promesa con fuente)', piezas: ['diagnostico', 'estrategia'], valor: texto, inventariable: true }),
  c({ id: 'oferta.garantia', grupo: 'oferta', letra: 'O', orden: 22, pregunta: '¿Qué pasa si un cliente queda inconforme? ¿Ha devuelto dinero alguna vez?', origenPregunta: 'NOVA · O (garantía), en pasado', piezas: ['diagnostico'], valor: texto }),
  c({ id: 'adquisicion.canales', grupo: 'adquisicion', letra: 'A', orden: 30, pregunta: 'En los últimos 90 días, por cada canal: ¿cuánto invirtió, cuántos interesados llegaron, cuántos compraron y qué tipo de cliente le llega por ahí?', origenPregunta: 'NOVA · A; los conteos alimentan el kernel (Beta-Binomial y Gamma-Poisson, Evan Miller, 2015)', piezas: ['bayes', 'finanzas', 'diagnostico'], valor: z.array(esquemaCanalObservado).min(1) }),
  c({ id: 'finanzas.ingresosMensuales', grupo: 'finanzas', letra: '$', orden: 40, pregunta: '¿Cuánto factura al mes, en promedio de los últimos tres meses y sin IVA?', origenPregunta: 'finanzas al centavo', piezas: ['finanzas', 'estratega'], valor: centavos, inventariable: true }),
  c({ id: 'finanzas.margenBruto', grupo: 'finanzas', letra: '$', orden: 41, pregunta: 'De cada peso que vende, ¿cuánto le cuesta el producto o el servicio en sí (sin renta ni sueldos)?', origenPregunta: 'unit economics: margen', piezas: ['finanzas', 'estratega'], valor: proporcion }),
  c({ id: 'finanzas.gastoFijoMensual', grupo: 'finanzas', letra: '$', orden: 42, pregunta: '¿Cuánto paga al mes de renta, sueldos y lo demás fijo?', origenPregunta: 'unit economics: quema', piezas: ['finanzas', 'estratega'], valor: centavos, inventariable: true }),
  c({ id: 'finanzas.caja', grupo: 'finanzas', letra: '$', orden: 43, pregunta: '¿Cuánto tiene hoy en caja y bancos?', origenPregunta: 'runway; saldo inicial del Estratega', piezas: ['finanzas', 'estratega'], valor: centavos }),
  c({ id: 'red.eslabones', grupo: 'red', letra: 'V', orden: 50, pregunta: '¿Quién más gana con cada venta (socios, distribuidores, la agencia), cuánto recibe hoy al mes y cuánto ganaría haciendo lo mismo en otro lado?', origenPregunta: 'Estratega 360 RF-60 (lo que ganaría en otra parte); restricción de participación (Laffont y Martimort, 2002)', piezas: ['estratega', 'escenarios'], valor: z.array(esquemaEslabon).min(1) }),
  c({ id: 'plan.objetivos', grupo: 'plan', letra: 'plan', orden: 60, pregunta: 'Para cada socio: ¿cuánto necesita ganar al mes hoy y en tres años, qué patrimonio quiere a diez, en cuántos años quiere salir y cuánto riesgo aguanta?', origenPregunta: 'Estratega 360 RF-1 (plan de vida); absorbe la CDC-3 del Estratega como plantilla, sin modelo', piezas: ['estratega'], valor: z.array(esquemaPlanDeVida).min(1) }),
  c({ id: 'escenarios.premortem', grupo: 'escenarios', letra: 'escenarios', orden: 70, pregunta: 'Imagine que dentro de un año esto salió mal. Escriba por su cuenta qué pasó: quién se fue, quién dejó de pagar, qué subió y en qué mes.', origenPregunta: 'pre-mortem (Klein, HBR, 2007; cada quien por escrito antes de discutir)', piezas: ['escenarios'], valor: texto }),
  c({ id: 'escenarios.choques', grupo: 'escenarios', letra: 'escenarios', orden: 71, pregunta: 'De su pre-mortem entendí estos choques. ¿Lo confirma?', origenPregunta: 'confirmación del pre-mortem: el agente estructura y quien decide confirma (spec 017, RF-45 a RF-47)', piezas: ['escenarios', 'estratega'], valor: z.array(esquemaChoqueCitado) }),
  c({ id: 'escenarios.eslabonesFuturos', grupo: 'escenarios', letra: 'escenarios', orden: 72, pregunta: '¿Qué eslabón quiere sumar a la cadena (un revendedor, un socio), desde qué mes, y cuánto ganaría en otro lado?', origenPregunta: 'Estratega 360 RF-59 (eslabones futuros)', piezas: ['estratega', 'escenarios'], valor: z.array(esquemaEslabonFuturo) }),
  c({ id: 'escenarios.pesos', grupo: 'escenarios', letra: 'escenarios', orden: 73, pregunta: '¿Qué tanto le cree a cada escenario? Ponga un peso a cada uno; si no sabe, dígalo y no se inventa ninguno.', origenPregunta: 'Estratega 360 RF-50 (pesos de quien decide); sin pesos solo se recomienda la que domina', piezas: ['escenarios', 'estratega'], valor: esquemaPesos }),
  c({ id: 'escenarios.topeCaja', grupo: 'escenarios', letra: 'escenarios', orden: 74, pregunta: '¿Cuánto es lo más que puede perder de caja frente a la mejor opción sin que el negocio peligre?', origenPregunta: 'Estratega 360 RF-52 (tope de caja)', piezas: ['escenarios', 'estratega'], valor: centavos }),
];

export const CAMPO_POR_ID: ReadonlyMap<string, Campo> = new Map(CAMPOS.map((x) => [x.id, x]));

export function campo(idCampo: string): Campo {
  const x = CAMPO_POR_ID.get(idCampo);
  if (!x) throw new Error(`campo fuera del esquema del expediente: ${idCampo}`);
  return x;
}

export type CanalObservado = z.output<typeof esquemaCanalObservado>;
export type SegmentoDeclarado = z.output<typeof esquemaSegmentoDeclarado>;
export type Eslabon = z.output<typeof esquemaEslabon>;
export type EslabonFuturo = z.output<typeof esquemaEslabonFuturo>;
export type PlanDeVida = z.output<typeof esquemaPlanDeVida>;
export type ChoqueCitadoDato = z.output<typeof esquemaChoqueCitado>;
