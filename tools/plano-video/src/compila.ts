/**
 * La composición, compilada a un proyecto de HyperFrames (spec 016, fase 6): un `index.html` sin scripts, con las
 * escenas en fila y entradas de CSS (`@keyframes`, que HyperFrames busca solo y adelanta cuadro por cuadro), y los
 * archivos que pide: las fuentes de la marca, las fotos del negocio y su logo **byte por byte** (RF-55: se escala, no se
 * redibuja). Todo texto pasa por `esc`; todo color y familia ya se validó; toda ruta es `assets/…`.
 *
 * La marca de borrador (RF-46) es una franja fija arriba (`ZONA_BORRADOR`). La página se compone igual con y sin ella:
 * el video final y el borrador solo pueden diferir dentro de esa franja.
 */
import { createHash } from 'node:crypto';
import {
  FAMILIA, FPS, PROPORCIONES, duracionDe, esquemaColoresVideo, esquemaComposicion,
  type Elemento, type Escena, type Material, type Proporcion,
} from './composicion.js';

export interface Zona { readonly x: number; readonly y: number; readonly ancho: number; readonly alto: number }
/** Donde va la marca de borrador; fuera de ella, el borrador y el final son el mismo video. */
export const ZONA_BORRADOR: Readonly<Record<Proporcion, Zona>> = {
  '9:16': { x: 0, y: 0, ancho: 1080, alto: 150 },
  '16:9': { x: 0, y: 0, ancho: 1920, alto: 110 },
};
export const ROTULO_BORRADOR = 'BORRADOR · sin aprobar';

export interface Compilado {
  readonly html: string;
  /** Lo que va en `assets/`, por su ruta relativa al proyecto. */
  readonly archivos: ReadonlyMap<string, Uint8Array>;
  readonly duracion: number;
  readonly proporcion: Proporcion;
  /** La huella del avatar que lleva (`assets/avatar.mp4`), o `null` (fase 7b). */
  readonly avatar: string | null;
  /** La huella de la voz del guion que lleva (`assets/voz.wav`), o `null` si va sin voz. */
  readonly voz: string | null;
}
export type ResultadoCompila = { readonly ok: true; readonly compilado: Compilado } | { readonly ok: false; readonly motivo: string };

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const n = (x: number) => Number(x.toFixed(4)).toString();

/** Tamaños por proporción, en px: la vertical se lee en un teléfono, la horizontal en una pantalla. */
const MEDIDAS: Readonly<Record<Proporcion, { titular: number; cuerpo: number; etiqueta: number; accion: number; margenX: number; margenY: number; hueco: number }>> = {
  '9:16': { titular: 92, cuerpo: 50, etiqueta: 34, accion: 46, margenX: 72, margenY: 190, hueco: 56 },
  '16:9': { titular: 84, cuerpo: 44, etiqueta: 30, accion: 40, margenX: 144, margenY: 130, hueco: 40 },
};

const ENTRADAS = `@keyframes e-aparece{from{opacity:0}to{opacity:1}}
@keyframes e-sube{from{opacity:0;transform:translateY(48px)}to{opacity:1;transform:none}}
@keyframes e-desliza{from{opacity:0;transform:translateX(-64px)}to{opacity:1;transform:none}}
.e-aparece{animation:e-aparece .5s ease-out both}.e-sube{animation:e-sube .5s cubic-bezier(.2,.8,.2,1) both}.e-desliza{animation:e-desliza .5s cubic-bezier(.2,.8,.2,1) both}`;

/** El recuadro del avatar abajo a la derecha; con él, las escenas dejan ese lado libre (abajo en 9:16, a la derecha en 16:9). */
function avatarCss(p: Proporcion): string {
  const a = RECUADRO_AVATAR[p];
  const t = MEDIDAS[p];
  const aparta = p === '9:16' ? `padding-bottom:${a.alto + a.margen * 2}px` : `padding-right:${a.ancho + a.margen * 2}px`;
  return `.avatar{position:absolute;right:${a.margen}px;bottom:${a.margen}px;width:${a.ancho}px;height:${a.alto}px;object-fit:cover;border-radius:28px;z-index:5}`
    + `.con-avatar .escena{${aparta};padding-top:${t.margenY}px}`;
}

function estilo(m: Material, p: Proporcion, fuentes: string): string {
  const c = m.colores;
  const t = MEDIDAS[p];
  const { ancho, alto } = PROPORCIONES[p];
  const z = ZONA_BORRADOR[p];
  return [
    fuentes,
    `html,body{margin:0;background:${c.fondo}}`,
    `#root{position:relative;width:${ancho}px;height:${alto}px;overflow:hidden;background:${c.fondo}}`,
    `.escena{position:absolute;inset:0;box-sizing:border-box;padding:${t.margenY}px ${t.margenX}px;display:flex;flex-direction:column;align-items:center;gap:${t.hueco}px;overflow:hidden}`,
    '.d-centro{justify-content:center}.d-arriba{justify-content:flex-start}.d-abajo{justify-content:flex-end}',
    `.f-fondo{background:${c.fondo};color:${c.texto}}.f-superficie{background:${c.superficie};color:${c.texto}}`,
    `.f-acento{background:${c.acento};color:${c.sobreAcento}}.f-inverso{background:${c.inverso};color:${c.sobreInverso}}`,
    '.el{position:relative;margin:0;max-width:100%;text-align:center;overflow-wrap:break-word}',
    `.t-titular{font:700 ${t.titular}px/1.08 "${m.tipografia.titulos}",sans-serif}`,
    `.t-cuerpo{font:400 ${t.cuerpo}px/1.3 "${m.tipografia.cuerpo}",sans-serif}`,
    `.t-etiqueta{font:700 ${t.etiqueta}px/1.2 "${m.tipografia.cuerpo}",sans-serif;letter-spacing:.08em;text-transform:uppercase}`,
    `.f-fondo .t-cuerpo,.f-superficie .t-cuerpo{color:${c.textoSuave}}`,
    `.accion{font:700 ${t.accion}px/1.2 "${m.tipografia.cuerpo}",sans-serif;padding:.6em 1.2em;border-radius:999px;background:${c.acento};color:${c.sobreAcento}}`,
    `.f-acento .accion{background:${c.sobreAcento};color:${c.acento}}`,
    '.img{flex:1 1 auto;min-height:0;width:100%;display:flex}.img img{width:100%;height:100%;border-radius:24px}',
    '.a-cubre img{object-fit:cover}.a-contiene img{object-fit:contain}',
    `.logo{max-width:60%;max-height:${Math.round(alto * 0.12)}px;object-fit:contain}`,
    avatarCss(p),
    `.borrador{position:absolute;left:${z.x}px;top:${z.y}px;width:${z.ancho}px;height:${z.alto}px;z-index:10;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.72);color:#fff;font:700 ${Math.round(z.alto * 0.34)}px/1 sans-serif;letter-spacing:.12em}`,
    ENTRADAS,
  ].join('\n');
}

type Paso = { readonly ok: true; readonly html: string } | { readonly ok: false; readonly motivo: string };

/** Lo común de un elemento con tiempo: su clase de entrada y su retraso, y el tiempo de su escena (HyperFrames lo pide). */
function tiempo(e: Elemento, inicio: number, duracion: number): { clases: string; attrs: string } {
  return {
    clases: e.entrada === 'ninguna' ? '' : ` e-${e.entrada}`,
    attrs: ` data-start="${n(inicio)}" data-duration="${n(duracion)}"${e.entrada !== 'ninguna' && e.retraso ? ` style="animation-delay:${n(e.retraso)}s"` : ''}`,
  };
}

function elemento(e: Elemento, m: Material, id: string, inicio: number, duracion: number, archivos: Map<string, Uint8Array>): Paso {
  const t = tiempo(e, inicio, duracion);
  switch (e.tipo) {
    case 'texto': {
      const texto = m.textos.get(e.ruta);
      if (texto === undefined) return { ok: false, motivo: `el texto «${e.ruta}» no está en esta versión de la página` };
      return { ok: true, html: `<p id="${id}" class="clip el t-${e.estilo}${t.clases}"${t.attrs}>${esc(texto)}</p>` };
    }
    case 'imagen': {
      const img = m.imagenes.get(e.huella);
      if (!img) return { ok: false, motivo: 'esa foto no es de este negocio' };
      const ruta = `assets/img-${e.huella.slice(7, 23)}.webp`;
      archivos.set(ruta, img.bytes);
      return { ok: true, html: `<figure id="${id}" class="clip el img a-${e.ajuste}${t.clases}"${t.attrs}><img src="${ruta}" width="${img.ancho}" height="${img.alto}" alt=""></figure>` };
    }
    case 'logo': {
      if (!m.logo) return { ok: false, motivo: 'el negocio no tiene logo subido' };
      const ruta = `assets/logo.${m.logo.formato === 'jpeg' ? 'jpg' : m.logo.formato}`;
      archivos.set(ruta, m.logo.bytes);
      return { ok: true, html: `<img id="${id}" class="clip el logo${t.clases}"${t.attrs} src="${ruta}" alt="">` };
    }
    case 'accion':
      return { ok: true, html: `<p id="${id}" class="clip el accion${t.clases}"${t.attrs}>${esc(m.accion)}</p>` };
  }
}

function escena(s: Escena, i: number, inicio: number, m: Material, archivos: Map<string, Uint8Array>): Paso {
  const partes: string[] = [];
  for (const [k, e] of s.elementos.entries()) {
    const r = elemento(e, m, `s${i}e${k}`, inicio, s.duracion, archivos);
    if (!r.ok) return { ok: false, motivo: `escena ${i + 1}: ${r.motivo}` };
    partes.push(r.html);
  }
  return { ok: true, html: `<div id="s${i}" class="clip escena f-${s.fondo} d-${s.disposicion}" data-start="${n(inicio)}" data-duration="${n(s.duracion)}">${partes.join('')}</div>` };
}

function fuentesDe(m: Material, archivos: Map<string, Uint8Array>): Paso {
  const reglas: string[] = [];
  for (const f of m.tipografia.fuentes) {
    if (!FAMILIA.test(f.familia) || !/^\d{3}( \d{3})?$/.test(f.peso)) return { ok: false, motivo: `la fuente «${f.familia.slice(0, 40)}» no tiene un nombre o un peso válido` };
    const ruta = `assets/fuentes/${createHash('sha256').update(f.bytes).digest('hex').slice(0, 16)}.woff2`;
    archivos.set(ruta, f.bytes);
    reglas.push(`@font-face{font-family:"${f.familia}";src:url(${ruta}) format("woff2");font-weight:${f.peso};font-style:normal;font-display:block}`);
  }
  return { ok: true, html: reglas.join('\n') };
}

/** La voz del guion (RF-72): una pista WAV del largo del video, con su huella. */
export interface VozCompila { readonly wav: Uint8Array; readonly huella: string; readonly segundos: number }
export const RUTA_VOZ = 'assets/voz.wav';

/**
 * El avatar en cámara (fase 7b, HeyGen): un clip que dice la misma voz del guion, ya verificada, mudo (su sonido no entra:
 * el único sonido es la voz, RF-72), en un recuadro que no tapa el texto. Dura lo mismo que el video.
 */
export interface AvatarCompila { readonly mp4: Uint8Array; readonly huella: string; readonly segundos: number }
export const RUTA_AVATAR = 'assets/avatar.mp4';
/** Dónde va el recuadro del avatar, y cuánto se aparta el texto para no quedar debajo. */
export const RECUADRO_AVATAR: Readonly<Record<Proporcion, { readonly ancho: number; readonly alto: number; readonly margen: number }>> = {
  '9:16': { ancho: 324, alto: 576, margen: 48 },
  '16:9': { ancho: 288, alto: 512, margen: 48 },
};

export interface OpcionesCompila { readonly proporcion: Proporcion; readonly borrador: boolean; readonly voz?: VozCompila; readonly avatar?: AvatarCompila }

/** Compila una composición (todavía sin validar) con su material. Lo que no cabe en el contrato no compila y dice por qué. */
export function compila(entrada: unknown, m: Material, o: OpcionesCompila): ResultadoCompila {
  const c = esquemaComposicion.safeParse(entrada);
  if (!c.success) return { ok: false, motivo: `la composición no es válida: ${c.error.issues.slice(0, 3).map((x) => `${x.path.join('.') || 'composición'} ${x.message}`).join('; ')}` };
  if (!esquemaColoresVideo.safeParse(m.colores).success) return { ok: false, motivo: 'los colores de la marca no son válidos' };
  if (!FAMILIA.test(m.tipografia.titulos) || !FAMILIA.test(m.tipografia.cuerpo)) return { ok: false, motivo: 'la tipografía de la marca no tiene un nombre válido' };
  const archivos = new Map<string, Uint8Array>();
  const fuentes = fuentesDe(m, archivos);
  if (!fuentes.ok) return fuentes;
  // Una fuente de la máquina cambia los cuadros de una máquina a otra: solo las que trae la marca, con su archivo.
  const sinArchivo = [m.tipografia.titulos, m.tipografia.cuerpo].find((f) => !m.tipografia.fuentes.some((x) => x.familia === f));
  if (sinArchivo) return { ok: false, motivo: `la familia «${sinArchivo}» no tiene archivo: el video solo usa las fuentes que trae la marca` };
  const escenas: string[] = [];
  let inicio = 0;
  for (const [i, s] of c.data.escenas.entries()) {
    const r = escena(s, i, inicio, m, archivos);
    if (!r.ok) return r;
    escenas.push(r.html);
    inicio = Math.round((inicio + s.duracion) * FPS) / FPS;
  }
  const duracion = duracionDe(c.data);
  if (o.voz && Math.abs(o.voz.segundos - duracion) > 1 / FPS) return { ok: false, motivo: `la voz dura ${o.voz.segundos.toFixed(2)} s y el video ${duracion.toFixed(2)} s: la pista va del largo del video` };
  if (o.voz) archivos.set(RUTA_VOZ, o.voz.wav);
  if (o.avatar && !o.voz) return { ok: false, motivo: 'el avatar dice la voz del guion: sin voz no hay avatar' };
  if (o.avatar && o.avatar.segundos + 0.2 < duracion) return { ok: false, motivo: `el avatar dura ${o.avatar.segundos.toFixed(2)} s y el video ${duracion.toFixed(2)} s: dice toda la voz` };
  if (o.avatar) archivos.set(RUTA_AVATAR, o.avatar.mp4);
  const avatar = o.avatar ? `<video id="avatar" class="clip avatar" data-start="0" data-duration="${n(duracion)}" data-track-index="1" src="${RUTA_AVATAR}" muted playsinline></video>` : '';
  const voz = o.voz ? `<audio id="voz" class="clip" data-start="0" data-duration="${n(duracion)}" data-track-index="0" src="${RUTA_VOZ}"></audio>` : '';
  const { ancho, alto } = PROPORCIONES[o.proporcion];
  const borrador = o.borrador ? `<div id="borrador" class="clip borrador" data-start="0" data-duration="${n(duracion)}">${esc(ROTULO_BORRADOR)}</div>` : '';
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(m.marca)}</title><style>${estilo(m, o.proporcion, fuentes.html)}</style></head><body>`
    + `<div id="root"${o.avatar ? ' class="con-avatar"' : ''} data-composition-id="root" data-width="${ancho}" data-height="${alto}" data-duration="${n(duracion)}" data-fps="${FPS}" data-no-timeline>`
    + `${escenas.join('')}${avatar}${borrador}${voz}</div></body></html>\n`;
  return { ok: true, compilado: { html, archivos, duracion, proporcion: o.proporcion, voz: o.voz?.huella ?? null, avatar: o.avatar?.huella ?? null } };
}
