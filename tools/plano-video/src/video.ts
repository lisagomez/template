/**
 * Un video de punta a punta (spec 016, fase 6): la composición se compila con su material, el proyecto se escribe en una
 * carpeta nueva y se revisa, se rinde aislado y se mide. Cada paso que falla lo dice y nada sigue: no queda un video a
 * medias y la página no cambia (RF-49).
 */
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { compila } from './compila.js';
import { huellasDeCuadros, mide, type Medida } from './cuadros.js';
import type { Material, Proporcion } from './composicion.js';
import type { AvatarCompila, VozCompila } from './compila.js';
import { escribeProyecto, revisaProyecto } from './proyecto.js';
import { rinde, type OpcionesRender } from './render.js';

export interface PideVideo {
  readonly proporcion: Proporcion;
  readonly borrador: boolean;
  /** Una carpeta nueva o vacía: ahí quedan el proyecto y el video. */
  readonly carpeta: string;
  /** Sin pasar de `TIEMPO_MAXIMO_MS` (180 s); sin él, ese máximo. */
  readonly tiempoMaximoMs?: number;
  readonly calidad?: OpcionesRender['calidad'];
  readonly navegador?: OpcionesRender['navegador'];
  /** La voz del guion (RF-72): sin ella el video sale mudo. */
  readonly voz?: VozCompila;
  /** El avatar en cámara (fase 7b), mudo: dice la misma voz. */
  readonly avatar?: AvatarCompila;
}

export type Video =
  | { readonly ok: true; readonly archivo: string; readonly proyecto: string; readonly medida: Medida; readonly huellas: readonly string[]; readonly ms: number }
  | { readonly ok: false; readonly motivo: string };

export async function rindeVideo(composicion: unknown, material: Material, p: PideVideo): Promise<Video> {
  const c = compila(composicion, material, { proporcion: p.proporcion, borrador: p.borrador, ...(p.voz ? { voz: p.voz } : {}), ...(p.avatar ? { avatar: p.avatar } : {}) });
  if (!c.ok) return c;
  mkdirSync(p.carpeta, { recursive: true });
  if (readdirSync(p.carpeta).length) return { ok: false, motivo: 'la carpeta del video tiene que estar vacía' };
  const proyecto = join(p.carpeta, 'proyecto');
  escribeProyecto(proyecto, c.compilado);
  const revision = revisaProyecto(proyecto, { voz: c.compilado.voz, avatar: c.compilado.avatar });
  if (revision) return { ok: false, motivo: revision };
  const archivo = join(p.carpeta, `video-${p.proporcion.replace(':', 'x')}${p.borrador ? '-borrador' : ''}.mp4`);
  const r = await rinde({ proyecto, salida: archivo, ...(p.tiempoMaximoMs ? { tiempoMaximoMs: p.tiempoMaximoMs } : {}), ...(p.calidad ? { calidad: p.calidad } : {}), ...(p.navegador ? { navegador: p.navegador } : {}) });
  if (!r.ok) return r;
  const medida = await mide(archivo);
  const esperadas = c.compilado.voz ? 1 : 0;
  if (medida.pistasDeSonido !== esperadas) {
    rmSync(archivo, { force: true });
    return { ok: false, motivo: `el video salió con ${medida.pistasDeSonido} pista(s) de sonido y se esperaba${esperadas ? ' una, la voz del guion' : 'n cero'}; no se entrega: el único sonido de un video es la voz de su guion, que pone su estación (RF-72)` };
  }
  return { ok: true, archivo, proyecto, medida, huellas: await huellasDeCuadros(archivo), ms: r.ms };
}
