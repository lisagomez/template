/** Lo que comparten las pruebas del banco: el guion de la simulación, temporales y el trío en tres procesos. */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { levantaLaboratorio, type Laboratorio } from '../../trio/dist/a2a/index.js';
import { cargaEscenas, cargaMotores, type Guion } from '../dist/index.js';

export const CONFIG = fileURLToPath(new URL('../config/', import.meta.url));
export const RUTA_ESCENAS = join(CONFIG, 'escenas.json');
export const ESCENAS = cargaEscenas(RUTA_ESCENAS);
export const MOTORES = cargaMotores(join(CONFIG, 'motores.json'));
const creadas: string[] = [];
// `node --test` corre cada archivo en su propio proceso: al salir se borra lo que creó este, pase o falle.
// Una corrida de banco.ts dejaba ~372 MB en /tmp, que en la máquina del laboratorio vive en la RAM.
process.on('exit', () => { for (const d of creadas) rmSync(d, { recursive: true, force: true }); });
export const temporal = (p = 'banco-video-') => { const d = mkdtempSync(join(tmpdir(), p)); creadas.push(d); return d; };

/** Una corrida simulada barata: cabe de sobra en el tope, salvo que la prueba lo cambie. */
export const guionBase = (extra: Partial<Guion> = {}): Guion => ({
  tarifa_usd_hora: 3.19,
  motores: {
    'wan-2.2': { fps: 16, audio: false, pared_s: 120, gpu_s: 110, vram_max_mb: 71_000 },
    'ltx-2.5': { fps: 24, audio: true, pared_s: 30, gpu_s: 25, vram_max_mb: 48_000 },
    referencia: { fps: 24, audio: true, pared_s: 0, gpu_s: 0, vram_max_mb: 0 },
  },
  costo_referencia_usd: 0.103,
  costo_fotograma_usd: 0.03,
  fallos: {},
  sin_costo: [],
  arranque_s: 300,
  nube: { secure: [MOTORES.gpu.tipo], community: [] }, // la GPU que nombra la configuración de la corrida
  ...extra,
});

export const ESTIMADOS: Record<string, number> = { 'wan-2.2': 1.6, 'ltx-2.5': 0.27, referencia: 0.103, fotograma: 0.05 };

const SERVICIOS = fileURLToPath(new URL('../servicios/', import.meta.url));

/** El trío del banco en tres procesos A2A (127.0.0.1, llaves de un solo uso), con proveedores simulados. */
export async function levantaBanco(raiz: string, env: Record<string, string>): Promise<Laboratorio> {
  return levantaLaboratorio({
    scripts: { ejecutor: join(SERVICIOS, 'ejecutor.ts'), supervisor: join(SERVICIOS, 'supervisor.ts'), orquestador: join(SERVICIOS, 'orquestador.ts') },
    env: { BANCO_VIDEO_RAIZ: raiz, BANCO_VIDEO_PROVEEDORES: 'simulados', BANCO_VIDEO_PAUSA_MS: '50', ...env },
    salida: process.env.BANCO_VIDEO_VERBOSO ? 'inherit' : 'pipe',
  });
}

export const escribeGuion = (dir: string, g: Guion) => { const r = join(dir, 'guion.json'); writeFileSync(r, JSON.stringify(g)); return r; };

/** Un clip de prueba real (FFmpeg), con audio si se pide y con un comentario en los metadatos del contenedor. */
export async function clipDePrueba(ruta: string, o: { audio?: boolean; comentario?: string; dur?: number; tam?: string } = {}): Promise<void> {
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const audio = o.audio ? ['-f', 'lavfi', '-i', `sine=frequency=440:duration=${o.dur ?? 5}`] : [];
  await promisify(execFile)('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `testsrc2=size=${o.tam ?? '320x180'}:rate=8`, ...audio, '-t', String(o.dur ?? 5),
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', ...(o.audio ? ['-c:a', 'aac'] : []), ...(o.comentario ? ['-metadata', `comment=${o.comentario}`] : []), '-shortest', ruta]);
}
