/**
 * El puente del panel de la app. Los secretos del trío nacen al arrancar y solo los tiene este proceso, así que la
 * app llega aquí, y aquí se conversa con el Orquestador igual que lo haría otro agente por A2A. Crear no es aprobar:
 * aprobar sigue en «Espera tu clic», con la huella a la vista. Nada de esto sale de 127.0.0.1.
 *
 * Cada petición trae la persona que firmó la app (`x-plano-persona`, spec 016 RF-1): sin firma válida para ese método y
 * esa ruta responde 401. Cada persona ve solo los negocios de los que es miembro (RF-2); lo demás no existe (RF-3).
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { LibroDeGasto, listaArchivos, motivoSinMargen, resumen, type Veredicto } from '../../trio/dist/index.js';
import type { ClienteA2A, VistaTarea } from '../../trio/dist/a2a/index.js';
import {
  DISENOS, Expediente, cargaInquilinos, entradaDeContexto, escribePaquete, esquemaBrief, faltaMarca, pedidoDeBrief, renderiza, resuelveMarca,
  type Diseno, type Especificacion,
} from '../dist/index.js';
import { ErrorAlmacen, almacenArchivo, archivoDeAcceso, type ArchivoDeAcceso, type PuertoAlmacen } from '../dist/almacen/index.js';
import { CABECERA_AGENTE, CABECERA_PERSONA, verificaAgente, verificaPersona } from '../dist/sesion/index.js';
import { creaAcceso } from './acceso.ts';
import { creaMarca, revisorConFicha } from './marca.ts';
import { creaImagenes } from './imagenes.ts';
import { creaVideos, type OpcionesVideos } from './videos.ts';
import { creaAgentes } from './agentes.ts';
import { accionDeAgente, resultadoDe } from './entrada-agente.ts';
import { creaExternos } from './externos.ts';
import type { MediosExternos } from '../../plano-video/dist/index.js';
import { recursosDe } from './recursos.ts';
import { quienDe, quienDeAgente, type Quien } from './quien.ts';
import { solicitudDe, type TareaVista } from '../evidencia/pide.ts';
import { DATOS, REPO, rutas, topesDe } from './comun.ts';
import type { FilaGaleria, Matriz } from './galeria.ts';
import { AUTOR_LABORATORIO, creaEditor } from './editor.ts';
import { creaPlantillas, type LandingPropia } from './plantillas.ts';
import { creaContactos } from './contactos.ts';
import { creaPublicacion } from './publicacion.ts';
import { resolveTxt } from 'node:dns/promises';
import { publicacionArchivo } from '../dist/publicacion/index.js';
import { creaReescritor } from './reescritura.ts';
import { creaRevisor } from './revision.ts';
import { leeJson, responde } from './http.ts';
import { capturaPagina, creaMedidor, sirveCarpeta } from './medidor.ts';

const texto = (max: number) => z.string().trim().max(max);

export const esquemaPedido = z.strictObject({
  inquilino: z.string().regex(/^[a-z0-9-]+$/),
  etapas: z.array(z.enum(['descubre', 'compara', 'decide'])).min(1).max(3),
  madre: z.boolean(),
  /** Cómo se ve. La app de antes no lo manda: mosaico. */
  diseno: z.enum(DISENOS).default('mosaico'),
  contexto: z.strictObject({ origen: texto(200), conversion: texto(200), objeciones: z.array(texto(200).min(1)).max(8) }),
});
export type PedidoNuevo = z.output<typeof esquemaPedido>;

const esquemaRespuesta = z.strictObject({ texto: texto(200).min(1) });

const sinFunnel = (p: PedidoNuevo) => !p.contexto.origen && !p.contexto.conversion && p.contexto.objeciones.length === 0 && p.etapas.join() === 'descubre';

/** Sin nada del funnel y solo `descubre` va sin contexto: la página neutra, que dice qué le faltó. Otra etapa hay que declararla. */
export const entradaDe = (p: PedidoNuevo): Record<string, unknown> => entradaDeContexto(p.etapas, p.madre, p.diseno, p.contexto);

/** Lo que se contesta depende de lo que se espera: sin marca llega una liga o una frase, y lo demás es un «sí» o una corrección. */
export function respuestaDe(fase: string, respuesta: string): Record<string, unknown> {
  if (fase !== 'espera_marca') return { respuesta };
  return /^https?:\/\//i.test(respuesta) ? { liga: respuesta } : { frase: respuesta };
}

/** Una página pedida aquí puede repetir nicho y etapa de una de la matriz: lleva su lote para no pisarle la captura. */
export const nombreCaptura = (f: FilaGaleria) => (f.lote ? `${f.lote}--${f.task_id}` : `${f.inquilino}--${f.nicho ?? 'madre'}--${f.etapa}${f.sinContexto ? '--sin-contexto' : ''}`);

/** Qué hace la página, leído de su paquete: con formulario deja datos (Opt-in); sin él lleva a una cita o a WhatsApp (Sales). */
export const tipoDeHtml = (html: string): 'opt-in' | 'sales' => (/<form[\s>]/.test(html) ? 'opt-in' : 'sales');

/** Cómo se ve, leído de la clase del cuerpo. Las páginas de antes no la llevan: mosaico. */
export const disenoDeHtml = (html: string): Diseno => {
  const d = /<body class="d-([a-z-]+)/.exec(html)?.[1];
  return (DISENOS as readonly string[]).includes(d ?? '') ? (d as Diseno) : 'mosaico';
};

/** Una petición de otra página del navegador trae `Origin`; la de la app, servidor a servidor, no. El `Host` frena el rebinding de DNS. */
export const permitida = (h: IncomingMessage['headers'], galeria: string) => !h.origin && h.host === new URL(galeria).host;

interface Registro { readonly inquilino: string; readonly id: string; readonly contextId: string; readonly sinContexto: boolean }
interface Traza { fila: { resultado: { worktree: string } | null; veredicto: Veredicto | null } }

export interface OpcionesPanel {
  readonly cliente: ClienteA2A;
  /** Lo dice el panel: con plantillas el texto no es de modelo y no se gasta. */
  readonly redactor: 'modelo' | 'plantillas';
  readonly galeria: string;
  readonly datos?: string;
  /** Dónde quedan las landings que se editan. Sin decirlo, en archivos junto a los datos del laboratorio. */
  readonly almacen?: PuertoAlmacen;
  /** La llave con que la app firma a la persona. Sin ella no se atiende nada de `/api/`. */
  readonly llave: string | null;
  /** El proceso de medios del video (fase 7b): el único con las llaves de los servicios externos. Sin él, todo local. */
  readonly medios?: MediosExternos | null;
  /** Las pruebas: medir sin Chromium. Sin decirlo, el medidor real. */
  readonly medir?: Parameters<typeof creaRevisor>[0]['medir'];
  /** Las pruebas: un trío del video sin navegador ni voz, y si está listo. */
  readonly video?: Pick<OpcionesVideos, 'trio' | 'listo' | 'finales'>;
}

export interface Panel {
  /** La matriz guardada con el estado vivo del Orquestador y las páginas pedidas desde el panel. */
  actual(base: Matriz): Promise<Matriz>;
  atiende(req: IncomingMessage, res: ServerResponse, ruta: string, base: () => Matriz): Promise<void>;
  /**
   * Lo público, que no pasa por el candado del panel: la vista de laboratorio de una landing aprobada (con su formulario)
   * y lo que pregunta Caddy antes de emitir un certificado.
   */
  sitio(req: IncomingMessage, res: ServerResponse, ruta: string): Promise<boolean>;
}

/** `rechazada` también: el Supervisor la devolvió y el Ejecutor puede volver a intentar, con otro paquete. */
const EN_VUELO = new Set(['recibida', 'en_ejecucion', 'en_revision', 'rechazada']);

/**
 * Una página terminada entra al almacén como landing, y su versión 1 es lo que generó el trío: así se puede editar
 * sin regenerarla. Con el mismo task cae en la misma landing. Una en vuelo todavía no, y una especificación que el
 * almacén no acepta se queda sin landing en vez de tumbar el panel.
 */
export async function registraLanding(almacen: PuertoAlmacen, volumen: string, f: FilaGaleria, titulo: string, cuando: string): Promise<string | null> {
  if (!f.worktree || EN_VUELO.has(f.estado)) return null;
  const archivo = join(volumen, f.worktree, 'revision/especificacion.json');
  if (!existsSync(archivo)) return null;
  const especificacion: unknown = JSON.parse(readFileSync(archivo, 'utf8'));
  try {
    const l = await almacen.crea({ inquilino: f.inquilino, titulo, origen: `trio:${f.task_id}`, especificacion: especificacion as Especificacion, autor: 'trío', agente: 'trío', cuando });
    return l.id;
  } catch (e) {
    if (e instanceof ErrorAlmacen) return null;
    throw e;
  }
}

const pesoDe = (dir: string) => listaArchivos(dir).filter((a) => a.startsWith('sitio/')).reduce((n, a) => n + statSync(join(dir, a)).size, 0);

export function creaPanel(o: OpcionesPanel): Panel {
  const r = rutas(o.datos ?? DATOS);
  const expediente = new Expediente(r.expediente);
  // El corpus tal cual, y lo que ven los servicios: el corpus con lo que agregó la ficha de cada negocio (fase 3).
  const corpus = cargaInquilinos({ repo: REPO });
  const negocios = new Map(corpus);
  const archivo = join(r.salida, 'pedidos-del-panel.json');
  const almacen = o.almacen ?? almacenArchivo(r.landings);
  const archivoAcceso: ArchivoDeAcceso | undefined = o.almacen ? undefined : archivoDeAcceso(r.landings);
  const acceso = creaAcceso({ almacen, negocios, archivo: archivoAcceso });
  const landings = new Map<string, string>();
  const revisor = revisorConFicha(creaRevisor({ repo: REPO, carpeta: join(o.datos ?? DATOS, 'revisiones'), negocios, medir: o.medir ?? creaMedidor().medir, almacen }), almacen, corpus, negocios);
  const reescritor = creaReescritor({ cliente: o.cliente, negocios, volumen: r.volumen, expediente: r.expediente, gasto: r.gasto, autor: AUTOR_LABORATORIO });
  const editor = creaEditor({ almacen, negocios, repo: REPO, revisor, reescritor, revisaSola: { esperaMs: 3000 } });
  const marcaDe = (slug: string) => {
    const e = resuelveMarca(negocios.get(slug)?.marca ?? null, expediente.leeMarca(slug));
    return e.estado === 'confirmada' ? e.marca : null;
  };
  const plantillas = creaPlantillas({ almacen, negocios, marcaDe });
  const marca = creaMarca({ almacen, corpus, negocios, marcaDe, guardaMarca: (slug, m) => { expediente.guardaMarca(slug, m); } });
  const imagenes = creaImagenes({ almacen, existe: (slug) => corpus.has(slug) });
  const videos = creaVideos({ almacen, negocios, repo: REPO, carpeta: join(o.datos ?? DATOS, 'videos'), ...(o.medios ? { externos: o.medios } : {}), ...(o.video ?? {}) });
  const agentes = creaAgentes({ almacen, negocios });
  const externos = creaExternos({ almacen, negocios, medios: o.medios ?? null });
  const contactos = creaContactos({ almacen, negocios, repo: REPO, raiz: join(o.datos ?? DATOS, 'contactos'), puerto: Number(new URL(o.galeria).port) });
  const publicacion = creaPublicacion({
    almacen, negocios, repo: REPO, revisor, resuelveTxt: resolveTxt,
    puerto: publicacionArchivo(join(o.datos ?? DATOS, 'publicacion')), sitios: join(o.datos ?? DATOS, 'sitios-publicados'),
    vistaDe: contactos.vistaDe,
  });
  const hechas = new Map<string, FilaGaleria>();
  const fotos = new Map<string, Promise<void>>();
  const leidas = new Map<string, { tipo: 'opt-in' | 'sales'; diseno: Diseno }>();
  const capturas = join(r.salida, 'capturas');
  const hayCaptura = (f: FilaGaleria) => existsSync(join(capturas, `${nombreCaptura(f)}-escritorio.png`));

  const registrados = (): Registro[] => (existsSync(archivo) ? (JSON.parse(readFileSync(archivo, 'utf8')) as Registro[]) : []);
  const registra = (s: Registro) => { mkdirSync(dirname(archivo), { recursive: true }); writeFileSync(archivo, JSON.stringify([...registrados(), s], null, 1)); };

  const urlDe = (inquilino: string, taskId: string) => `${o.galeria}/pagina/${inquilino}/${taskId}`;
  const tituloDe = (inquilino: string, nicho: string | null) => negocios.get(inquilino)?.nichos.find((x) => x.slug === nicho)?.nombre ?? 'Página madre';

  /** Una vez por página. Si la foto falla la card enseña un hueco: una miniatura no detiene nada. */
  function fotografia(f: FilaGaleria): Promise<void> {
    if (hayCaptura(f)) return Promise.resolve();
    const hecha = fotos.get(f.task_id) ?? (async () => {
      const s = await sirveCarpeta(join(r.volumen, f.worktree!, 'sitio'));
      try {
        mkdirSync(capturas, { recursive: true });
        await capturaPagina(s.url, join(capturas, nombreCaptura(f)));
      } finally { await s.cierra(); }
    })().catch(() => undefined);
    fotos.set(f.task_id, hecha);
    return hecha;
  }

  function leidaDe(f: FilaGaleria): { tipo: 'opt-in' | 'sales'; diseno: Diseno } | null {
    if (!f.worktree) return null;
    const conocida = leidas.get(f.worktree);
    if (conocida) return conocida;
    const pagina = join(r.volumen, f.worktree, 'sitio/index.html');
    if (!existsSync(pagina)) return null;
    const html = readFileSync(pagina, 'utf8');
    const leida = { tipo: tipoDeHtml(html), diseno: disenoDeHtml(html) };
    leidas.set(f.worktree, leida);
    return leida;
  }

  function pedidoDe(inquilino: string, v: VistaTarea) {
    const s = solicitudDe(v);
    const tareas = s.tareas.map((t) => {
      const e = expediente.leePedido(inquilino, t.task_id);
      return { taskId: t.task_id, titulo: tituloDe(inquilino, e?.nicho ?? null), etapa: e?.etapa ?? '', estado: t.estado, motivo: t.motivo, url: urlDe(inquilino, t.task_id) };
    });
    return { id: v.id, inquilino, estado: v.estado, fase: s.fase, pregunta: s.pregunta, vistaPrevia: s.vista_previa, rechazo: s.rechazo, tareas };
  }

  /** La fila de una página pedida aquí. Lo que ya no cambia se guarda; el estado siempre viene del Orquestador. */
  async function filaDe(s: Registro, t: TareaVista): Promise<FilaGaleria> {
    const vivo = { estado: t.estado, huella: t.huella, motivo: t.motivo, intentos: t.intentos };
    const guardada = hechas.get(t.task_id);
    if (guardada) return { ...guardada, ...vivo };
    const traza = (await o.cliente.envia(s.inquilino, 'traza', { task_id: t.task_id })).artefactos.traza as unknown as Traza;
    const worktree = traza.fila.resultado?.worktree ?? null;
    const dir = worktree ? join(r.volumen, worktree) : null;
    const archivoSpec = dir ? join(dir, 'revision/especificacion.json') : null;
    const spec = archivoSpec && existsSync(archivoSpec) ? (JSON.parse(readFileSync(archivoSpec, 'utf8')) as Especificacion) : null;
    const pedido = expediente.leePedido(s.inquilino, t.task_id);
    const v = traza.fila.veredicto;
    const gasto = resumen(new LibroDeGasto(r.gasto).filas().filter((f) => f.task_id === t.task_id && f.inquilino === s.inquilino));
    const fila: FilaGaleria = {
      ...vivo, inquilino: s.inquilino, task_id: t.task_id, nicho: pedido?.nicho ?? null, etapa: pedido?.etapa ?? '', ruta: spec?.url.ruta ?? '/', worktree,
      gates: v?.gates.length ?? 0, gatesPasados: v?.gates.filter((x) => x.estado === 'paso').length ?? 0, costoUsd: gasto.usd, pesoBytes: dir ? pesoDe(dir) : null,
      naranjaMovilPct: null, naranjaEscritorioPct: null, lcpMs: null, huecos: spec?.huecos ?? [], pendientes: spec?.pendientes ?? [], sinContexto: s.sinContexto, lote: `${s.inquilino}-${s.id.slice(0, 8)}`,
    };
    if (spec && !EN_VUELO.has(t.estado)) {
      hechas.set(t.task_id, fila);
      await fotografia(fila);
    }
    return fila;
  }

  async function actual(base: Matriz): Promise<Matriz> {
    const propios = registrados();
    const leer = async (s: { inquilino: string; id: string }) => ({ s, tareas: await o.cliente.lee(s.inquilino, s.id).then((v) => solicitudDe(v).tareas).catch(() => [] as TareaVista[]) });
    const vivas = await Promise.all(base.solicitudes.map(leer));
    const porTarea = new Map(vivas.flatMap(({ s, tareas }) => tareas.map((t) => [`${s.inquilino}/${t.task_id}`, t] as const)));
    const conEstado = base.filas.map((f) => {
      const t = porTarea.get(`${f.inquilino}/${f.task_id}`);
      return t ? { ...f, estado: t.estado, huella: t.huella, motivo: t.motivo, intentos: t.intentos } : f;
    });
    const nuevas = await Promise.all((await Promise.all(propios.map(leer))).flatMap(({ s, tareas }) => tareas.map((t) => filaDe(s as Registro, t))));
    return { ...base, filas: [...conEstado, ...nuevas], solicitudes: [...base.solicitudes, ...propios] };
  }

  /** Solo se recuerda la que ya entró: una en vuelo se vuelve a intentar en la siguiente lectura. */
  async function landingDe(f: FilaGaleria): Promise<string | null> {
    const clave = `${f.inquilino}/${f.task_id}`;
    const conocida = landings.get(clave);
    if (conocida) return conocida;
    const id = await registraLanding(almacen, r.volumen, f, tituloDe(f.inquilino, f.nicho), new Date().toISOString());
    if (id) landings.set(clave, id);
    return id;
  }

  const vistaDeFila = (f: FilaGaleria, landing: string | null) => ({
    inquilino: f.inquilino, negocio: negocios.get(f.inquilino)?.nombre ?? f.inquilino, taskId: f.task_id, titulo: tituloDe(f.inquilino, f.nicho), madre: f.nicho === null,
    tipo: leidaDe(f)?.tipo ?? null, diseno: leidaDe(f)?.diseno ?? null,
    etapa: f.etapa, estado: f.estado, motivo: f.motivo, url: urlDe(f.inquilino, f.task_id), captura: hayCaptura(f) ? `${o.galeria}/capturas/${nombreCaptura(f)}-escritorio.png` : null,
    landing, origen: 'trio' as const,
  });

  /** La foto de una landing creada por una persona, una por versión, de una en una y sin detener el panel: llega en la siguiente lectura. */
  let colaFotos = Promise.resolve();
  const fotosPropias = new Set<string>();
  function fotoDePropia(l: LandingPropia): string | null {
    const nombre = `landing--${l.id}--v${l.version}`;
    if (existsSync(join(capturas, `${nombre}-escritorio.png`))) return `${o.galeria}/capturas/${nombre}-escritorio.png`;
    if (fotosPropias.has(nombre)) return null;
    fotosPropias.add(nombre);
    colaFotos = colaFotos.then(async () => {
      const dir = mkdtempSync(join(tmpdir(), 'landing-foto-'));
      try {
        escribePaquete(dir, renderiza(l.especificacion, await recursosDe(l.especificacion, REPO, almacen)));
        const s = await sirveCarpeta(join(dir, 'sitio'));
        try {
          mkdirSync(capturas, { recursive: true });
          await capturaPagina(s.url, join(capturas, nombre));
        } finally { await s.cierra(); }
      } finally { rmSync(dir, { recursive: true, force: true }); }
    }).catch(() => undefined);
    return null;
  }

  const vistaDePropia = (l: LandingPropia) => {
    const spec = l.especificacion;
    return {
      inquilino: l.inquilino, negocio: negocios.get(l.inquilino)?.nombre ?? l.inquilino, taskId: l.id, titulo: l.titulo, madre: spec.pagina === 'madre',
      tipo: spec.bloques.some((b) => b.tipo === 'cierre' && b.formulario !== null) ? 'opt-in' as const : 'sales' as const, diseno: spec.diseno,
      etapa: spec.etapa, estado: l.aprobada ? 'concretada' : 'borrador', motivo: null, url: `/landing-pages/editor/${l.inquilino}/${l.id}`, captura: fotoDePropia(l),
      landing: l.id, origen: l.origen, vista: l.aprobada ? contactos.vistaDe(l.inquilino, l.id) : null,
    };
  };

  /**
   * Plano (spec 016, RF-7, RF-8, RF-13 y RF-18): el brief genera sin preguntas. Antes de pedir nada se comprueba la marca
   * confirmada y el margen de gasto del negocio; lo que el brief trae sin fuente queda POR CONFIRMAR y se dice.
   */
  async function creaDeBrief(res: ServerResponse, quien: Quien, cuerpo: unknown): Promise<void> {
    const b = esquemaBrief.safeParse(cuerpo);
    if (!b.success) { responde(res, 400, { error: 'El brief no trae la forma esperada.' }); return; }
    const negocio = negocios.get(b.data.inquilino);
    if (!negocio || !(await quien.acceso(b.data.inquilino)).miembro) { responde(res, 404, { error: 'Ese negocio no está dado de alta.' }); return; }
    const e = resuelveMarca(negocio.marca, expediente.leeMarca(negocio.slug));
    if (e.estado !== 'confirmada') { responde(res, 409, { error: faltaMarca(negocio, e.estado), falta: 'marca' }); return; }
    const sinMargen = motivoSinMargen(new LibroDeGasto(r.gasto).filas(), topesDe(negocios), { inquilino: negocio.slug, taskId: '' }, Date.now());
    if (sinMargen) { responde(res, 409, { error: `No pido más borradores para ${negocio.nombre}: ${sinMargen}.`, falta: 'gasto' }); return; }
    const t = pedidoDeBrief(b.data, negocio);
    if (!t.ok) { responde(res, 422, { error: t.motivo }); return; }
    const v = await o.cliente.envia(negocio.slug, 'pide', { departamento: 'landing', entrada: t.entrada });
    if (v.estado !== 'rechazada') registra({ inquilino: negocio.slug, id: v.id, contextId: v.contextId, sinContexto: !('contextos' in t.entrada) });
    responde(res, 201, { ...pedidoDe(negocio.slug, v), porConfirmar: t.porConfirmar });
  }

  async function crea(req: IncomingMessage, res: ServerResponse, quien: Quien): Promise<void> {
    const cuerpo = await leeJson(req);
    if (cuerpo && typeof cuerpo === 'object' && 'nichos' in cuerpo) { await creaDeBrief(res, quien, cuerpo); return; }
    const p = esquemaPedido.safeParse(cuerpo);
    if (!p.success) { responde(res, 400, { error: 'El pedido no trae la forma esperada.' }); return; }
    if (!negocios.has(p.data.inquilino) || !(await quien.acceso(p.data.inquilino)).miembro) { responde(res, 404, { error: 'Ese negocio no está dado de alta.' }); return; }
    const v = await o.cliente.envia(p.data.inquilino, 'pide', { departamento: 'landing', entrada: entradaDe(p.data) });
    if (v.estado !== 'rechazada') registra({ inquilino: p.data.inquilino, id: v.id, contextId: v.contextId, sinContexto: sinFunnel(p.data) });
    responde(res, 201, pedidoDe(p.data.inquilino, v));
  }

  async function contesta(req: IncomingMessage, res: ServerResponse, inquilino: string, id: string): Promise<void> {
    const c = esquemaRespuesta.safeParse(await leeJson(req));
    if (!c.success) { responde(res, 400, { error: 'Escribe una respuesta de hasta 200 caracteres.' }); return; }
    const antes = await o.cliente.lee(inquilino, id);
    const entrada = respuestaDe(solicitudDe(antes).fase, c.data.texto);
    responde(res, 200, pedidoDe(inquilino, await o.cliente.envia(inquilino, 'responde', { entrada }, { taskId: antes.id, contextId: antes.contextId })));
  }

  async function enruta(req: IncomingMessage, res: ServerResponse, ruta: string, base: () => Matriz, quien: Quien): Promise<void> {
    if (ruta === '/api/panel' && req.method === 'GET') {
      const suyos = new Set((await quien.negocios()).filter((n) => negocios.has(n)));
      const m = await actual(base());
      const filas = m.filas.filter((f) => suyos.has(f.inquilino));
      const ids = await Promise.all(filas.map(landingDe));
      const propias = (await plantillas.propias([...suyos])).map(vistaDePropia);
      const paginas = [...propias, ...filas.map((f, i) => vistaDeFila(f, ids[i] ?? null))];
      // La casa (Turno 25) primero: sus páginas son el punto de partida de las plantillas.
      const conNichos = [...negocios.values()].filter((n) => suyos.has(n.slug)).sort((a, b) => Number(a.ficticia) - Number(b.ficticia))
        .map((n) => ({ slug: n.slug, nombre: n.nombre, casa: !n.ficticia, nichos: n.nichos.map((x) => ({ slug: x.slug, nombre: x.nombre })) }));
      responde(res, 200, { redactor: o.redactor, negocios: conNichos, paginas });
      return;
    }
    if (ruta === '/api/pedidos' && req.method === 'POST') { await crea(req, res, quien); return; }
    const uno = /^\/api\/pedidos\/([a-z0-9-]+)\/([0-9a-f-]+)$/.exec(ruta);
    if (uno && (!negocios.has(uno[1]!) || !(await quien.acceso(uno[1]!)).miembro)) { responde(res, 404, { error: 'Ese pedido no existe.' }); return; }
    if (uno && req.method === 'GET') { responde(res, 200, pedidoDe(uno[1]!, await o.cliente.lee(uno[1]!, uno[2]!))); return; }
    if (uno && req.method === 'POST') { await contesta(req, res, uno[1]!, uno[2]!); return; }
    if (await agentes.atiende(req, res, ruta, quien)) return;
    if (await acceso.atiende(req, res, ruta, quien)) return;
    if (await marca.atiende(req, res, ruta, quien)) return;
    if (await imagenes.atiende(req, res, ruta, quien)) return;
    if (await videos.atiende(req, res, ruta, quien)) return;
    if (await externos.atiende(req, res, ruta, quien)) return;
    if (await plantillas.atiende(req, res, ruta, quien)) return;
    if (await editor.atiende(req, res, ruta, quien)) return;
    if (await contactos.atiende(req, res, ruta, quien)) return;
    if (await publicacion.atiende(req, res, ruta, quien)) return;
    responde(res, 404, { error: 'no encontrado' });
  }

  /** La persona que firmó la app para este método y esta ruta, o `null`. */
  const personaDe = (req: IncomingMessage, ruta: string) => {
    const valor = req.headers[CABECERA_PERSONA];
    return o.llave ? verificaPersona(o.llave, Array.isArray(valor) ? undefined : valor, req.method ?? 'GET', ruta) : null;
  };

  /** El agente que firmó la app para este método y esta ruta (la huella de su credencial), o `null`. */
  const agenteDe = (req: IncomingMessage, ruta: string) => {
    const valor = req.headers[CABECERA_AGENTE];
    return o.llave ? verificaAgente(o.llave, Array.isArray(valor) ? undefined : valor, req.method ?? 'GET', ruta) : null;
  };

  /**
   * Un agente (fase 8): su credencial, viva y de un solo negocio (RF-61, RF-62); la lista cerrada de lo que puede
   * (RF-58, RF-60, RF-65); y cada petición en la bitácora del negocio con su resultado (RF-63), también la rechazada. La
   * constancia se escribe antes de que termine la respuesta: quien la lee después ya la encuentra.
   */
  async function atiendeAgente(req: IncomingMessage, res: ServerResponse, ruta: string, base: () => Matriz): Promise<void> {
    const firmado = agenteDe(req, ruta);
    if (!firmado) { responde(res, 401, { error: 'Esa credencial no vale aquí.' }); return; }
    const entrada = almacen.entradaDeAgentes();
    const c = await entrada.conectado(firmado.huella);
    if (!c) { responde(res, 401, { error: 'Esa credencial no existe.' }); return; }
    const a = accionDeAgente(req.method ?? 'GET', ruta);
    const anota = (resultado: string) => entrada.anota(firmado.huella, { accion: a.accion, objeto: ruta.slice(0, 300), resultado, cuando: new Date().toISOString() })
      .catch((e: unknown) => { console.error(`[galería] no quedó en la bitácora una acción de un agente: ${e instanceof Error ? e.message : String(e)}`); });
    if (c.revocada) { await anota(resultadoDe(401, 'la credencial está revocada')); responde(res, 401, { error: 'Esta credencial se revocó: pide otra al laboratorio.' }); return; }
    if (!a.abierta) { await anota(resultadoDe(403, a.motivo)); responde(res, 403, { error: a.motivo, accion: a.accion }); return; }
    const termina = res.end.bind(res) as (...x: unknown[]) => ServerResponse;
    res.end = ((...x: unknown[]) => { void anota(resultadoDe(res.statusCode)).finally(() => { termina(...x); }); return res; }) as typeof res.end;
    try { await enruta(req, res, ruta, base, quienDeAgente(c)); } catch (e) { responde(res, 502, { error: e instanceof Error ? e.message : String(e) }); }
  }

  return {
    actual,
    sitio: async (req, res, ruta) => (await contactos.sitio(req, res, ruta)) || publicacion.pregunta(req, res, ruta),
    async atiende(req, res, ruta, base) {
      if (!permitida(req.headers, o.galeria)) { responde(res, 403, { error: 'Solo la app de este laboratorio puede pedir aquí.' }); return; }
      if (req.headers[CABECERA_AGENTE] !== undefined) {
        try { await atiendeAgente(req, res, ruta, base); } catch (e) { if (!res.headersSent) responde(res, 503, { error: e instanceof Error ? e.message : String(e) }); }
        return;
      }
      const persona = personaDe(req, ruta);
      if (!persona) { responde(res, 401, { error: 'Entra con tu cuenta para ver las landings.' }); return; }
      try { await enruta(req, res, ruta, base, quienDe(almacen, persona.usuario)); } catch (e) { responde(res, 502, { error: e instanceof Error ? e.message : String(e) }); }
    },
  };
}
