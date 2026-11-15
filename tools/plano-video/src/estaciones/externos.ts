/**
 * Las estaciones que pueden usar un servicio externo (spec 016, RF-79 a RF-82 y RF-89), vistas desde el agente del
 * video, que no tiene ninguna llave: le pide al proceso de medios y, si no se puede (apagado, tope, tamiz, sin llave,
 * fallo), hace la estación con lo local y lo dice.
 *
 *   - **Voz** (ElevenLabs): cada toma de cada frase se pide aparte y se verifica con el transcriptor LOCAL, igual que la
 *     voz local (RF-78). Si una frase no se puede pedir, o no dice el guion tras sus tomas, TODO el video se graba con
 *     la voz local: no se mezclan dos voces.
 *   - **En cámara** (HeyGen): un avatar que dice la voz ya grabada y verificada del video, mudo en la composición (el
 *     único sonido sigue siendo la voz). Si no se puede, el video va solo con láminas.
 *   - **Láminas** (generador de imágenes de OpenAI): solo si el negocio no tiene fotos suyas, una imagen para la escena
 *     que llevaría foto, con una indicación hecha de los hechos que cita esa frase y de los colores de la marca, sin
 *     texto ni personas reconocibles. La imagen se convierte a WebP en la máquina, sin red.
 */
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { AvatarCompila } from '../compila.js';
import type { ColoresVideo, ImagenVideo, Material, Proporcion } from '../composicion.js';
import { mide } from '../cuadros.js';
import type { EstadoServicio, MediosExternos } from '../externos/puerta.js';
import { comandoAislado } from '../render.js';
import { grabaFrases, type Audio, type MotorDeVoz, type ResultadoGrabacion } from '../voz.js';
import { ACCION, MARCA, type Guion, type Hecho } from './guion.js';

/** No se pudo usar el servicio externo: la estación sigue con lo local y lo dice. */
export class SinExterno extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'SinExterno';
  }
}

/** Un WAV PCM16 mono a sus muestras. */
export function audioDeWav(wav: Uint8Array): Audio {
  const b = Buffer.from(wav.buffer, wav.byteOffset, wav.byteLength);
  if (b.length < 44 || b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new SinExterno('la voz no llegó en WAV');
  if (b.readUInt16LE(20) !== 1 || b.readUInt16LE(22) !== 1 || b.readUInt16LE(34) !== 16) throw new SinExterno('la voz no es PCM de 16 bits mono');
  const hz = b.readUInt32LE(24);
  const datos = b.subarray(44, 44 + Math.min(b.readUInt32LE(40), b.length - 44));
  const muestras = new Float32Array(Math.floor(datos.length / 2));
  for (let i = 0; i < muestras.length; i++) muestras[i] = datos.readInt16LE(i * 2) / 32768;
  return { muestras, hz };
}

/** La voz de ElevenLabs para este negocio, verificada con el transcriptor local. */
export function vozExterna(medios: MediosExternos, inquilino: string, local: MotorDeVoz, avisos: string[]): MotorDeVoz {
  return {
    id: 'elevenlabs',
    async sintetiza(texto, toma = 1) {
      const r = await medios.pide({ servicio: 'elevenlabs', inquilino, texto, toma });
      if (!r.ok) throw new SinExterno(r.motivo);
      if (r.aviso) avisos.push(r.aviso);
      return audioDeWav(r.bytes);
    },
    transcribe: (a) => local.transcribe(a),
  };
}

/** El índice de la frase cuya escena llevaría foto: la primera, después de la primera, que no es la de la acción. */
export const fraseConFoto = (g: Guion): number | null => {
  const i = g.frases.findIndex((f, n) => n > 0 && !(f.hechos.includes(ACCION) && f.pantalla === null));
  return i < 0 ? null : i;
};

/** La indicación que sale al generador de imágenes: los hechos de la página que cita la frase y los colores. */
export function indicacionDeImagen(marca: string, colores: ColoresVideo, hechos: readonly Hecho[], frase: Guion['frases'][number]): string | null {
  const citados = frase.hechos.filter((id) => id !== ACCION && id !== MARCA).map((id) => hechos.find((h) => h.id === id)?.texto).filter((t): t is string => Boolean(t));
  if (citados.length === 0) return null;
  return [
    `Fotografía para el video de ${marca}, un negocio real.`,
    `Lo que la imagen tiene que evocar, dicho por su página: ${citados.map((t) => `«${t.replace(/\s+/g, ' ').slice(0, 220)}»`).join('; ')}.`,
    `Luz natural y colores que acompañen a ${colores.acento} y ${colores.fondo}.`,
    'Sin texto, sin letras, sin números, sin logotipos y sin personas reconocibles; nada que prometa un resultado.',
  ].join(' ');
}

const corre = promisify(execFile);

/** El PNG del generador, a WebP y sin metadatos, en la máquina y sin red. */
export async function imagenAWebp(png: Uint8Array): Promise<ImagenVideo> {
  const b = Buffer.from(png);
  if (b.length < 33 || b.readUInt32BE(0) !== 0x89504e47 || b.toString('ascii', 12, 16) !== 'IHDR') throw new SinExterno('la imagen no llegó en PNG');
  const ancho = b.readUInt32BE(16);
  const alto = b.readUInt32BE(20);
  if (!(ancho >= 256 && alto >= 256 && ancho <= 4096 && alto <= 4096)) throw new SinExterno(`la imagen mide ${ancho}×${alto}`);
  const c = comandoAislado(['ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error', '-f', 'png_pipe', '-i', 'pipe:0', '-frames:v', '1', '-map_metadata', '-1', '-c:v', 'libwebp', '-quality', '85', '-f', 'webp', 'pipe:1']);
  const hijo = corre(c.programa, [...c.args], { encoding: 'buffer', maxBuffer: 32 * 1024 * 1024, timeout: 60_000 });
  hijo.child.stdin?.end(b);
  const { stdout } = await hijo;
  const webp = new Uint8Array(stdout);
  if (webp.length < 12 || Buffer.from(webp.subarray(8, 12)).toString('ascii') !== 'WEBP') throw new SinExterno('no se pudo convertir la imagen');
  return { bytes: webp, ancho, alto };
}

export const huellaDe = (b: Uint8Array) => `sha256:${createHash('sha256').update(b).digest('hex')}`;

/** El avatar que devolvió HeyGen, escrito en la carpeta de la tarea y medido por FFmpeg: cuánto dura y que trae imagen. */
export async function avatarDe(mp4: Uint8Array, dir: string): Promise<AvatarCompila> {
  const ruta = join(dir, 'avatar.mp4');
  writeFileSync(ruta, mp4);
  try {
    const m = await mide(ruta, { aislado: true });
    if (!(m.ancho > 0 && m.alto > 0 && m.segundos > 0)) throw new SinExterno('el avatar no trae imagen');
    return { mp4, huella: huellaDe(mp4), segundos: m.segundos };
  } catch (x) {
    rmSync(ruta, { force: true });
    throw x instanceof SinExterno ? x : new SinExterno('el avatar no se pudo leer');
  }
}

/** Lo que el agente deja escrito de cada servicio externo en `externos.json`; el Supervisor lo comprueba por su lado. */
export interface UsoExterno {
  readonly servicio: 'elevenlabs' | 'openai-imagenes' | 'heygen';
  readonly usado: boolean;
  readonly motivo: string | null;
  /** La huella del pedido en el proceso de medios y la de lo que devolvió (solo la imagen, que no se vuelve a oír). */
  readonly pedido?: string;
  readonly devuelto?: string;
  readonly imagen?: string;
  readonly proporcion?: Proporcion;
}

export interface OpcionesEstacionesExternas {
  readonly medios?: MediosExternos;
  readonly inquilino: string;
  readonly proporciones: readonly Proporcion[];
  /** La carpeta de la tarea e intento: ahí quedan la imagen y su indicación. */
  readonly dir: string;
  readonly material: Material;
  readonly hechos: readonly Hecho[];
  readonly local: MotorDeVoz;
}

/**
 * Las estaciones de voz y láminas con su servicio externo, si el negocio lo encendió y el proceso de medios lo tiene
 * disponible; si no, con lo local. Lo que pasó con cada servicio queda en `informe()` (para `externos.json`).
 */
export function estacionesExternas(o: OpcionesEstacionesExternas) {
  const avisos: string[] = [];
  const usos = new Map<UsoExterno['servicio'], UsoExterno>();
  const usa = (u: UsoExterno) => { usos.set(u.servicio, u); };
  let estado: readonly EstadoServicio[] | null = null;
  const listo = (id: UsoExterno['servicio']) => {
    const x = estado?.find((s) => s.servicio === id && s.encendido);
    if (x && !x.disponible) usa({ servicio: id, usado: false, motivo: 'encendido, pero sin llave en el proceso de medios' });
    return Boolean(x?.disponible);
  };
  let voz: MotorDeVoz = o.local;

  return {
    async abre() {
      if (!o.medios) return;
      estado = await o.medios.estado(o.inquilino).catch(() => null);
      if (listo('elevenlabs')) voz = vozExterna(o.medios, o.inquilino, o.local, avisos);
    },
    vozId: () => voz.id,
    /** La voz externa, verificada; si no se puede, todo el video con la local: no se mezclan dos voces. */
    async graba(textos: readonly string[]): Promise<ResultadoGrabacion> {
      if (voz !== o.local) {
        try {
          const r = await grabaFrases(textos, voz);
          if (r.ok) { usa({ servicio: 'elevenlabs', usado: true, motivo: null }); return r; }
          usa({ servicio: 'elevenlabs', usado: false, motivo: `la voz de ElevenLabs no dijo el guion: ${r.motivo}` });
        } catch (x) {
          if (!(x instanceof SinExterno)) throw x;
          usa({ servicio: 'elevenlabs', usado: false, motivo: x.message });
        }
        voz = o.local;
      }
      return grabaFrases(textos, o.local);
    },
    /** El material con la imagen generada, si el negocio no tiene fotos y el generador está encendido. */
    async imagenDe(g: Guion): Promise<Material> {
      const m = o.material;
      if (!o.medios || m.imagenes.size > 0 || !listo('openai-imagenes')) return m;
      const i = fraseConFoto(g);
      const indicacion = i === null ? null : indicacionDeImagen(m.marca, m.colores, o.hechos, g.frases[i]!);
      if (!indicacion) { usa({ servicio: 'openai-imagenes', usado: false, motivo: 'ninguna frase cita un hecho que se pueda mostrar' }); return m; }
      const proporcion: Proporcion = o.proporciones.includes('9:16') ? '9:16' : '16:9';
      const r = await o.medios.pide({ servicio: 'openai-imagenes', inquilino: o.inquilino, indicacion, proporcion });
      if (!r.ok) { usa({ servicio: 'openai-imagenes', usado: false, motivo: r.motivo }); return m; }
      try {
        const img = await imagenAWebp(r.bytes);
        const imagen = huellaDe(img.bytes);
        writeFileSync(join(o.dir, 'imagen-generada.png'), r.bytes);
        writeFileSync(join(o.dir, 'indicacion-imagen.txt'), `${indicacion}\n`);
        if (r.aviso) avisos.push(r.aviso);
        usa({ servicio: 'openai-imagenes', usado: true, motivo: null, pedido: r.huella, devuelto: huellaDe(r.bytes), imagen, proporcion });
        return { ...m, imagenes: new Map([[imagen, img]]) };
      } catch (x) {
        if (!(x instanceof SinExterno)) throw x;
        usa({ servicio: 'openai-imagenes', usado: false, motivo: x.message });
        return m;
      }
    },
    /** El avatar de HeyGen que dice la voz del video, si el negocio lo encendió; si no se puede, `null` y se dice. */
    async avatar(pista: { readonly wav: Uint8Array; readonly segundos: number }, duracion: number): Promise<AvatarCompila | null> {
      if (!o.medios || !listo('heygen')) return null;
      const r = await o.medios.pide({ servicio: 'heygen', inquilino: o.inquilino, voz: pista.wav, segundos: pista.segundos, proporcion: '9:16' });
      if (!r.ok) { usa({ servicio: 'heygen', usado: false, motivo: r.motivo }); return null; }
      try {
        const a = await avatarDe(r.bytes, o.dir);
        if (a.segundos + 0.2 < duracion) throw new SinExterno(`el avatar dura ${a.segundos.toFixed(2)} s y el video ${duracion.toFixed(2)} s`);
        if (r.aviso) avisos.push(r.aviso);
        usa({ servicio: 'heygen', usado: true, motivo: null, pedido: r.huella, devuelto: a.huella });
        return a;
      } catch (x) {
        if (!(x instanceof SinExterno)) throw x;
        rmSync(join(o.dir, 'avatar.mp4'), { force: true });
        usa({ servicio: 'heygen', usado: false, motivo: x.message });
        return null;
      }
    },
    informe: () => ({ usos: [...usos.values()], avisos: [...new Set(avisos)] }),
    notas: () => [...[...usos.values()].map((u) => (u.usado ? `${u.servicio}: usado` : `${u.servicio}: no se usó (${u.motivo})`)), ...new Set(avisos)],
  };
}
