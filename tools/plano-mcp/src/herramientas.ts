/**
 * Lo que un agente puede hacer en Plano (spec 016, RF-58), una sola vez para el servidor MCP y para el CLI: ver las
 * páginas de su negocio, generar desde un brief, leer y ajustar una página, pedir que el trío reescriba una sección,
 * comparar versiones, comentar, pedir la revisión del Supervisor y pedir un video.
 *
 * Aprobar, publicar y entregar un video **no están aquí** (decisión 3 del PRP-015): ningún agente los ve como opción. Si
 * alguno los pide a mano con su credencial, Plano los rechaza y los deja en la bitácora del negocio.
 *
 * Cada entrada se valida con su esquema antes de salir (el mismo que el servidor MCP anuncia), y lo que vuelve se
 * resume: lo que un agente necesita para decidir lo siguiente, sin las direcciones internas de la galería.
 */
import { z } from 'zod';
import type { ClientePlano } from './cliente.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const pagina = z.string().regex(UUID, 'el identificador de una página (un UUID, de plano_paginas)').describe('El identificador de la página, de plano_paginas.');
const pedido = z.string().regex(/^[0-9a-f-]{1,64}$/, 'el identificador del pedido, de plano_genera').describe('El identificador del pedido, de plano_genera.');
const slug = z.string().regex(/^[a-z0-9-]{1,64}$/, 'un nicho del negocio (de plano_paginas)');
const ETAPAS = ['descubre', 'compara', 'decide'] as const;

export interface Herramienta {
  /** El nombre en MCP. */
  readonly nombre: string;
  /** El comando del CLI. */
  readonly comando: string;
  readonly descripcion: string;
  readonly entrada: z.ZodObject;
  /** Los argumentos del CLI que van sin `--nombre`, en orden. */
  readonly posicionales: readonly string[];
  ejecuta(c: ClientePlano, a: Record<string, unknown>): Promise<unknown>;
}

// --- Lo que vuelve, resumido --------------------------------------------------------------------------------------
interface VistaPanel {
  negocios: { slug: string; nombre: string; nichos: { slug: string; nombre: string }[] }[];
  paginas: { landing: string | null; titulo: string; etapa: string; estado: string; madre: boolean; diseno: string | null; origen: string; motivo: string | null }[];
}
interface VistaPedido { id: string; estado: string; fase: string; pregunta: unknown; rechazo: unknown; tareas: { taskId: string; titulo: string; etapa: string; estado: string; motivo: string | null }[]; porConfirmar?: string[] }
interface VistaEditor {
  landing: { id: string; titulo: string };
  negocio: string;
  version: { numero: number; autor: string; cuando: string };
  historial: { numero: number; que: string; agente: string | null; veredicto: string | null; aprobada: boolean }[];
  comentarios: { bloque: number | null; seccion: string | null; texto: string; agente: string | null; cerrado: unknown }[];
  revisionEnCola: boolean;
  ranuras: { ruta: string; bloque: number | null; campo: string; valor: string | null }[];
  bloques: { indice: number; nombre: string; reescribible: boolean }[];
  revision: { version: number; veredicto: string; gates: number; pasados: number; hallazgos: { regla: string; evidencia: string }[] } | null;
  porConfirmar: { pendientes: string[]; ranuras: { ruta: string }[] };
  aprobacion: { vigente: boolean } | null;
  reescritura: { estado?: string; vigente: boolean } | null;
}
interface VistaVideos {
  videos: { id: string; version: number; estado: string; guion: { texto: string }[]; tratamiento: { idea: string } }[];
  encargos: { id: string; version: number; estado: string; intentos: number; motivo: string | null }[];
}

const resumePedido = (p: VistaPedido) => ({
  pedido: p.id, estado: p.estado, fase: p.fase, pregunta: p.pregunta ?? null, rechazo: p.rechazo ?? null,
  paginas: p.tareas.map((t) => ({ tarea: t.taskId, titulo: t.titulo, etapa: t.etapa, estado: t.estado, motivo: t.motivo })),
  ...(p.porConfirmar?.length ? { porConfirmar: p.porConfirmar } : {}),
});

export function resumePagina(v: VistaEditor) {
  const pendientes = new Set(v.porConfirmar.ranuras.map((r) => r.ruta));
  return {
    pagina: v.landing.id, titulo: v.landing.titulo, negocio: v.negocio,
    version: v.version.numero, aprobada: v.aprobacion?.vigente ?? false,
    secciones: v.bloques.map((b) => ({ bloque: b.indice, nombre: b.nombre, reescribible: b.reescribible })),
    textos: v.ranuras.map((r) => ({ bloque: r.bloque, campo: r.campo, ruta: r.ruta, valor: r.valor, ...(pendientes.has(r.ruta) ? { porConfirmar: true } : {}) })),
    faltan: v.porConfirmar.pendientes,
    revision: v.revision
      ? { version: v.revision.version, veredicto: v.revision.veredicto, reglas: `${v.revision.pasados}/${v.revision.gates}`, hallazgos: v.revision.hallazgos.map((h) => `${h.regla}: ${h.evidencia}`) }
      : null,
    revisionEnCola: v.revisionEnCola,
    reescritura: v.reescritura,
    comentarios: v.comentarios.map((c) => ({ seccion: c.seccion ?? 'la página', texto: c.texto, de: c.agente ? `el agente ${c.agente}` : 'una persona', abierto: !c.cerrado })),
    historial: v.historial.slice(0, 5).map((h) => ({ version: h.numero, que: h.que, agente: h.agente, veredicto: h.veredicto, aprobada: h.aprobada })),
  };
}

const deEditor = async (c: ClientePlano, id: string, sub = '') => `/editor/${(await c.negocio()).slug}/${id}${sub}`;

// --- Las herramientas ---------------------------------------------------------------------------------------------
export const HERRAMIENTAS: readonly Herramienta[] = [
  {
    nombre: 'plano_paginas', comando: 'paginas', posicionales: [],
    descripcion: 'Las páginas del negocio de esta credencial (el único que ve), con su estado, y los nichos con que se pueden generar más.',
    entrada: z.strictObject({}),
    async ejecuta(c) {
      const p = await c.pide<VistaPanel>('GET', '');
      const n = p.negocios[0];
      return {
        negocio: n ? { slug: n.slug, nombre: n.nombre, nichos: n.nichos } : null,
        paginas: p.paginas.filter((x) => x.landing).map((x) => ({ pagina: x.landing, titulo: x.titulo, etapa: x.etapa, estado: x.estado, madre: x.madre, diseno: x.diseno, origen: x.origen, motivo: x.motivo })),
        enCurso: p.paginas.filter((x) => !x.landing).map((x) => ({ titulo: x.titulo, etapa: x.etapa, estado: x.estado, motivo: x.motivo })),
      };
    },
  },
  {
    nombre: 'plano_genera', comando: 'genera', posicionales: [],
    descripcion: 'Pide borradores desde un brief: los nichos (de plano_paginas), las etapas y, si los hay, de dónde llega la gente, qué se le pide y sus objeciones. Lo que trae una cifra, una promesa o un testimonio queda POR CONFIRMAR. Devuelve el pedido: se sigue con plano_pedido. Nada se aprueba ni se publica.',
    entrada: z.strictObject({
      nichos: z.array(slug).max(12).default([]).describe('Los nichos que se generan, por su identificador.'),
      madre: z.boolean().default(false).describe('Si también se genera la página madre, que lleva a cada nicho.'),
      etapas: z.array(z.enum(ETAPAS)).min(1).max(3).default(['descubre']).describe('descubre, compara o decide.'),
      diseno: z.enum(['mosaico', 'portada', 'video-lateral', 'video-central']).optional(),
      origen: z.string().max(200).default('').describe('De dónde llega la gente.'),
      conversion: z.string().max(200).default('').describe('Qué se le pide que haga.'),
      objeciones: z.array(z.string().min(1).max(200)).max(8).default([]),
    }),
    async ejecuta(c, a) {
      const { slug: inquilino } = await c.negocio();
      const brief = {
        inquilino, madre: a.madre, nichos: a.nichos, etapas: a.etapas, ...(a.diseno ? { diseno: a.diseno } : {}),
        contexto: { origen: a.origen, conversion: a.conversion, objeciones: a.objeciones },
      };
      return resumePedido(await c.pide<VistaPedido>('POST', '', brief));
    },
  },
  {
    nombre: 'plano_pedido', comando: 'pedido', posicionales: ['pedido'],
    descripcion: 'Cómo va un pedido de plano_genera: su fase, lo que pregunta el Orquestador (si pregunta) y sus páginas.',
    entrada: z.strictObject({ pedido }),
    async ejecuta(c, a) { return resumePedido(await c.pide<VistaPedido>('GET', `/${(await c.negocio()).slug}/${String(a.pedido)}`)); },
  },
  {
    nombre: 'plano_contesta', comando: 'contesta', posicionales: ['pedido', 'texto'],
    descripcion: 'Contesta lo que preguntó el Orquestador en un pedido (hasta 200 caracteres).',
    entrada: z.strictObject({ pedido, texto: z.string().trim().min(1).max(200) }),
    async ejecuta(c, a) { return resumePedido(await c.pide<VistaPedido>('POST', `/${(await c.negocio()).slug}/${String(a.pedido)}`, { texto: a.texto })); },
  },
  {
    nombre: 'plano_pagina', comando: 'pagina', posicionales: ['pagina'],
    descripcion: 'Una página: su versión, sus secciones, sus textos (con la ruta para ajustarlos), lo que falta, la última revisión del Supervisor, los comentarios y sus últimas versiones.',
    entrada: z.strictObject({ pagina }),
    async ejecuta(c, a) { return resumePagina(await c.pide<VistaEditor>('GET', await deEditor(c, String(a.pagina)))); },
  },
  {
    nombre: 'plano_ajusta', comando: 'ajusta', posicionales: ['pagina'],
    descripcion: 'Cambia un texto de una página: la ruta del texto (de plano_pagina) y el texto nuevo, sobre la versión que leíste (base). Si la página cambió desde entonces, Plano lo dice y no pisa nada. Queda como versión nueva a nombre de este agente; el Supervisor la revisa solo.',
    entrada: z.strictObject({
      pagina, base: z.coerce.number().int().min(1).describe('La versión que leíste.'),
      ruta: z.string().min(1).max(200).describe('La ruta del texto, de plano_pagina.'), texto: z.string().max(2000),
    }),
    async ejecuta(c, a) {
      const cuerpo = { base: a.base, accion: { tipo: 'parche', parche: { op: 'texto', ruta: a.ruta, texto: a.texto } } };
      return resumePagina(await c.pide<VistaEditor>('POST', await deEditor(c, String(a.pagina)), cuerpo));
    },
  },
  {
    nombre: 'plano_reescribe', comando: 'reescribe', posicionales: ['pagina', 'bloque'],
    descripcion: 'Pide al trío que proponga otra redacción de una sección (su número, de plano_pagina). Es una propuesta: se ve en plano_pagina y no cambia la página hasta que una persona la acepta.',
    entrada: z.strictObject({ pagina, bloque: z.coerce.number().int().min(0).max(40) }),
    async ejecuta(c, a) { return resumePagina(await c.pide<VistaEditor>('POST', await deEditor(c, String(a.pagina), '/reescritura'), { bloque: a.bloque })); },
  },
  {
    nombre: 'plano_compara', comando: 'compara', posicionales: ['pagina', 'a', 'b'],
    descripcion: 'Qué cambió entre dos versiones de una página.',
    entrada: z.strictObject({ pagina, a: z.coerce.number().int().min(1), b: z.coerce.number().int().min(1) }),
    async ejecuta(c, a) { return c.pide('GET', await deEditor(c, String(a.pagina), `/compara/${String(a.a)}/${String(a.b)}`)); },
  },
  {
    nombre: 'plano_comenta', comando: 'comenta', posicionales: ['pagina', 'texto'],
    descripcion: 'Deja un comentario en una página, en una sección (su número) o en la página entera. Lo ven el laboratorio y el negocio; lo cierra una persona.',
    entrada: z.strictObject({ pagina, texto: z.string().trim().min(1).max(2000), bloque: z.coerce.number().int().min(0).max(40).optional() }),
    async ejecuta(c, a) { return resumePagina(await c.pide<VistaEditor>('POST', await deEditor(c, String(a.pagina), '/comentarios'), { bloque: a.bloque ?? null, texto: a.texto })); },
  },
  {
    nombre: 'plano_revisa', comando: 'revisa', posicionales: ['pagina'],
    descripcion: 'Pide la revisión del Supervisor de la versión actual y espera su veredicto (puede tardar un par de minutos: mide la página en un navegador real). Revisar no aprueba: aprobar lo hace una persona.',
    entrada: z.strictObject({ pagina }),
    async ejecuta(c, a) { return resumePagina(await c.pide<VistaEditor>('POST', await deEditor(c, String(a.pagina), '/revision'), {}, 200_000)); },
  },
  {
    nombre: 'plano_pide_video', comando: 'video', posicionales: ['pagina'],
    descripcion: 'Encarga el video de la versión actual de una página (hasta 30 segundos, 9:16 y 16:9, con la voz de su guion). Con otraIdea, uno con otra idea que los anteriores. Lo hace el trío del video; se sigue con plano_videos. Aprobarlo y descargarlo lo hace una persona.',
    entrada: z.strictObject({ pagina, otraIdea: z.boolean().default(false) }),
    async ejecuta(c, a) { return c.pide('POST', `/videos/${(await c.negocio()).slug}/${String(a.pagina)}`, { otraIdea: a.otraIdea }); },
  },
  {
    nombre: 'plano_videos', comando: 'videos', posicionales: ['pagina'],
    descripcion: 'Los videos de una página y sus encargos en curso: estado, versión, idea y guion.',
    entrada: z.strictObject({ pagina }),
    async ejecuta(c, a) {
      const v = await c.pide<VistaVideos>('GET', `/videos/${(await c.negocio()).slug}/${String(a.pagina)}`);
      return {
        videos: v.videos.map((x) => ({ video: x.id, version: x.version, estado: x.estado, idea: x.tratamiento.idea, guion: x.guion.map((f) => f.texto) })),
        encargos: v.encargos.map((e) => ({ encargo: e.id, version: e.version, estado: e.estado, intentos: e.intentos, motivo: e.motivo })),
      };
    },
  },
];

export const porNombre = new Map(HERRAMIENTAS.map((h) => [h.nombre, h]));
export const porComando = new Map(HERRAMIENTAS.map((h) => [h.comando, h]));

/** La entrada validada con el esquema de la herramienta, o el primer problema dicho en palabras. */
export function validaEntrada(h: Herramienta, crudo: unknown): { ok: true; datos: Record<string, unknown> } | { ok: false; motivo: string } {
  const r = h.entrada.safeParse(crudo ?? {});
  if (r.success) return { ok: true, datos: r.data };
  const p = r.error.issues[0];
  return { ok: false, motivo: `${p?.path.length ? `${p.path.join('.')}: ` : ''}${p?.message ?? 'entrada inválida'}` };
}

/** El esquema que anuncia el servidor MCP: el mismo con que se valida. */
export const esquemaJson = (h: Herramienta) => z.toJSONSchema(h.entrada, { io: 'input' }) as Record<string, unknown>;
