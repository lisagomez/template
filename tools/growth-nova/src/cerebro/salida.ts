/**
 * La entrega del cerebro (PRP-025, fase 2): esquemas estrictos de cada propuesta y de la entrega entera. Una propuesta
 * va completa o no va: su tipo del catálogo, el objeto por su id del export, las lecturas que la sostienen con sus
 * huellas, el efecto esperado con su rango del 90 % y el supuesto del que depende, la seguridad de una afirmación dicha,
 * las banderas, la regla que la refutaría con la semana en que se revisa, y su huella. Lo que no está en el esquema no
 * sale, y lo que falta no pasa (contraprueba en `pruebas/cerebro-propuestas.ts`).
 */
import { z } from 'zod';
import { TIPOS_DE_PROPUESTA, TIPOS_NO_APROBABLES, type TipoDePropuesta } from './catalogo.js';

const FECHA = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const HUELLA = z.string().regex(/^sha256:[0-9a-f]{64}$/);
const num = z.number().finite();

export const LECTURAS = ['clinica', 'semanas', 'embudo', 'componentes', 'prueba_ab'] as const;
export type NombreDeLectura = (typeof LECTURAS)[number];

/** Lista cerrada: lo que el cliente tiene que saber de la propuesta antes de aprobarla. */
export const BANDERAS = [
  'correlacional', 'causal_en_la_prueba', 'reversible', 'usa_presupuesto_existente', 'rf77_sube_un_presupuesto', 'techo_optimista',
  'calidad_del_contacto_de_la_campana', 'calidad_del_contacto_no_medida', 'valor_del_periodo', 'reduce_alcance', 'lo_gastado_no_vuelve',
  'temporada', 'regulacion_sanitaria', 'supone_la_meta', 'fuera_de_meta', 'no_mide_hasta_el_estudio',
] as const;

/** Sin efecto: miden o corrigen la medición; lo que traen se sabe con el export siguiente. */
export const TIPOS_SIN_EFECTO: readonly TipoDePropuesta[] = ['corregir_medicion', 'medir_incrementalidad', 'lanzar_prueba_ab', 'seguir_midiendo'];
/** Con un efecto que depende de un supuesto: el texto del efecto lo nombra en la misma línea. */
export const TIPOS_CON_SUPUESTO: readonly TipoDePropuesta[] = ['pausar_anuncio', 'mover_presupuesto', 'mejorar_asistencia', 'bajar_gasto'];
/** Lo observado (un veredicto del MER, un aviso de la carga) no lleva probabilidad. */
export const TIPOS_SIN_SEGURIDAD: readonly TipoDePropuesta[] = ['corregir_medicion', 'bajar_gasto', 'medir_incrementalidad', 'seguir_midiendo'];

const objeto = z.strictObject({ nivel: z.enum(['anuncio', 'conjunto', 'cuenta', 'clinica', 'celda', 'componente']), id: z.string().min(1) });

/** Los cambios que pide una propuesta, con su valor de y para: la orden sale de aquí, y el seguimiento los busca en el export. */
export const esquemaCambios = z.array(z.strictObject({
  objeto: z.string().min(1), campo: z.enum(['estado', 'presupuesto_diario', 'prueba']),
  de: z.union([num, z.string().min(1)]), para: z.union([num, z.string().min(1)]),
}));

/** La regla que refutaría la propuesta, fijada bajo su huella antes de aprobarse: el seguimiento la aplica tal cual. */
export const esquemaRefutacion = z.strictObject({
  metrica: z.string().min(1), objeto: z.string().min(1), seRefutaSi: z.enum(['menor_que', 'mayor_que', 'no_aparece', 'sigue_el_aviso']),
  umbral: num.nullable(), revisaConSemana: FECHA, texto: z.string().min(1),
});

export const esquemaPropuesta = z.strictObject({
  /** «P-» y hexadecimal: legible, y nunca una «T» con dígitos, que `verify:gobernanza` lee como caso. */
  id: z.string().regex(/^P-[0-9a-f]{4,16}$/),
  huella: HUELLA,
  tipo: z.enum(TIPOS_DE_PROPUESTA),
  semana: FECHA,
  semaforo: z.enum(['actuar', 'vigilar', 'esperar']),
  objeto,
  motivo: z.string().min(1),
  accion: z.string().min(1),
  /** Los cambios que pide, con su valor de y para: la orden sale de aquí. */
  cambios: esquemaCambios,
  /** Sobre qué objetos obra: la regla de coherencia los cruza entre propuestas. */
  objetos: z.strictObject({ recibe: z.array(z.string()), pausa: z.array(z.string()), prueba: z.array(z.string()), cansado: z.array(z.string()) }),
  sostienen: z.array(z.strictObject({ lectura: z.enum(LECTURAS), huella: HUELLA })),
  efecto: z.strictObject({
    metrica: z.string().min(1), unidad: z.string().min(1), rango: z.tuple([num, num, num]),
    supuesto: z.string().min(1).nullable(), texto: z.string().min(1),
  }).nullable(),
  seguridad: z.strictObject({ afirmacion: z.string().min(1), probabilidad: z.number().min(0).max(1), muestras: z.number().int().positive(), texto: z.string().min(1) }).nullable(),
  banderas: z.array(z.enum(BANDERAS)),
  refutacion: esquemaRefutacion.nullable(),
  /** Por qué espera: la coherencia, la k de la semana o la falta de evidencia. Solo en «esperar». */
  espera: z.string().min(1).nullable(),
}).superRefine((p, ctx) => {
  const mal = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
  if (p.semaforo === 'actuar' && TIPOS_NO_APROBABLES.includes(p.tipo)) mal('semaforo', `${p.tipo} no se aprueba`);
  if ((p.semaforo === 'esperar') !== (p.espera != null)) mal('espera', 'solo «esperar» dice por qué espera, y siempre lo dice');
  if (p.tipo !== 'seguir_midiendo' && !p.refutacion) mal('refutacion', 'sin la regla que la refutaría');
  if (p.tipo !== 'seguir_midiendo' && !p.sostienen.length) mal('sostienen', 'sin las lecturas que la sostienen');
  if (!TIPOS_SIN_EFECTO.includes(p.tipo) && !p.efecto) mal('efecto', 'sin el efecto esperado');
  if (!TIPOS_SIN_SEGURIDAD.includes(p.tipo) && !p.seguridad) mal('seguridad', 'sin la seguridad de su afirmación');
  if (TIPOS_CON_SUPUESTO.includes(p.tipo) && !p.efecto?.supuesto) mal('efecto', 'su efecto depende de un supuesto y no lo nombra');
  if (p.efecto && !(p.efecto.rango[0] <= p.efecto.rango[1] && p.efecto.rango[1] <= p.efecto.rango[2])) mal('efecto', 'el rango no va de menor a mayor');
});
export type Propuesta = z.output<typeof esquemaPropuesta>;

/** Si una orden se ve aplicada, leído del export: «no se puede saber» cuando el export no lo muestra; «todavía no» sin semanas después. */
export const APLICADA = ['si', 'no', 'no_se_puede_saber', 'todavia_no'] as const;
/** El resultado frente a la regla de la orden, en la semana en que se revisa. */
export const RESULTADOS = ['se_sostiene', 'refutada', 'no_concluyente', 'pendiente', 'no_se_puede_saber'] as const;
/** Va en todo seguimiento: ninguno sale de una prueba con reparto al azar. */
export const ANTES_Y_DESPUES = 'Antes y después, no causa: la temporada y el resto de la cuenta también cambian.';

/** El seguimiento de una orden abierta (fase 6): si se ve aplicada y qué dio frente a su regla. */
export const esquemaSeguimiento = z.strictObject({
  orden: z.string().regex(/^O-[0-9a-f]{12}$/),
  propuesta: HUELLA,
  id: z.string().regex(/^P-[0-9a-f]{4,16}$/),
  tipo: z.enum(TIPOS_DE_PROPUESTA),
  objeto: z.string().min(1),
  aplicada: z.enum(APLICADA),
  /** Cómo se leyó del export, o por qué no se puede saber. */
  comoSeSabe: z.string().min(1),
  resultado: z.enum(RESULTADOS),
  /** La métrica de la regla en la semana de revisión, con su rango del 90 % (o el valor observado, tres veces). */
  observado: z.strictObject({ metrica: z.string().min(1), objeto: z.string().min(1), semana: FECHA, rango: z.tuple([num, num, num]), umbral: num }).nullable(),
  texto: z.string().min(1),
  alcance: z.literal(ANTES_Y_DESPUES),
}).superRefine((x, ctx) => {
  // Lo que aparece o no (una prueba, un aviso) se juzga sin cifra; lo no concluyente es siempre un rango que cruza el umbral.
  const medido = x.resultado === 'se_sostiene' || x.resultado === 'refutada' || x.resultado === 'no_concluyente';
  if (x.observado && !medido) ctx.addIssue({ code: 'custom', path: ['observado'], message: 'un resultado sin medir no observa nada' });
  if (x.resultado === 'no_concluyente' && !x.observado) ctx.addIssue({ code: 'custom', path: ['observado'], message: 'no concluyente sin el rango que cruza el umbral' });
  if (x.observado && !(x.observado.rango[0] <= x.observado.rango[1] && x.observado.rango[1] <= x.observado.rango[2])) ctx.addIssue({ code: 'custom', path: ['observado'], message: 'el rango no va de menor a mayor' });
});
export type Seguimiento = z.output<typeof esquemaSeguimiento>;

export const esquemaEntregaDePropuestas = z.strictObject({
  tipo: z.literal('propuestas'),
  semana: FECHA,
  catalogo: z.strictObject({ version: z.string().min(1), huella: HUELLA }),
  lecturas: z.strictObject(Object.fromEntries(LECTURAS.map((l) => [l, HUELLA.nullable()])) as Record<NombreDeLectura, z.ZodNullable<typeof HUELLA>>),
  propuestas: z.array(esquemaPropuesta).min(1),
  /** Cada orden abierta que leyó la entrega, con su seguimiento. Lo que ya tiene una orden abierta no se vuelve a proponer. */
  seguimiento: z.array(esquemaSeguimiento),
  /** Lo que no se evaluó y por qué: sin umbral medido o sin la lectura que pide. */
  noEvaluados: z.array(z.strictObject({ tipo: z.enum(TIPOS_DE_PROPUESTA), motivo: z.string().min(1) })),
  alcance: z.string().min(1),
}).superRefine((e, ctx) => {
  const ids = e.propuestas.map((p) => p.id), huellas = e.propuestas.map((p) => p.huella);
  if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', path: ['propuestas'], message: 'dos propuestas con el mismo id corto' });
  if (new Set(huellas).size !== huellas.length) ctx.addIssue({ code: 'custom', path: ['propuestas'], message: 'dos propuestas con la misma huella' });
  if (e.propuestas.some((p) => p.semana !== e.semana)) ctx.addIssue({ code: 'custom', path: ['propuestas'], message: 'una propuesta de otra semana' });
  const ordenes = e.seguimiento.map((x) => x.orden);
  if (new Set(ordenes).size !== ordenes.length) ctx.addIssue({ code: 'custom', path: ['seguimiento'], message: 'una orden seguida dos veces' });
});
export type EntregaDePropuestas = z.output<typeof esquemaEntregaDePropuestas>;

export const ALCANCE_PROPUESTAS = 'Reglas deterministas del catálogo sobre las lecturas de esta semana, sin modelo de lenguaje. Lo que sale de componentes o de anuncios del mismo conjunto es correlacional: Meta reparte cada anuncio a quien predice que responderá. Solo una prueba A/B habla de causa, y dentro de la prueba. El seguimiento de una orden compara antes y después, no causa: la temporada y el resto de la cuenta también cambian. Nada se aplica en Meta desde aquí: lo aprobado sale como orden en modo manual.';
