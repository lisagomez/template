/**
 * Los videos de una landing en la galería (spec 016, fase 7): pedirlos, verlos y aprobarlos.
 *
 * - **Pedir** (RF-42, RF-54, RF-58): una persona o un agente miembro del negocio encarga el video de la versión actual.
 *   Lo hace el trío del video en este proceso (quien reparte, un agente por video, el Supervisor de video). Con «otra
 *   idea», el encargo lleva las ideas de los videos anteriores de esa versión para no repetirlas, y los anteriores se
 *   conservan.
 * - **Recoger**: lo que el Supervisor aprobó se guarda en el almacén cuando una persona del negocio vuelve a mirar, con
 *   su sesión: nadie escribe con llaves de servicio (C7).
 * - **Aprobar** (RF-14, RF-46 a RF-48, RF-85): una persona con el permiso `aprueba` (un agente recibe 403), con la
 *   versión todavía actual (si no, el video está desactualizado) y sin nada POR CONFIRMAR. Se rinde el final sin la marca
 *   de borrador, con la misma composición y la misma voz guardada, y se compara con el borrador fuera de su franja: si
 *   difiere, no se aprueba. Con la aprobación queda aprobado su guion.
 *
 * Sin llave de modelo en este proceso (la galería no la conoce): guion de plantilla y crítico por reglas. El guionista y
 * el crítico de modelo van en el proceso del Ejecutor, con su llave, cuando se firme su CDC. Tampoco tiene las de los
 * servicios externos (fase 7b): la voz de ElevenLabs y la imagen generada se piden al proceso de medios, si se levantó y
 * si el negocio los encendió; el Supervisor confirma la imagen con ese proceso por su lado.
 */
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join } from 'node:path';
import { z } from 'zod';
import {
  LISTA_PROPORCIONES, UMBRAL_PSNR_DB, ZONA_BORRADOR, cargaMotorDeVoz, comparaFueraDe, compruebaNavegador, criticoReglas, cuadroEn, guionistaPlantillas,
  leeVozFijada, primeraFamilia, RAIZ_HERRAMIENTA as RAIZ_VIDEO, rindeVideo, trioDeVideo, type Encargo, type MaterialDeEncargo, type Material, type Proporcion, type TrioVideo,
  avatarDe, huellaDe, imagenAWebp, type MediosExternos,
} from '../../plano-video/dist/index.js';
import { imagenesDe, revisaLibre, vetadasEn, type Especificacion, type Inquilino } from '../dist/index.js';
import { porConfirmarDe, ranurasDe } from '../dist/editor/index.js';
import { ARCHIVOS_BORRADOR, ARCHIVOS_FINALES, ErrorAlmacen, type ArchivoVideo, type FichaVideo, type NuevoVideo, type PuertoAlmacen } from '../dist/almacen/index.js';
import { topesDe } from './comun.ts';
import { leeJson, responde } from './http.ts';
import { exige, type Quien } from './quien.ts';

const RUTA = /^\/api\/videos\/([a-z0-9-]{1,64})\/([A-Za-z0-9-]{1,80})(?:\/(video-[a-z0-9-]{1,60})\/(aprobacion|[a-z0-9-]{1,30}\.(?:mp4|png|wav)))?$/;
const TIPOS: Readonly<Record<string, string>> = { '.mp4': 'video/mp4', '.png': 'image/png', '.wav': 'audio/wav' };
const etiqueta = (p: string) => p.replace(':', 'x');

/** La huella de una versión: la de su especificación. Si la landing va en otra, el video está desactualizado. */
export const huellaDeVersion = (spec: unknown) => `sha256:${createHash('sha256').update(JSON.stringify(spec)).digest('hex')}`;

interface Registro { readonly inquilino: string; readonly landing: string; readonly version: number; readonly taskId: string; readonly pedidoPor: string; readonly cuando: string }

export type Finales =
  | { readonly ok: true; readonly finales: readonly { readonly nombre: (typeof ARCHIVOS_FINALES)[number]; readonly bytes: Uint8Array }[] }
  | { readonly ok: false; readonly motivo: string };

export interface OpcionesVideos {
  readonly almacen: PuertoAlmacen;
  readonly negocios: ReadonlyMap<string, Inquilino>;
  readonly repo: string;
  /** Donde viven el trío del video y el registro de encargos. */
  readonly carpeta: string;
  readonly reloj?: () => Date;
  /** El trío (las pruebas inyectan uno sin navegador ni voz). */
  readonly trio?: (materialDe: (e: Encargo) => Promise<MaterialDeEncargo>) => TrioVideo;
  /** El render del final y su comparación con el borrador (las pruebas inyectan uno sin navegador). */
  readonly finales?: (f: FichaVideo, m: Material, archivo: (n: ArchivoVideo) => Promise<Uint8Array | null>) => Promise<Finales>;
  /** ¿Está lo que pide un video (la voz y el navegador fijados)? Sin esto, no se encarga y se dice. */
  readonly listo?: () => Promise<string | null>;
  /** El proceso de medios (fase 7b): voz de ElevenLabs e imagen generada, si el negocio los encendió. Sin él, todo local. */
  readonly externos?: MediosExternos;
}

/** El material de una versión: su marca, sus textos por ruta, las fotos del negocio que usa y su logo tal cual. */
async function materialDeVersion(o: OpcionesVideos, e: Encargo): Promise<MaterialDeEncargo> {
  const h = await o.almacen.versiones(e.inquilino).lee(e.landing);
  const v = h.find((x) => x.numero === e.version);
  if (!v) throw new Error('esa versión no existe');
  const spec = v.especificacion as Especificacion;
  if (huellaDeVersion(spec) !== e.huellaVersion) throw new Error('la versión cambió desde el encargo');
  const negocio = o.negocios.get(e.inquilino);
  if (!negocio) throw new Error('ese negocio no existe');
  const marca = spec.marca;
  const fichas = await o.almacen.imagenes(e.inquilino).lista();
  const imagenes = new Map<string, { bytes: Uint8Array; ancho: number; alto: number }>();
  for (const x of imagenesDe(spec)) {
    const variante = fichas.find((f) => f.huella === x.imagen.huella)?.variantes.filter((w) => w.ancho <= 1280).at(-1);
    const bytes = variante ? await o.almacen.imagenes(e.inquilino).bytes(x.imagen.huella, variante.ancho) : null;
    if (variante && bytes) imagenes.set(x.imagen.huella, { bytes, ancho: variante.ancho, alto: variante.alto });
  }
  const rutaLogo = marca.logo ? join(o.repo, marca.logo) : null;
  const ext = rutaLogo ? extname(rutaLogo).slice(1).toLowerCase().replace('jpg', 'jpeg') : '';
  const logo = rutaLogo && existsSync(rutaLogo) && ['png', 'jpeg', 'webp'].includes(ext) ? { bytes: new Uint8Array(readFileSync(rutaLogo)), formato: ext as 'png' | 'jpeg' | 'webp' } : null;
  const ficha = await o.almacen.ficha(e.inquilino).lee();
  return {
    material: {
      marca: marca.nombre,
      colores: { fondo: marca.colores.fondo, superficie: marca.colores.superficie, texto: marca.colores.texto, textoSuave: marca.colores.textoSuave, acento: marca.colores.acento, sobreAcento: marca.colores.sobreAcento, inverso: marca.colores.inverso, sobreInverso: marca.colores.sobreInverso },
      tipografia: {
        titulos: primeraFamilia(marca.tipografia.titulos), cuerpo: primeraFamilia(marca.tipografia.cuerpo),
        fuentes: marca.tipografia.archivos.map((f) => ({ familia: f.familia, peso: f.peso, bytes: new Uint8Array(readFileSync(join(o.repo, f.archivo))) })),
      },
      textos: new Map(ranurasDe(spec).filter((r) => r.valor !== null).map((r) => [r.ruta, r.valor!])),
      imagenes, logo, accion: spec.accion.etiqueta,
    },
    voz: { trato: negocio.voz.trato, nuncaUsa: [...negocio.voz.nuncaUsa, ...(ficha?.nuncaUsa ?? [])] },
    brief: [],
  };
}

/** El filtro de la marca con su lista: promesas y comparativos (`revisaLibre`) y lo vetado sin plural ni género. */
export const revisaVideo = (texto: string, prohibidas: readonly string[]) =>
  [...revisaLibre(texto, []), ...vetadasEn(texto, prohibidas).map((f) => ({ tipo: 'prohibido', fragmento: f }))];

/** Las huellas de las imágenes que lleva una composición. */
const imagenesDeComposicion = (c: unknown): string[] => {
  const escenas = (c as { escenas?: { elementos?: { tipo?: string; huella?: string }[] }[] } | null)?.escenas ?? [];
  return [...new Set(escenas.flatMap((e) => (e.elementos ?? []).flatMap((x) => (x.tipo === 'imagen' && typeof x.huella === 'string' ? [x.huella] : []))))];
};

/**
 * El material del final: el de la versión más la imagen generada que guardó el video (fase 7b), rehecha a WebP en la
 * máquina y con la misma huella con que se rindió el borrador; si no es esa, no hay final.
 */
export async function conImagenGenerada(f: FichaVideo, m: Material, archivo: (n: ArchivoVideo) => Promise<Uint8Array | null>): Promise<Material | string> {
  const faltan = imagenesDeComposicion(f.composicion).filter((h) => !m.imagenes.has(h));
  if (faltan.length === 0) return m;
  const png = await archivo('imagen-generada.png');
  if (!png || faltan.length > 1) return 'el video lleva una imagen que no es del negocio ni la generada que guardó';
  const img = await imagenAWebp(png).catch(() => null);
  if (!img || huellaDe(img.bytes) !== faltan[0]) return 'la imagen generada guardada no es la del borrador';
  return { ...m, imagenes: new Map([...m.imagenes, [faltan[0]!, img]]) };
}

/** El final sin marca, con la misma composición y la misma voz, comparado con el borrador fuera de su franja. */
async function finalesDeVerdad(f: FichaVideo, base: Material, archivo: (n: ArchivoVideo) => Promise<Uint8Array | null>): Promise<Finales> {
  const m = await conImagenGenerada(f, base, archivo);
  if (typeof m === 'string') return { ok: false, motivo: m };
  const wav = await archivo('voz.wav');
  if (!wav) return { ok: false, motivo: 'falta la voz guardada del video' };
  const hz = Buffer.from(wav).readUInt32LE(24);
  const voz = { wav, huella: `sha256:${createHash('sha256').update(wav).digest('hex')}`, segundos: (wav.length - 44) / 2 / hz };
  // El avatar (fase 7b), el mismo que llevó el borrador: se mide otra vez aquí, sin creerle a nadie cuánto dura.
  const mp4 = await archivo('avatar.mp4');
  mkdirSync(join(RAIZ_VIDEO, '.renders'), { recursive: true });
  const tmp = mkdtempSync(join(RAIZ_VIDEO, '.renders', 'final-'));
  try {
    const avatar = mp4 ? await avatarDe(mp4, tmp).catch(() => null) : null;
    if (mp4 && !avatar) return { ok: false, motivo: 'el avatar guardado del video no se pudo leer' };
    const finales: { nombre: (typeof ARCHIVOS_FINALES)[number]; bytes: Uint8Array }[] = [];
    for (const p of LISTA_PROPORCIONES) {
      const borrador = await archivo(`borrador-${etiqueta(p)}.mp4` as ArchivoVideo);
      if (!borrador) continue;
      const rutaBorrador = join(tmp, `borrador-${etiqueta(p)}.mp4`);
      writeFileSync(rutaBorrador, borrador);
      const v = await rindeVideo(f.composicion, m, { proporcion: p, borrador: false, carpeta: join(tmp, etiqueta(p)), voz, ...(avatar ? { avatar } : {}) });
      if (!v.ok) return { ok: false, motivo: `el final en ${p} no se rindió: ${v.motivo}` };
      const fuera = await comparaFueraDe(rutaBorrador, v.archivo, ZONA_BORRADOR[p as Proporcion]);
      if (fuera.bajo.length || fuera.cuadros === 0) return { ok: false, motivo: `el final en ${p} no es el borrador revisado: ${fuera.bajo.length} cuadros distintos fuera de su franja (PSNR mínima ${fuera.minimo.toFixed(1)} dB, umbral ${UMBRAL_PSNR_DB})` };
      finales.push({ nombre: `final-${etiqueta(p)}.mp4` as (typeof ARCHIVOS_FINALES)[number], bytes: new Uint8Array(readFileSync(v.archivo)) });
      if (!finales.some((x) => x.nombre === 'miniatura.png')) {
        const mini = join(tmp, 'miniatura.png');
        await cuadroEn(v.archivo, f.cola.segundoMiniatura, mini);
        finales.push({ nombre: 'miniatura.png', bytes: new Uint8Array(readFileSync(mini)) });
      }
    }
    return finales.length ? { ok: true, finales } : { ok: false, motivo: 'el video no tiene borradores que comparar' };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

async function listoDeVerdad(): Promise<string | null> {
  const n = await compruebaNavegador();
  if (!n.ok) return n.motivo;
  try {
    const v = leeVozFijada();
    const falta = [v.voz.carpeta, v.transcriptor.carpeta].find((c) => !existsSync(join(RAIZ_VIDEO, '.voz', 'modelos', c)));
    return falta ? 'falta la voz local del video: se baja una vez en la herramienta de video' : null;
  } catch {
    return 'la voz local del video no está fijada';
  }
}

export function creaVideos(o: OpcionesVideos) {
  const reloj = o.reloj ?? (() => new Date());
  mkdirSync(o.carpeta, { recursive: true });
  const rutaRegistro = join(o.carpeta, 'encargos.jsonl');
  const registro: Registro[] = existsSync(rutaRegistro) ? readFileSync(rutaRegistro, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Registro) : [];
  let trio: TrioVideo | null = null;
  const elTrio = () => (trio ??= (o.trio ?? ((materialDe) => trioDeVideo({
    carpeta: o.carpeta, topes: topesDe(o.negocios), materialDe, guionista: guionistaPlantillas, critico: criticoReglas(), voz: () => cargaMotorDeVoz(), revisa: revisaVideo,
    ...(o.externos ? { externos: o.externos } : {}),
  })))((e) => materialDeVersion(o, e)));

  const actual = async (slug: string, landing: string) => {
    const h = await o.almacen.versiones(slug).lee(landing);
    const v = h[h.length - 1];
    return v ? { numero: v.numero, spec: v.especificacion as Especificacion, huella: huellaDeVersion(v.especificacion) } : null;
  };

  /** Lo que el Supervisor aprobó y todavía no está en el almacén se guarda ahora, a nombre de quien mira (una persona). */
  async function recoge(slug: string, landing: string, quien: Quien): Promise<void> {
    if (quien.agente) return;
    const t = elTrio();
    for (const r of registro.filter((x) => x.inquilino === slug && x.landing === landing)) {
      if (await o.almacen.videos(slug).lee(r.taskId)) continue;
      const fila = await t.orquestador.lee(slug, r.taskId);
      if (!fila || !['aprobada', 'concretada'].includes(fila.estado) || !fila.huella) continue;
      const dir = join(t.volumen, (fila.resultado as { worktree?: string } | null)?.worktree ?? '');
      const json = (n: string) => JSON.parse(readFileSync(join(dir, n), 'utf8'));
      const guion = json('guion.json') as { tratamiento: FichaVideo['tratamiento']; frases: FichaVideo['guion'] };
      const encargo = (fila.tarea as { contexto?: { huellaVersion?: string } } | null)?.contexto;
      const fuente: Record<(typeof ARCHIVOS_BORRADOR)[number], string> = {
        'borrador-9x16.mp4': join('9x16', 'video-9x16-borrador.mp4'), 'borrador-16x9.mp4': join('16x9', 'video-16x9-borrador.mp4'),
        'hoja-9x16.png': 'hoja-9x16.png', 'hoja-16x9.png': 'hoja-16x9.png', 'miniatura-borrador.png': 'miniatura-borrador.png', 'voz.wav': 'voz.wav',
        'imagen-generada.png': 'imagen-generada.png', 'avatar.mp4': 'avatar.mp4',
      };
      const usos = existsSync(join(dir, 'externos.json')) ? ((json('externos.json') as { usos?: { servicio: string; usado: boolean; motivo: string | null }[] }).usos ?? []) : [];
      const nuevo: NuevoVideo = {
        id: r.taskId, landing, version: r.version, huellaVersion: encargo?.huellaVersion ?? '', huellaPaquete: fila.huella,
        tratamiento: guion.tratamiento, guion: guion.frases, cola: json('cola.json'), composicion: json('composicion.json'),
        externos: usos.map((u) => ({ servicio: u.servicio as FichaVideo['externos'][number]['servicio'], usado: u.usado, motivo: u.motivo })),
        archivos: ARCHIVOS_BORRADOR.filter((n) => existsSync(join(dir, fuente[n]))).map((n) => ({ nombre: n, bytes: new Uint8Array(readFileSync(join(dir, fuente[n]))) })),
      };
      await o.almacen.videos(slug).guarda(nuevo, quien.usuario, reloj().toISOString());
    }
  }

  async function lista(res: ServerResponse, slug: string, landing: string, quien: Quien): Promise<void> {
    await recoge(slug, landing, quien);
    const v = await actual(slug, landing);
    const videos = (await o.almacen.videos(slug).lista()).filter((f) => f.landing === landing)
      .map((f) => ({ ...f, estado: f.aprobado ? 'aprobado' : v && f.huellaVersion === v.huella ? 'listo' : 'desactualizado' }));
    const guardados = new Set(videos.map((f) => f.id));
    const encargos = [];
    for (const r of registro.filter((x) => x.inquilino === slug && x.landing === landing && !guardados.has(x.taskId))) {
      const fila = await elTrio().orquestador.lee(slug, r.taskId);
      encargos.push({ id: r.taskId, version: r.version, cuando: r.cuando, estado: fila?.estado ?? 'perdido', intentos: fila?.intentos ?? 0, motivo: fila ? fila.motivo : 'la galería se reinició mientras se hacía: pídelo otra vez' });
    }
    responde(res, 200, { videos, encargos });
  }

  async function encarga(req: IncomingMessage, res: ServerResponse, slug: string, landing: string, quien: Quien): Promise<void> {
    const c = z.strictObject({ otraIdea: z.boolean().default(false) }).safeParse((await leeJson(req)) ?? {});
    if (!c.success) { responde(res, 400, { error: 'El pedido del video no trae la forma esperada.' }); return; }
    const v = await actual(slug, landing);
    if (!v) { responde(res, 404, { error: 'Esa página no existe.' }); return; }
    const falta = await (o.listo ?? listoDeVerdad)();
    if (falta) { responde(res, 503, { error: `No puedo hacer videos en esta máquina: ${falta}.` }); return; }
    const anteriores = c.data.otraIdea ? (await o.almacen.videos(slug).lista()).filter((f) => f.landing === landing && f.version === v.numero).map((f) => f.tratamiento.idea).slice(0, 5) : [];
    const pedido = await elTrio().orquestador.pide(slug, 'video', { landing, version: v.numero, huellaVersion: v.huella, otraIdea: anteriores });
    const taskId = pedido.tareas[0]?.task_id;
    if (!taskId) { responde(res, 422, { error: pedido.rechazo ?? 'No se pudo encargar el video.' }); return; }
    const r: Registro = { inquilino: slug, landing, version: v.numero, taskId, pedidoPor: quien.usuario, cuando: reloj().toISOString() };
    registro.push(r);
    appendFileSync(rutaRegistro, `${JSON.stringify(r)}\n`);
    responde(res, 202, { encargo: { id: taskId, version: v.numero, estado: pedido.tareas[0]?.estado ?? 'recibida' } });
  }

  async function aprueba(res: ServerResponse, slug: string, landing: string, id: string, quien: Quien): Promise<void> {
    const f = await o.almacen.videos(slug).lee(id);
    if (!f || f.landing !== landing) { responde(res, 404, { error: 'Ese video no existe.' }); return; }
    if (f.aprobado) { responde(res, 409, { error: 'Ese video ya está aprobado.' }); return; }
    const v = await actual(slug, landing);
    if (!v || v.numero !== f.version || v.huella !== f.huellaVersion) { responde(res, 409, { error: `La página cambió desde este video (va en la versión ${v?.numero ?? '?'}): está desactualizado. Pide otro.`, estado: 'desactualizado' }); return; }
    const faltan = porConfirmarDe(v.spec).ranuras.length;
    if (faltan) { responde(res, 422, { error: `La página tiene ${faltan} texto(s) POR CONFIRMAR: escríbelos y pide otro video antes de aprobar.` }); return; }
    const m = await materialDeVersion(o, { inquilino: slug, landing, version: f.version, huellaVersion: f.huellaVersion, proporciones: [...LISTA_PROPORCIONES], otraIdea: [] });
    const finales = await (o.finales ?? finalesDeVerdad)(f, m.material, (n) => o.almacen.videos(slug).archivo(id, n));
    if (!finales.ok) { responde(res, 409, { error: `No se aprobó: ${finales.motivo}.` }); return; }
    try {
      const video = await o.almacen.videos(slug).aprueba(id, finales.finales, quien.usuario, reloj().toISOString());
      const t = elTrio();
      const fila = await t.orquestador.lee(slug, id);
      if (fila?.estado === 'aprobada' && fila.huella) await t.orquestador.aprueba(slug, id, fila.huella, quien.usuario);
      responde(res, 200, { video: { ...video, estado: 'aprobado' } });
    } catch (e) {
      if (!(e instanceof ErrorAlmacen)) throw e;
      responde(res, e.codigo === 'sin-permiso' ? 403 : 409, { error: e.message });
    }
  }

  async function sirve(res: ServerResponse, slug: string, landing: string, id: string, nombre: string): Promise<void> {
    const f = await o.almacen.videos(slug).lee(id);
    const b = f && f.landing === landing ? await o.almacen.videos(slug).archivo(id, nombre as ArchivoVideo) : null;
    if (!b) { responde(res, 404, { error: 'Ese archivo no existe.' }); return; }
    res.statusCode = 200;
    res.setHeader('content-type', TIPOS[extname(nombre)] ?? 'application/octet-stream');
    res.setHeader('cache-control', 'private, max-age=31536000, immutable');
    res.setHeader('x-content-type-options', 'nosniff');
    res.end(b);
  }

  return {
    async atiende(req: IncomingMessage, res: ServerResponse, ruta: string, quien: Quien): Promise<boolean> {
      const m = RUTA.exec(ruta);
      if (!m) return false;
      const [, slug, landing, id, sub] = m as unknown as [string, string, string, string | undefined, string | undefined];
      if (!o.negocios.has(slug)) { responde(res, 404, { error: 'Ese negocio no existe.' }); return true; }
      const metodo = req.method ?? 'GET';
      if (sub === 'aprobacion') {
        if (metodo !== 'POST') { responde(res, 405, { error: 'Método no permitido.' }); return true; }
        // RF-14: aprobar lo hace una persona con el permiso. Un agente recibe 403 aunque traiga permisos.
        if (quien.agente) { responde(res, 403, { error: 'Aprobar un video lo hace una persona.' }); return true; }
        if (await exige(res, quien, slug, 'aprueba', 'Ese negocio no existe.')) await aprueba(res, slug, landing, id!, quien);
        return true;
      }
      if (!(await exige(res, quien, slug, undefined, 'Ese negocio no existe.'))) return true;
      if (sub) { if (metodo === 'GET') await sirve(res, slug, landing, id!, sub); else responde(res, 405, { error: 'Método no permitido.' }); return true; }
      if (metodo === 'GET') await lista(res, slug, landing, quien);
      else if (metodo === 'POST') await encarga(req, res, slug, landing, quien);
      else responde(res, 405, { error: 'Método no permitido.' });
      return true;
    },
    /** Para pruebas y para apagar limpio: espera las corridas en vuelo. */
    async quietas(): Promise<void> { if (trio) await trio.orquestador.quietas(); },
  };
}
