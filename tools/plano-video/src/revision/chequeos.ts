/**
 * El Supervisor de video (spec 016, RF-50 y RF-57; la estación 3 juzga el guion, este juzga el video entero). Cada
 * chequeo lee el paquete de la tarea **y** la verdad que dejó el Orquestador en su expediente (los hechos de la versión
 * aprobada, sus textos, la huella del logo, lo que la marca no usa): lo que el paquete diga de sí mismo no cuenta. El
 * video se vuelve a medir aquí (FFmpeg) y la voz se vuelve a oír (el transcriptor fijado), sin creerle al motor.
 *
 * Sin expediente, o sin el video, el chequeo es `noEjecutable`: nunca se lee como pasado.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Chequeo, ContextoChequeo, Hallazgo, SalidaChequeo } from '../../../trio/dist/index.js';
import { esc, ROTULO_BORRADOR, RUTA_AVATAR } from '../compila.js';
import { ETIQUETA_AVATAR } from '../proyecto.js';
import { DURACION_MAXIMA_S, esquemaComposicion, FPS, PROPORCIONES, type Composicion, type Proporcion } from '../composicion.js';
import { lumasDe, mide, sonidoDe } from '../cuadros.js';
import type { ExpedienteVideo, VerdadDelVideo } from '../estaciones/departamento.js';
import { esquemaGuion, revisaGuion, type Guion, type Marcado, type RevisaTexto } from '../estaciones/guion.js';
import { comparaConGuion, primerSonido, tramo, type Audio, type MotorDeVoz } from '../voz.js';
import { huellaDe, imagenAWebp, type UsoExterno } from '../estaciones/externos.js';
import type { MediosExternos } from '../externos/puerta.js';
import { cuentaDestellos, DESTELLOS_MAXIMOS } from './destellos.js';

export interface ReferenciaVideo {
  readonly expediente: ExpedienteVideo;
  /** El transcriptor con que el Supervisor vuelve a oír el video, abierto por su lado. */
  readonly voz: () => MotorDeVoz;
  /**
   * El filtro de la marca con su lista de lo que no usa (promesas, comparativos, palabras vetadas sin plural ni género):
   * el de las landings (`revisaLibre`) lo inyecta la galería. Sin él, solo se buscan las palabras vetadas tal cual.
   */
  readonly revisa?: (texto: string, prohibidas: readonly string[]) => readonly Marcado[];
  /** El proceso de medios, para confirmar que una imagen generada es la que guardó para este negocio (fase 7b). */
  readonly medios?: MediosExternos;
}

/** Lo que más tarde puede empezar a oírse una frase después del corte de su escena. */
export const TARDANZA_MAXIMA_S = 0.35;
/** Lo que una entrada tarda en quedar quieta (las del catálogo duran medio segundo). */
const ENTRADA_S = 0.5;
export const QUIETO_MINIMO_S = 1;

const etiqueta = (p: string) => p.replace(':', 'x');
export const videoDe = (raiz: string, p: string) => join(raiz, etiqueta(p), `video-${etiqueta(p)}-borrador.mp4`);
const proyectoDe = (raiz: string, p: string) => join(raiz, etiqueta(p), 'proyecto');

type Contexto = { readonly verdad: VerdadDelVideo; readonly ref: ReferenciaVideo };

function contexto(ctx: ContextoChequeo): Contexto | SalidaChequeo {
  const ref = ctx.referencia as ReferenciaVideo | null;
  if (!ref?.expediente || !ctx.inquilino) return { hallazgos: [], evidencia: 'sin expediente de video: no hay contra qué juzgar', noEjecutable: true };
  const verdad = ref.expediente.lee(ctx.inquilino, ctx.taskId);
  if (!verdad) return { hallazgos: [], evidencia: `el Orquestador no dejó la verdad de ${ctx.taskId}`, noEjecutable: true };
  return { verdad, ref };
}
const esSalida = (x: Contexto | SalidaChequeo): x is SalidaChequeo => 'evidencia' in x;

function leeJson<T>(raiz: string, nombre: string, parse: (x: unknown) => T): T | string {
  const r = join(raiz, nombre);
  if (!existsSync(r)) return `falta ${nombre}`;
  try { return parse(JSON.parse(readFileSync(r, 'utf8'))); } catch (e) { return `${nombre} no cumple su contrato: ${e instanceof Error ? e.message.slice(0, 200) : String(e)}`; }
}

const salida = (hallazgos: Hallazgo[], bien: string): SalidaChequeo => ({ hallazgos, evidencia: hallazgos.length ? hallazgos.map((h) => h.evidencia).join(' · ').slice(0, 900) : bien });
const h = (regla: string, evidencia: string, archivo?: string): Hallazgo => ({ regla, evidencia, ...(archivo ? { archivo } : {}) });

/** El filtro de la marca con la lista de lo que no usa que dejó el Orquestador en el expediente. */
function revisaCon(ref: ReferenciaVideo, prohibidas: readonly string[]): RevisaTexto {
  if (ref.revisa) return (texto) => ref.revisa!(texto, prohibidas);
  const normal = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return (texto) => prohibidas.filter((p) => p.trim() && normal(texto).includes(normal(p))).map((p) => ({ tipo: 'prohibido', fragmento: p }));
}

export const videoFormato: Chequeo = async (ctx) => {
  const c = contexto(ctx); if (esSalida(c)) return c;
  const hallazgos: Hallazgo[] = [];
  for (const p of c.verdad.proporciones) {
    const archivo = videoDe(ctx.raiz, p);
    if (!existsSync(archivo)) { hallazgos.push(h('video_formato', `falta el video en ${p}`)); continue; }
    const m = await mide(archivo);
    const e = PROPORCIONES[p as Proporcion];
    if (!e || m.ancho !== e.ancho || m.alto !== e.alto) hallazgos.push(h('video_formato', `${p}: mide ${m.ancho}×${m.alto}`));
    if (Math.abs(m.fps - FPS) > 1e-6) hallazgos.push(h('video_formato', `${p}: va a ${m.fps} cuadros por segundo, no a ${FPS}`));
    if (m.segundos > DURACION_MAXIMA_S + 0.05) hallazgos.push(h('video_formato', `${p}: dura ${m.segundos.toFixed(2)} s; a lo más ${DURACION_MAXIMA_S} (RF-71)`));
    if (m.pistasDeSonido !== 1) hallazgos.push(h('video_formato', `${p}: lleva ${m.pistasDeSonido} pistas de sonido; solo va la voz del guion (RF-72)`));
  }
  return salida(hallazgos, `${c.verdad.proporciones.join(' y ')}: medidas, 30 cuadros por segundo, 30 s o menos y una pista`);
};

export const videoRespaldo: Chequeo = (ctx) => {
  const c = contexto(ctx); if (esSalida(c)) return c;
  const g = leeJson(ctx.raiz, 'guion.json', (x) => esquemaGuion.parse(x));
  if (typeof g === 'string') return { hallazgos: [h('video_respaldo', g)], evidencia: g };
  const obs = revisaGuion(g, c.verdad.hechos, revisaCon(c.ref, c.verdad.prohibidas));
  return salida(obs.map((o) => h(o.regla === 'lo-prohibido' ? 'video_lo_prohibido' : 'video_respaldo', o.detalle, 'guion.json')), `las ${g.frases.length} frases se apoyan en hechos de la versión aprobada, sin nada que la marca no use`);
};

function composicion(raiz: string): Composicion | string {
  return leeJson(raiz, 'composicion.json', (x) => esquemaComposicion.parse(x));
}

export const videoTextosDeLaVersion: Chequeo = (ctx) => {
  const c = contexto(ctx); if (esSalida(c)) return c;
  const k = composicion(ctx.raiz);
  if (typeof k === 'string') return { hallazgos: [h('video_textos_de_la_version', k)], evidencia: k };
  const permitidos = new Set(c.verdad.textos);
  const ajenos = k.escenas.flatMap((e, i) => e.elementos.filter((x) => x.tipo === 'texto' && !permitidos.has(x.ruta)).map((x) => `escena ${i + 1}: «${x.tipo === 'texto' ? x.ruta : ''}» no es un texto de la versión`));
  return salida(ajenos.map((a) => h('video_textos_de_la_version', a, 'composicion.json')), 'en pantalla solo hay textos de la versión aprobada');
};

export const videoLogo: Chequeo = (ctx) => {
  const c = contexto(ctx); if (esSalida(c)) return c;
  const hallazgos: Hallazgo[] = [];
  for (const p of c.verdad.proporciones) {
    const assets = join(proyectoDe(ctx.raiz, p), 'assets');
    const archivo = ['png', 'jpeg', 'webp'].map((x) => join(assets, `logo.${x}`)).find((r) => existsSync(r)) ?? null;
    if (c.verdad.logo === null) { if (archivo) hallazgos.push(h('video_logo', `${p}: lleva un logo y el negocio no tiene`)); continue; }
    if (!archivo) continue; // Un video sin logo no lo redibuja: lo que se juzga es que, si va, va tal cual.
    const huella = `sha256:${createHash('sha256').update(readFileSync(archivo)).digest('hex')}`;
    if (huella !== c.verdad.logo) hallazgos.push(h('video_logo', `${p}: el logo del video no es, byte por byte, el del negocio (RF-55)`));
  }
  return salida(hallazgos, 'el logo va tal como lo subió el negocio');
};

/** Una imagen ajena a las fotos del negocio: ¿la generó un servicio encendido, y es esa? */
async function imagenGenerada(ctx: ContextoChequeo, c: Contexto, huella: string, usos: readonly UsoExterno[]): Promise<string | null> {
  const uso = usos.find((u) => u.servicio === 'openai-imagenes' && u.usado && u.imagen === huella);
  if (!uso?.pedido || !uso.devuelto) return `una imagen (${huella.slice(7, 19)}…) no es una foto del negocio ni una imagen generada por un servicio que encendió`;
  if (!c.ref.medios) return 'una imagen generada, y el Supervisor no tiene cómo confirmarla con el proceso de medios';
  const guardada = await c.ref.medios.guardado(ctx.inquilino!, 'openai-imagenes', uso.pedido).catch(() => null);
  if (guardada !== uso.devuelto) return 'el proceso de medios no guardó esa imagen para este negocio';
  const png = join(ctx.raiz, 'imagen-generada.png');
  if (!existsSync(png) || huellaDe(readFileSync(png)) !== uso.devuelto) return 'la imagen generada del paquete no es la que devolvió el servicio';
  const webp = await imagenAWebp(readFileSync(png)).catch(() => null);
  if (!webp || huellaDe(webp.bytes) !== huella) return 'la imagen del video no sale de la que devolvió el servicio';
  return null;
}

export const videoImagenes: Chequeo = async (ctx) => {
  const c = contexto(ctx); if (esSalida(c)) return c;
  const k = composicion(ctx.raiz);
  if (typeof k === 'string') return { hallazgos: [h('video_imagenes', k)], evidencia: k };
  const propias = new Set(c.verdad.imagenes);
  const usadas = [...new Set(k.escenas.flatMap((e) => e.elementos.flatMap((x) => (x.tipo === 'imagen' ? [x.huella] : []))))];
  const ajenas = usadas.filter((u) => !propias.has(u));
  if (ajenas.length === 0) return salida([], usadas.length ? 'las imágenes son fotos del negocio' : 'el video no lleva imágenes');
  const ext = leeJson(ctx.raiz, 'externos.json', (x) => x as { usos?: UsoExterno[] });
  const usos = typeof ext === 'string' ? [] : (ext.usos ?? []);
  const hallazgos: Hallazgo[] = [];
  for (const huella of ajenas) {
    const malo = await imagenGenerada(ctx, c, huella, usos);
    if (malo) hallazgos.push(h('video_imagenes', malo, 'composicion.json'));
  }
  return salida(hallazgos, 'las imágenes son fotos del negocio o la que generó el servicio que encendió, confirmada con el proceso de medios');
};

/**
 * El avatar en cámara (fase 7b): si el video lleva uno, es el que devolvió HeyGen para este negocio (lo confirma el
 * proceso de medios por su lado), va mudo en la composición y es el mismo en cada proporción.
 */
export const videoAvatar: Chequeo = async (ctx) => {
  const c = contexto(ctx); if (esSalida(c)) return c;
  const con = c.verdad.proporciones.map((p) => ({ p, archivo: join(proyectoDe(ctx.raiz, p), RUTA_AVATAR), html: join(proyectoDe(ctx.raiz, p), 'index.html') })).filter((x) => existsSync(x.archivo));
  if (con.length === 0) return salida([], 'el video no lleva avatar');
  const ext = leeJson(ctx.raiz, 'externos.json', (x) => x as { usos?: UsoExterno[] });
  const uso = (typeof ext === 'string' ? [] : (ext.usos ?? [])).find((u) => u.servicio === 'heygen' && u.usado);
  if (!uso?.pedido || !uso.devuelto) return salida([h('video_avatar', 'lleva un avatar que no pidió a un servicio que el negocio encendió')], '');
  const hallazgos: Hallazgo[] = [];
  for (const x of con) {
    if (huellaDe(readFileSync(x.archivo)) !== uso.devuelto) hallazgos.push(h('video_avatar', `${x.p}: el avatar no es el que devolvió HeyGen`));
    const html = existsSync(x.html) ? readFileSync(x.html, 'utf8') : '';
    if ((html.match(ETIQUETA_AVATAR) ?? []).length !== 1) hallazgos.push(h('video_avatar', `${x.p}: el avatar no va una vez y mudo en la composición`));
  }
  if (!c.ref.medios) hallazgos.push(h('video_avatar', 'el Supervisor no tiene cómo confirmar el avatar con el proceso de medios'));
  else if ((await c.ref.medios.guardado(ctx.inquilino!, 'heygen', uso.pedido).catch(() => null)) !== uso.devuelto) hallazgos.push(h('video_avatar', 'el proceso de medios no guardó ese avatar para este negocio'));
  return salida(hallazgos, 'el avatar es el que devolvió HeyGen para este negocio, confirmado con el proceso de medios, y va mudo');
};

export const videoTextoQuieto: Chequeo = (ctx) => {
  const k = composicion(ctx.raiz);
  if (typeof k === 'string') return { hallazgos: [h('video_texto_quieto', k)], evidencia: k };
  const cortos = k.escenas.flatMap((e, i) => e.elementos.filter((x) => x.tipo === 'texto' || x.tipo === 'accion')
    .filter((x) => e.duracion - x.retraso - (x.entrada === 'ninguna' ? 0 : ENTRADA_S) < QUIETO_MINIMO_S - 1e-6)
    .map(() => `escena ${i + 1}: un texto queda quieto menos de ${QUIETO_MINIMO_S} s`));
  return salida(cortos.map((x) => h('video_texto_quieto', x, 'composicion.json')), `cada texto queda quieto al menos ${QUIETO_MINIMO_S} s`);
};

export const videoBorrador: Chequeo = (ctx) => {
  const c = contexto(ctx); if (esSalida(c)) return c;
  const faltan = c.verdad.proporciones.filter((p) => {
    const r = join(proyectoDe(ctx.raiz, p), 'index.html');
    if (!existsSync(r)) return true;
    const html = readFileSync(r, 'utf8');
    return !html.includes('id="borrador"') || !html.includes(esc(ROTULO_BORRADOR));
  });
  return salida(faltan.map((p) => h('video_borrador', `${p}: el borrador no lleva su marca (RF-46)`)), 'el borrador lleva su marca hasta que una persona lo apruebe');
};

const oidos = new Map<string, Audio>();
async function oye(archivo: string): Promise<Audio> {
  const clave = `${archivo}|${statSync(archivo).mtimeMs}`;
  const ya = oidos.get(clave);
  if (ya) return ya;
  const a = await sonidoDe(archivo);
  oidos.set(clave, a);
  return a;
}

async function vozYEscenas(ctx: ContextoChequeo, c: Contexto, regla: string): Promise<{ guion: Guion; inicios: number[]; duracion: number; audio: Audio } | SalidaChequeo> {
  const g = leeJson(ctx.raiz, 'guion.json', (x) => esquemaGuion.parse(x));
  const k = composicion(ctx.raiz);
  if (typeof g === 'string' || typeof k === 'string') { const m = typeof g === 'string' ? g : String(k); return { hallazgos: [h(regla, m)], evidencia: m }; }
  if (k.escenas.length !== g.frases.length) return { hallazgos: [h(regla, `hay ${k.escenas.length} escenas para ${g.frases.length} frases: cada frase va en su escena`)], evidencia: 'escenas y frases no coinciden' };
  const archivo = videoDe(ctx.raiz, c.verdad.proporciones[0]!);
  if (!existsSync(archivo)) return { hallazgos: [], evidencia: 'falta el video: no hay qué oír', noEjecutable: true };
  const inicios: number[] = [];
  let t = 0;
  for (const e of k.escenas) { inicios.push(t); t = Math.round((t + e.duracion) * FPS) / FPS; }
  return { guion: g, inicios, duracion: t, audio: await oye(archivo) };
}

export const videoVozDiceElGuion: Chequeo = async (ctx) => {
  const c = contexto(ctx); if (esSalida(c)) return c;
  const v = await vozYEscenas(ctx, c, 'video_voz_dice_el_guion');
  if ('evidencia' in v) return v;
  const motor = c.ref.voz();
  const hallazgos: Hallazgo[] = [];
  for (const [i, f] of v.guion.frases.entries()) {
    const oido = await motor.transcribe(tramo(v.audio, v.inicios[i]!, v.inicios[i + 1] ?? v.duracion));
    const cmp = comparaConGuion(f.texto, oido);
    if (!cmp.dice) hallazgos.push(h('video_voz_dice_el_guion', `escena ${i + 1}: se oye «${oido.slice(0, 120)}» y el guion dice «${f.texto.slice(0, 120)}»${cmp.cifrasDistintas.length ? ` (cifras: ${cmp.cifrasDistintas.join(', ')})` : ''}`));
  }
  return salida(hallazgos, `oído desde el video, cada una de las ${v.guion.frases.length} escenas dice su frase (${motor.id})`);
};

export const videoVozEnSuCuadro: Chequeo = async (ctx) => {
  const c = contexto(ctx); if (esSalida(c)) return c;
  const v = await vozYEscenas(ctx, c, 'video_voz_en_su_cuadro');
  if ('evidencia' in v) return v;
  const hallazgos: Hallazgo[] = [];
  const tardes: number[] = [];
  for (const [i, inicio] of v.inicios.entries()) {
    const empieza = primerSonido(v.audio, inicio, v.inicios[i + 1] ?? v.duracion);
    const tarde = empieza === null ? null : empieza - inicio;
    if (tarde === null || tarde < -0.02 || tarde > TARDANZA_MAXIMA_S) hallazgos.push(h('video_voz_en_su_cuadro', `escena ${i + 1}: ${tarde === null ? 'no suena nada' : `la frase empieza ${Math.round(tarde * 1000)} ms después del corte`} (RF-56)`));
    else tardes.push(tarde);
  }
  return salida(hallazgos, `cada frase empieza en el cuadro de su escena (${tardes.map((x) => `${Math.round(x * 1000)} ms`).join(', ')})`);
};

export const videoDestellos: Chequeo = async (ctx) => {
  const c = contexto(ctx); if (esSalida(c)) return c;
  const hallazgos: Hallazgo[] = [];
  const medidas: string[] = [];
  for (const p of c.verdad.proporciones) {
    const archivo = videoDe(ctx.raiz, p);
    if (!existsSync(archivo)) return { hallazgos: [], evidencia: `falta el video en ${p}`, noEjecutable: true };
    const { fps, regiones } = await lumasDe(archivo);
    const d = cuentaDestellos(regiones, fps);
    medidas.push(`${p}: ${d.maximo} por segundo como máximo`);
    if (d.maximo > DESTELLOS_MAXIMOS) hallazgos.push(h('video_destellos', `${p}: ${d.maximo} destellos en el segundo ${d.segundo} (${d.region}); a lo más ${DESTELLOS_MAXIMOS} (RF-57, WCAG 2.3.1)`));
  }
  return salida(hallazgos, medidas.join(' · '));
};

export const videoCola: Chequeo = (ctx) => {
  const cola = leeJson(ctx.raiz, 'cola.json', (x) => x as { titulo?: unknown; descripcion?: unknown });
  if (typeof cola === 'string') return { hallazgos: [h('video_cola', cola)], evidencia: cola };
  const hallazgos: Hallazgo[] = [];
  if (typeof cola.titulo !== 'string' || !cola.titulo.trim() || cola.titulo.length > 100) hallazgos.push(h('video_cola', 'el título falta o pasa de 100 caracteres'));
  if (typeof cola.descripcion !== 'string' || cola.descripcion.length > 1000) hallazgos.push(h('video_cola', 'la descripción falta o pasa de 1000 caracteres'));
  if (!existsSync(join(ctx.raiz, 'miniatura-borrador.png'))) hallazgos.push(h('video_cola', 'falta la miniatura'));
  return salida(hallazgos, 'título, descripción y miniatura listos para quien lo suba (RF-84)');
};

export const CHEQUEOS_VIDEO: Readonly<Record<string, Chequeo>> = {
  video_formato: videoFormato, video_respaldo: videoRespaldo, video_textos_de_la_version: videoTextosDeLaVersion, video_logo: videoLogo,
  video_texto_quieto: videoTextoQuieto, video_borrador: videoBorrador, video_voz_dice_el_guion: videoVozDiceElGuion,
  video_voz_en_su_cuadro: videoVozEnSuCuadro, video_destellos: videoDestellos, video_cola: videoCola, video_imagenes: videoImagenes, video_avatar: videoAvatar,
};

/** Lo que dañaría a quien ve u oye el video sin haber firmado nada: no se apaga ni con firma. */
export const INFIRMABLES_VIDEO = [
  'video_formato', 'video_respaldo', 'video_textos_de_la_version', 'video_logo', 'video_imagenes', 'video_avatar', 'video_borrador', 'video_voz_dice_el_guion', 'video_destellos',
] as const;
export const EXIGIDAS_VIDEO = { video: [...INFIRMABLES_VIDEO, 'video_texto_quieto', 'video_voz_en_su_cuadro', 'video_cola'] };
