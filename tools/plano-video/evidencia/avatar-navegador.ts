/**
 * El avatar en cámara con el render de verdad (spec 016, fase 7b), HyperFrames 0.9.34 y el navegador fijado, sobre una
 * página de Turno 25. El avatar es un clip de prueba (un contador de FFmpeg) que TRAE SU PROPIO SONIDO, un tono de
 * 1 kHz, para ver si se cuela. Pide el navegador bajado y FFmpeg: no va en `prueba:tools`.
 *
 *   1. RF-72: con avatar, el video sale con una sola pista y el tono del avatar no se oye: la voz del guion manda.
 *   2. El avatar se ve y se mueve en su recuadro; la esquina de enfrente no cambia por él.
 *   3. RF-43: dos renders con el mismo avatar dan la misma huella en cada cuadro.
 *   4. RF-46: el borrador y el final con avatar difieren solo dentro de la franja de la marca (así se puede aprobar).
 *   5. Un avatar que sonaría (sin `muted`) no pasa la revisión del proyecto.
 *
 * Uso: node evidencia/avatar-navegador.ts [carpeta de salida]
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  RECUADRO_AVATAR, UMBRAL_PSNR_DB, ZONA_BORRADOR, comparaFueraDe, compila, composicionBase, compruebaNavegador, cuadrosDistintos, escribeProyecto, mide,
  revisaProyecto, rindeVideo, wavMono16, type Proporcion,
} from '../dist/index.js';
import { turno25 } from './_turno25.ts';

const SALIDA = process.argv[2] ?? mkdtempSync(join(tmpdir(), 'plano-video-avatar-'));
mkdirSync(SALIDA, { recursive: true });
const nueva = (nombre: string) => mkdtempSync(join(SALIDA, `${nombre}-`));
const sha = (b: Uint8Array) => `sha256:${createHash('sha256').update(b).digest('hex')}`;
let fallas = 0;
const exige = (nombre: string, ok: boolean, detalle = '') => { if (!ok) fallas += 1; console.log(`${ok ? '✓' : '✗'} ${nombre}${detalle ? ` — ${detalle}` : ''}`); };

const n = await compruebaNavegador();
if (!n.ok) { console.log(`✗ ${n.motivo}`); process.exit(1); }
const { m, huellaFoto } = await turno25();
const composicion = composicionBase(m, { titular: 'bloques.0.titular', apoyo: 'bloques.0.bajada', imagen: huellaFoto });
const duracion = composicion.escenas.reduce((s, e) => s + e.duracion, 0);

// La voz: un tono de 300 Hz del largo del video. El avatar: un contador con un tono de 1 kHz que no debe oírse.
const voz = (() => { const wav = wavMono16(new Float32Array(Math.round(24_000 * duracion)).map((_, i) => 0.25 * Math.sin((2 * Math.PI * 300 * i) / 24_000)), 24_000); return { wav, huella: sha(wav), segundos: duracion }; })();
const rutaAvatar = join(nueva('clip'), 'avatar.mp4');
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `testsrc2=s=720x1280:r=30:d=${duracion + 0.5}`, '-f', 'lavfi', '-i', `sine=f=1000:d=${duracion + 0.5}`,
  '-shortest', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-c:a', 'aac', rutaAvatar]);
const mp4 = new Uint8Array(readFileSync(rutaAvatar));
const avatar = { mp4, huella: sha(mp4), segundos: (await mide(rutaAvatar)).segundos };

const volumen = (video: string, hz: number) => {
  const r = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i '${video}' -af 'bandpass=f=${hz}:width_type=q:w=20,volumedetect' -vn -f null - 2>&1 | grep mean_volume`], { encoding: 'utf8' });
  return Number(/mean_volume: (-?[\d.]+) dB/.exec(r)?.[1] ?? 'NaN');
};
/** La luma media de un recuadro en un segundo dado. */
const luma = (video: string, segundo: number, x: number, y: number, w: number, h: number) =>
  Number(execFileSync('sh', ['-c', `ffmpeg -hide_banner -loglevel error -ss ${segundo} -i '${video}' -frames:v 1 -vf 'crop=${w}:${h}:${x}:${y},scale=1:1,format=gray' -f rawvideo - | od -An -tu1`], { encoding: 'utf8' }).trim());

for (const p of ['9:16', '16:9'] as Proporcion[]) {
  const pide = (borrador: boolean) => rindeVideo(composicion, m, { proporcion: p, borrador, carpeta: nueva(`${p.replace(':', 'x')}-${borrador ? 'borrador' : 'final'}`), voz, avatar });
  const a = await pide(true);
  const b = await pide(true);
  const f = await pide(false);
  if (!a.ok || !b.ok || !f.ok) { exige(`${p}: se rinde con avatar`, false, [a, b, f].map((x) => (x.ok ? 'ok' : x.motivo)).join(' | ')); continue; }
  exige(`${p}: con avatar sale una sola pista de sonido (RF-72)`, a.medida.pistasDeSonido === 1, `${a.medida.pistasDeSonido} pista(s)`);
  const tono = volumen(a.archivo, 1000);
  const vozDb = volumen(a.archivo, 300);
  exige(`${p}: el tono del avatar no se oye; la voz sí`, vozDb - tono >= 25, `voz ${vozDb} dB, tono del avatar ${tono} dB`);
  const { ancho, alto } = { ancho: a.medida.ancho, alto: a.medida.alto };
  const r = RECUADRO_AVATAR[p];
  const x = ancho - r.margen - r.ancho;
  const y = alto - r.margen - r.alto;
  const l1 = luma(a.archivo, 0.5, x + 20, y + 20, r.ancho - 40, r.alto - 40);
  const l2 = luma(a.archivo, duracion - 0.5, x + 20, y + 20, r.ancho - 40, r.alto - 40);
  const fondo = luma(a.archivo, duracion - 0.5, 20, alto - r.margen - r.alto + 20, 120, 120);
  exige(`${p}: el avatar se ve y se mueve en su recuadro`, l1 !== l2 || Math.abs(l1 - fondo) > 10, `luma del recuadro ${l1} → ${l2}; esquina de enfrente ${fondo}`);
  const distintos = cuadrosDistintos(a.huellas, b.huellas);
  exige(`${p}: dos renders con el mismo avatar dan los mismos cuadros (RF-43)`, distintos.length === 0, `${a.huellas.length} cuadros, ${distintos.length} distintos`);
  const fuera = await comparaFueraDe(a.archivo, f.archivo, ZONA_BORRADOR[p]);
  exige(`${p}: el final con avatar es el borrador fuera de la franja (se puede aprobar, RF-46)`, fuera.bajo.length === 0 && fuera.cuadros > 0, `PSNR mínima ${fuera.minimo.toFixed(1)} dB, umbral ${UMBRAL_PSNR_DB}`);
}

const c = compila(composicion, m, { proporcion: '9:16', borrador: true, voz, avatar });
if (c.ok) {
  const dir = join(nueva('suena'), 'p');
  escribeProyecto(dir, c.compilado);
  writeFileSync(join(dir, 'index.html'), readFileSync(join(dir, 'index.html'), 'utf8').replace(' muted playsinline', ' playsinline'));
  const motivo = revisaProyecto(dir, { voz: c.compilado.voz, avatar: c.compilado.avatar });
  exige('un avatar que sonaría no pasa la revisión', motivo !== null, motivo ?? 'pasó');
}

console.log(`\n${fallas === 0 ? 'todo en verde' : `${fallas} falla(s)`} · evidencia en ${SALIDA}`);
process.exit(fallas === 0 ? 0 : 1);
