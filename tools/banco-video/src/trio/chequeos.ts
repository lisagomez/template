/**
 * Los chequeos del Supervisor del banco. Corren sobre el artefacto del intento, en disco, y le creen
 * solo a lo que miden: ffprobe para el clip, la huella para la lista, y para lo que se pidió el
 * archivo de encargos que escribió el conductor (la `referencia`), nunca lo que diga el Ejecutor.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Chequeo, ContextoChequeo, SalidaChequeo } from '../../../trio/dist/index.js';
import { cargaEscenas, fotogramasPedidos } from '../escenas.js';
import type { Encargo } from '../encargos.js';
import { ESCENAS, MANIFIESTO, exigeLista, leeLista } from '../lista.js';
import { duracionFuera, mide, mideImagen, sha256Archivo } from '../medios.js';
import { DURACION_S, TOLERANCIA_DURACION, claveToma, intento } from '../tipos.js';

/** Lo que el Supervisor lee de su lado: los encargos y el volumen, para encontrar la lista aprobada. */
export interface ReferenciaBanco { readonly encargos: ReadonlyMap<string, Encargo>; readonly volumen: string }

const ok = (evidencia: string): SalidaChequeo => ({ hallazgos: [], evidencia });
const mal = (regla: string, evidencia: string, archivo?: string): SalidaChequeo => ({ hallazgos: [{ regla, evidencia, ...(archivo ? { archivo } : {}) }], evidencia });
const sinReferencia = (ctx: ContextoChequeo) => ctx.referencia === null || typeof ctx.referencia !== 'object';

export const clipLegible: Chequeo = async ({ raiz, archivos }) => {
  if (!archivos.includes('clip.mp4')) return mal('clip-legible', 'RF-16: sin salida (no hay clip.mp4)');
  try {
    const m = await mide(join(raiz, 'clip.mp4'));
    return ok(`clip legible: ${m.ancho}x${m.alto}, ${m.fps} fps, ${m.duracion_s} s`);
  } catch (e) {
    return mal('clip-legible', `RF-16: clip.mp4 no es un video legible (${e instanceof Error ? e.message : String(e)})`, 'clip.mp4');
  }
};

export const duracion: Chequeo = async ({ raiz, archivos }) => {
  if (!archivos.includes('clip.mp4')) return mal('duracion', 'RF-16: sin clip no hay duración');
  const d = (await mide(join(raiz, 'clip.mp4')).catch(() => null))?.duracion_s ?? null;
  return duracionFuera(d, DURACION_S, TOLERANCIA_DURACION)
    ? mal('duracion', `RF-16: duración ${d ?? 'ilegible'} s, fuera de ${DURACION_S} s ± ${TOLERANCIA_DURACION * 100} %`, 'clip.mp4')
    : ok(`duración ${d} s dentro de ${DURACION_S} s ± ${TOLERANCIA_DURACION * 100} %`);
};

function intentoDe(raiz: string) {
  const ruta = join(raiz, 'registro.json');
  return existsSync(ruta) ? intento.safeParse(JSON.parse(readFileSync(ruta, 'utf8'))) : null;
}

export const hilo: Chequeo = (ctx) => {
  if (sinReferencia(ctx)) return { hallazgos: [], evidencia: 'sin referencia de encargos', noEjecutable: true };
  const ref = ctx.referencia as ReferenciaBanco;
  const r = intentoDe(ctx.raiz);
  if (!r?.success) return mal('hilo', 'el intento no dejó un registro.json válido', 'registro.json');
  const e = ref.encargos.get(ctx.taskId);
  if (!e?.toma) return mal('hilo', `nadie encargó ${ctx.taskId}: una toma sin encargo no cuenta`);
  if (r.data.task_id !== ctx.taskId) return mal('hilo', `el registro dice ${r.data.task_id}, la tarea es ${ctx.taskId}`, 'registro.json');
  if (claveToma(r.data.toma) !== claveToma(e.toma)) return mal('hilo', `el registro dice ${claveToma(r.data.toma)}, se encargó ${claveToma(e.toma)}`, 'registro.json');
  return ok(`hilo ${ctx.taskId}: ${claveToma(e.toma)}, semilla ${r.data.semilla}`);
};

export const perimetro: Chequeo = async (ctx) => {
  if (sinReferencia(ctx)) return { hallazgos: [], evidencia: 'sin referencia de encargos', noEjecutable: true };
  const ref = ctx.referencia as ReferenciaBanco;
  const e = ref.encargos.get(ctx.taskId);
  const r = intentoDe(ctx.raiz);
  if (!e?.lista || !e.toma || !r?.success) return mal('perimetro', 'sin encargo con lista aprobada: no se puede saber qué salió');
  let lista;
  try { lista = exigeLista(join(ref.volumen, e.lista.dir), e.lista.huella); } catch (x) { return mal('perimetro', `RF-3: ${x instanceof Error ? x.message : String(x)}`); }
  if (r.data.sin_fotograma_clave) return ok('RF-9: este motor va sin fotograma clave; salió solo la descripción aprobada');
  const f = lista.fotogramas.find((x) => x.escena === e.toma!.escena && x.formato === e.toma!.formato);
  return f && f.sha256 === r.data.fotograma_sha256
    ? ok(`RF-38: salió el fotograma aprobado ${f.archivo}`)
    : mal('perimetro', `RF-38: el fotograma que salió (${r.data.fotograma_sha256 ?? 'ninguno'}) no es el aprobado para ${e.toma.escena}-${e.toma.formato}`, 'registro.json');
};

export const listaCompleta: Chequeo = async ({ raiz, archivos }) => {
  if (!archivos.includes(MANIFIESTO) || !archivos.includes(ESCENAS)) return mal('lista-completa', 'faltan lista.json o escenas.json');
  let esc;
  try { esc = cargaEscenas(join(raiz, ESCENAS)); } catch (e) { return mal('lista-completa', `RF-1/RF-2: ${e instanceof Error ? e.message : String(e)}`, ESCENAS); }
  const m = leeLista(raiz);
  if (m.escenas_sha256 !== await sha256Archivo(join(raiz, ESCENAS))) return mal('lista-completa', 'el manifiesto no es de estas escenas', MANIFIESTO);
  const hallazgos = [];
  for (const p of fotogramasPedidos(esc)) {
    const f = m.fotogramas.find((x) => x.escena === p.escena && x.formato === p.formato);
    if (!f || !archivos.includes(f.archivo)) { hallazgos.push({ regla: 'lista-completa', evidencia: `falta el fotograma ${p.escena}-${p.formato}` }); continue; }
    const medida = await mideImagen(join(raiz, f.archivo)).catch(() => null);
    const sha = await sha256Archivo(join(raiz, f.archivo));
    if (!medida || medida.ancho !== p.ancho || medida.alto !== p.alto) hallazgos.push({ regla: 'lista-completa', evidencia: `${f.archivo}: ${medida ? `${medida.ancho}x${medida.alto}` : 'ilegible'}, se pidió ${p.ancho}x${p.alto}`, archivo: f.archivo });
    else if (sha !== f.sha256) hallazgos.push({ regla: 'lista-completa', evidencia: `${f.archivo}: la huella no es la del manifiesto`, archivo: f.archivo });
  }
  return hallazgos.length ? { hallazgos, evidencia: `${hallazgos.length} hallazgos` } : ok(`10 escenas con su declaración RF-2 y ${m.fotogramas.length} fotogramas a su resolución exacta`);
};

export const modeloCloudflare: Chequeo = ({ raiz, archivos }) => {
  if (!archivos.includes(MANIFIESTO)) return mal('modelo-cloudflare', 'falta lista.json');
  const m = leeLista(raiz);
  return m.modelo.startsWith('@cf/') ? ok(`fotogramas con ${m.modelo}, alojado por Cloudflare`) : mal('modelo-cloudflare', `los fotogramas salieron de ${m.modelo}, que no es @cf/`, MANIFIESTO);
};

export const CHEQUEOS: Readonly<Record<string, Chequeo>> = { clipLegible, duracion, hilo, perimetro, listaCompleta, modeloCloudflare };
