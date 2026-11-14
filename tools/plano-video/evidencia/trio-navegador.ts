/**
 * De un encargo a un video, de punta a punta (spec 016, fase 7): el trío del video en un proceso, con la voz, el
 * transcriptor, HyperFrames y el navegador fijados, sobre la página de Turno 25. Pide `npm run voz`, `npm run navegador`
 * y FFmpeg: no va en `prueba:tools`.
 *
 *   1. RF-73: el encargo pasa por quien reparte (deja la verdad en su expediente) y un agente hace el video en su carpeta.
 *   2. RF-50: el Supervisor juzga las doce reglas sobre el video de verdad y lo aprueba; queda a la espera de una persona.
 *   3. Una persona aprueba la huella exacta; cambiar un byte del paquete revoca la aprobación.
 *   4. Siembras sobre el video real, una por regla que mide u oye el video: una frase que la voz no dice, la voz corrida
 *      0,6 s, un clip que destella cuatro veces por segundo (y uno de dos que pasa), un formato que falta.
 *
 * Uso: node evidencia/trio-navegador.ts [carpeta de salida]
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { revisaLibre } from '../../landing-nicho/dist/index.js';
import {
  CHEQUEOS_VIDEO, cargaMotorDeVoz, compruebaNavegador, criticoReglas, guionistaPlantillas, trioDeVideo, videoDe, type MotorDeVoz,
} from '../dist/index.js';
import { turno25 } from './_turno25.ts';

const SALIDA = process.argv[2] ?? mkdtempSync(join(tmpdir(), 'plano-video-trio-'));
mkdirSync(SALIDA, { recursive: true });
let fallas = 0;
const exige = (nombre: string, ok: boolean, detalle = '') => { if (!ok) fallas += 1; console.log(`${ok ? '✓' : '✗'} ${nombre}${detalle ? ` — ${detalle}` : ''}`); };

const n = await compruebaNavegador();
if (!n.ok) { console.log(`✗ ${n.motivo}`); process.exit(1); }
const { spec, m } = await turno25();
const huellaVersion = `sha256:${execFileSync('sha256sum', { input: JSON.stringify(spec) }).toString().slice(0, 64)}`;
let voz: MotorDeVoz | null = null;
const unaVoz = () => (voz ??= cargaMotorDeVoz());
const revisa = (t: string, prohibidas: readonly string[]) => revisaLibre(t, prohibidas);
const t = trioDeVideo({
  carpeta: join(SALIDA, 'trio'),
  topes: { porTareaUsd: 1, porInquilinoUsd: 2, totalUsd: 5, ventana: { ms: 3_600_000, usd: 5 }, supuestoSinDatoUsd: 0.05 },
  // La voz de la marca vive en el negocio, no en la página: aquí, la de Turno 25 (tú, sin palabras vetadas).
  materialDe: async () => ({ material: m, voz: { trato: 'tu', nuncaUsa: [] }, brief: [] }),
  guionista: guionistaPlantillas, critico: criticoReglas(), voz: unaVoz, revisa,
});
console.log(`Evidencia en ${SALIDA} · Turno 25 · trío del video en proceso\n`);

// 1 y 2. El encargo, de punta a punta.
const inicio = Date.now();
const pedido = await t.orquestador.pide('turno-25', 'video', { landing: 'despachos-contables-descubre', version: 1, huellaVersion });
await t.orquestador.quietas();
const taskId = pedido.tareas[0]?.task_id ?? '';
const fila = await t.orquestador.lee('turno-25', taskId);
exige('quien reparte crea una tarea y deja la verdad en su expediente (RF-73)', pedido.tareas.length === 1 && t.expediente.lee('turno-25', taskId) !== null, taskId);
const v = fila?.veredicto as { veredicto: string; gates: { regla: string; estado: string; evidencia: string }[] } | null | undefined;
exige('el Supervisor juzga las doce reglas sobre el video de verdad y lo aprueba (RF-50)', fila?.estado === 'aprobada' && v?.veredicto === 'aprobado' && v.gates.length === 12 && v.gates.every((g) => g.estado === 'paso'), `${fila?.estado} en ${Math.round((Date.now() - inicio) / 1000)} s, ${fila?.intentos} intento(s)${fila?.motivo ? `: ${fila.motivo}` : ''}`);
for (const g of v?.gates ?? []) console.log(`    ${g.estado === 'paso' ? '·' : '✗'} ${g.regla}: ${g.evidencia.slice(0, 160)}`);
const resultado = fila?.resultado as { worktree?: string } | null | undefined;
const paquete = join(t.volumen, resultado?.worktree ?? '');
const descripcion = (JSON.parse(readFileSync(join(paquete, 'cola.json'), 'utf8')) as { descripcion: string }).descripcion;
exige('con la voz local, la descripción para subirlo también dice que la voz se generó con IA', descripcion.endsWith('La voz de este video se generó con IA.'), descripcion.slice(-80));

// 3. La persona aprueba la huella exacta; un byte cambiado la revoca.
exige('aprobado por el Supervisor no es aprobado: espera a una persona', (await t.orquestador.vigencia('turno-25', taskId)) === 'sin_aprobar');
const a = await t.orquestador.aprueba('turno-25', taskId, fila?.huella ?? '', 'laboratorio');
exige('una persona aprueba la huella exacta', a.ok && (await t.orquestador.vigencia('turno-25', taskId)) === 'vigente', a.ok ? a.huella.slice(0, 16) : a.motivo);
const copiaAntes = join(SALIDA, 'aprobado');
cpSync(paquete, copiaAntes, { recursive: true });
const cola = join(paquete, 'cola.json');
writeFileSync(cola, readFileSync(cola, 'utf8').replace('"titulo": "', '"titulo": "X'));
exige('cambiar un byte del paquete revoca la aprobación', (await t.orquestador.vigencia('turno-25', taskId)) === 'revocada');

// 4. Siembras sobre el video real, cada una en una copia del paquete aprobado.
const ctxDe = (raiz: string) => ({ raiz, inquilino: 'turno-25', taskId, departamento: 'video', archivos: [], referencia: { expediente: t.expediente, voz: unaVoz, revisa } });
async function siembra(nombre: string, regla: string, cambia: (raiz: string) => void, debeCaer = true, patron?: RegExp) {
  const raiz = join(SALIDA, `siembra-${nombre}`);
  rmSync(raiz, { recursive: true, force: true });
  cpSync(copiaAntes, raiz, { recursive: true });
  cambia(raiz);
  const r = await CHEQUEOS_VIDEO[regla]!(ctxDe(raiz));
  const cayo = r.hallazgos.length > 0 && (!patron || patron.test(r.hallazgos.map((x) => x.evidencia).join(' ')));
  exige(`${debeCaer ? 'cae' : 'pasa'} ${regla} con ${nombre}`, debeCaer ? cayo : r.hallazgos.length === 0 && !r.noEjecutable, r.evidencia.slice(0, 200));
}
const ffmpeg = (args: string[]) => execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', ...args]);
await siembra('una frase que la voz no dice', 'video_voz_dice_el_guion', (raiz) => {
  const g = JSON.parse(readFileSync(join(raiz, 'guion.json'), 'utf8'));
  g.frases[1].texto = 'Trabajamos con despachos de todo el país desde hace veinte años';
  writeFileSync(join(raiz, 'guion.json'), JSON.stringify(g));
}, true, /escena 2/);
await siembra('la voz corrida 0,6 s', 'video_voz_en_su_cuadro', (raiz) => {
  const video = videoDe(raiz, '9:16');
  const corrido = `${video}.corrido.mp4`;
  ffmpeg(['-i', video, '-c:v', 'copy', '-af', 'adelay=600:all=1', '-c:a', 'aac', '-shortest', corrido]);
  cpSync(corrido, video);
}, true, /ms después del corte/);
const destella = (hz: number) => (raiz: string) => {
  const video = videoDe(raiz, '9:16');
  // Blanco y negro alternando a `hz` destellos por segundo durante 3 s, con la misma pista de sonido.
  ffmpeg(['-f', 'lavfi', '-i', `color=c=black:s=1080x1920:r=30:d=3`, '-f', 'lavfi', '-i', `color=c=white:s=1080x1920:r=30:d=3`, '-i', video,
    '-filter_complex', `[0:v][1:v]blend=all_expr='if(lt(mod(T*${hz}\\,1)\\,0.5)\\,A\\,B)'[v]`, '-map', '[v]', '-map', '2:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', `${video}.d.mp4`]);
  cpSync(`${video}.d.mp4`, video);
};
await siembra('un clip que destella 4 veces por segundo', 'video_destellos', destella(4), true, /destellos en el segundo/);
await siembra('un clip que destella 2 veces por segundo', 'video_destellos', destella(2), false);
await siembra('el video en 16:9 que falta', 'video_formato', (raiz) => rmSync(videoDe(raiz, '16:9')), true, /falta el video en 16:9/);

console.log(`\n${fallas ? `${fallas} comprobación(es) en rojo` : 'Todo en verde'}. El paquete aprobado y las siembras en ${SALIDA}.`);
process.exit(fallas ? 1 : 0);
