/**
 * De un encargo a un video con los tres servicios externos encendidos (spec 016, fase 7b), de punta a punta y SIN RED:
 * el trío del video, la voz y el transcriptor locales, HyperFrames y el navegador fijados, y la puerta de verdad del
 * proceso de medios con proveedores simulados EN LA MÁQUINA en lugar de ElevenLabs, OpenAI y HeyGen:
 *   - «ElevenLabs» graba cada frase con la voz local (así lo que vuelve dice el guion de verdad);
 *   - «OpenAI» devuelve una imagen de prueba de FFmpeg;
 *   - «HeyGen» devuelve un clip de prueba del largo de la voz, CON SU PROPIO TONO de 1 kHz (para ver que no se cuela).
 * Sobre la página de Turno 25 sin fotos (para que entre la imagen generada). Pide `npm run voz`, `npm run navegador` y
 * FFmpeg: no va en `prueba:tools`.
 *
 *   1. El Supervisor juzga las doce reglas y aprueba un video con voz externa, imagen generada y avatar.
 *   2. A «ElevenLabs» salieron solo frases del guion; a «OpenAI», una indicación sin correo, teléfono ni dirección.
 *   3. El video lleva una sola pista y el tono del avatar no se oye.
 *   4. RF-82: el mismo encargo otra vez no llama a ningún servicio: todo sale de la caché por huella.
 *
 * Uso: node evidencia/trio-externos-navegador.ts [carpeta de salida]
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { revisaLibre } from '../../landing-nicho/dist/index.js';
import {
  cacheArchivo, cargaMotorDeVoz, compruebaNavegador, creaPuerta, criticoReglas, guionistaPlantillas, leeExternos, libroArchivo, mide, trioDeVideo, videoDe,
  wavDePcm16, type AdaptadorExterno, type MotorDeVoz,
} from '../dist/index.js';
import { turno25 } from './_turno25.ts';

const SALIDA = process.argv[2] ?? mkdtempSync(join(tmpdir(), 'plano-video-externos-'));
mkdirSync(SALIDA, { recursive: true });
let fallas = 0;
const exige = (nombre: string, ok: boolean, detalle = '') => { if (!ok) fallas += 1; console.log(`${ok ? '✓' : '✗'} ${nombre}${detalle ? ` — ${detalle}` : ''}`); };

const n = await compruebaNavegador();
if (!n.ok) { console.log(`✗ ${n.motivo}`); process.exit(1); }
const { spec, m: conFotos } = await turno25();
const m = { ...conFotos, imagenes: new Map() };
const huellaVersion = `sha256:${execFileSync('sha256sum', { input: JSON.stringify(spec) }).toString().slice(0, 64)}`;
let voz: MotorDeVoz | null = null;
const unaVoz = () => (voz ??= cargaMotorDeVoz());

// Los proveedores simulados, en la máquina. Cada llamada queda anotada.
const salio: { servicio: string; que: string }[] = [];
const archivo = (nombre: string, args: string[]) => { const r = join(SALIDA, nombre); execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args, r]); return new Uint8Array(readFileSync(r)); };
const eleven: AdaptadorExterno = {
  id: 'elevenlabs', tipo: 'audio/wav', disponible: true, fijado: 'simulado|piper', estima: () => 0.001,
  async llama(p) {
    if (p.servicio !== 'elevenlabs') throw new Error('otro');
    salio.push({ servicio: 'elevenlabs', que: p.texto });
    const a = await unaVoz().sintetiza(p.texto);
    const b = Buffer.alloc(a.muestras.length * 2);
    a.muestras.forEach((x, i) => b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x * 32767))), i * 2));
    return { bytes: wavDePcm16(new Uint8Array(b), a.hz), costeUsd: null };
  },
};
const imagen: AdaptadorExterno = {
  id: 'openai-imagenes', tipo: 'image/png', disponible: true, fijado: 'simulado', estima: () => 0.07,
  async llama(p) {
    if (p.servicio !== 'openai-imagenes') throw new Error('otro');
    salio.push({ servicio: 'openai-imagenes', que: p.indicacion });
    return { bytes: archivo('imagen-simulada.png', ['-f', 'lavfi', '-i', 'gradients=s=1024x1536:c0=0x1f3a5f:c1=0xf4f1ea:d=1', '-frames:v', '1']), costeUsd: null };
  },
};
const heygen: AdaptadorExterno = {
  id: 'heygen', tipo: 'video/mp4', disponible: true, fijado: 'simulado', estima: () => 0.5,
  async llama(p) {
    if (p.servicio !== 'heygen') throw new Error('otro');
    salio.push({ servicio: 'heygen', que: `voz de ${p.segundos.toFixed(2)} s` });
    const d = (p.segundos + 0.3).toFixed(2);
    return { bytes: archivo('avatar-simulado.mp4', ['-f', 'lavfi', '-i', `testsrc2=s=720x1280:r=30:d=${d}`, '-f', 'lavfi', '-i', `sine=f=1000:d=${d}`, '-shortest', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-c:a', 'aac']), costeUsd: null };
  },
};
const medios = creaPuerta({
  config: leeExternos(), libro: libroArchivo(join(SALIDA, 'medios')), cache: cacheArchivo(join(SALIDA, 'medios')), adaptadores: [eleven, imagen, heygen],
  permisos: { registros: async () => (['elevenlabs', 'openai-imagenes', 'heygen'] as const).map((servicio) => ({ servicio, encendido: true, opciones: { voz: 'VozSimulada1234', avatar: 'avatar_simulado' }, topeUsdMes: null })) },
});

const revisa = (t: string, prohibidas: readonly string[]) => revisaLibre(t, prohibidas);
const t = trioDeVideo({
  carpeta: join(SALIDA, 'trio'),
  topes: { porTareaUsd: 1, porInquilinoUsd: 2, totalUsd: 5, ventana: { ms: 3_600_000, usd: 5 }, supuestoSinDatoUsd: 0.05 },
  materialDe: async () => ({ material: m, voz: { trato: 'tu', nuncaUsa: [] }, brief: [] }),
  guionista: guionistaPlantillas, critico: criticoReglas(), voz: unaVoz, revisa, externos: medios,
});
console.log(`Evidencia en ${SALIDA} · Turno 25 sin fotos · los tres servicios encendidos, simulados en la máquina\n`);

async function encarga() {
  const inicio = Date.now();
  const pedido = await t.orquestador.pide('turno-25', 'video', { landing: 'despachos-contables-descubre', version: 1, huellaVersion });
  await t.orquestador.quietas();
  const taskId = pedido.tareas[0]?.task_id ?? '';
  const fila = await t.orquestador.lee('turno-25', taskId);
  const paquete = join(t.volumen, (fila?.resultado as { worktree?: string } | null | undefined)?.worktree ?? '');
  return { fila, paquete, segundos: Math.round((Date.now() - inicio) / 1000) };
}

// 1. De punta a punta.
const uno = await encarga();
const v = uno.fila?.veredicto as { veredicto: string; gates: { regla: string; estado: string; evidencia: string }[] } | null | undefined;
exige('el Supervisor juzga las doce reglas y aprueba el video con los tres servicios', uno.fila?.estado === 'aprobada' && v?.veredicto === 'aprobado' && v.gates.length === 12 && v.gates.every((g) => g.estado === 'paso'),
  `${uno.fila?.estado} en ${uno.segundos} s, ${uno.fila?.intentos} intento(s)${uno.fila?.motivo ? `: ${uno.fila.motivo}` : ''}`);
for (const g of v?.gates ?? []) console.log(`    ${g.estado === 'paso' ? '·' : '✗'} ${g.regla}: ${g.evidencia.slice(0, 150)}`);
const usos = (JSON.parse(readFileSync(join(uno.paquete, 'externos.json'), 'utf8')) as { usos: { servicio: string; usado: boolean; motivo: string | null }[] }).usos;
exige('se usaron los tres: la voz, la imagen y el avatar', ['elevenlabs', 'openai-imagenes', 'heygen'].every((s) => usos.some((u) => u.servicio === s && u.usado)), JSON.stringify(usos));
const descripcion = (JSON.parse(readFileSync(join(uno.paquete, 'cola.json'), 'utf8')) as { descripcion: string }).descripcion;
exige('la descripción para subirlo dice que la voz, el presentador y una imagen se generaron con IA', descripcion.endsWith('La voz, el presentador y una imagen de este video se generaron con IA.'), descripcion.slice(-90));

// 2. Qué salió.
const guion = (JSON.parse(readFileSync(join(uno.paquete, 'guion.json'), 'utf8')) as { frases: { texto: string }[] }).frases.map((f) => f.texto);
exige('a «ElevenLabs» salieron solo frases del guion', salio.filter((s) => s.servicio === 'elevenlabs').every((s) => guion.includes(s.que)), `${salio.filter((s) => s.servicio === 'elevenlabs').length} frases`);
const indicacion = salio.find((s) => s.servicio === 'openai-imagenes')?.que ?? '';
exige('a «OpenAI» salió una indicación sin correo, teléfono ni dirección', indicacion.length > 0 && !/@|\d{8,}|https?:|www\./.test(indicacion), indicacion.slice(0, 160));

// 3. El sonido.
const video = videoDe(uno.paquete, '9:16');
const medida = await mide(video);
// La voz también tiene algo de 1 kHz: se compara la banda en el video con la misma banda en la voz sola. Si el tono del
// avatar (que es de 1 kHz y fuerte) se colara, el video tendría mucho más ahí que la voz.
const banda = (archivo: string, hz: number) => Number(/mean_volume: (-?[\d.]+) dB/.exec(execFileSync('sh', ['-c', `ffmpeg -hide_banner -i '${archivo}' -af 'bandpass=f=${hz}:width_type=q:w=20,volumedetect' -vn -f null - 2>&1 | grep mean_volume`], { encoding: 'utf8' }))?.[1] ?? 'NaN');
const enVideo = banda(video, 1000);
const enVoz = banda(join(uno.paquete, 'voz.wav'), 1000);
exige('una sola pista, y el tono del avatar no se oye', medida.pistasDeSonido === 1 && enVideo <= enVoz + 3, `${medida.pistasDeSonido} pista(s); 1 kHz en el video ${enVideo} dB, en la voz sola ${enVoz} dB`);

// 4. Otra vez, de la caché.
const antes = salio.length;
const dos = await encarga();
exige('el mismo encargo otra vez no llama a ningún servicio (RF-82)', dos.fila?.estado === 'aprobada' && salio.length === antes, `${salio.length - antes} llamada(s) nuevas; ${dos.fila?.estado} en ${dos.segundos} s`);
const bitacora = readFileSync(join(SALIDA, 'medios', 'bitacora.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { resultado: string });
exige('la bitácora del proceso de medios lo anota: lo que salió y lo que vino de la caché', bitacora.some((l) => l.resultado === 'ok') && bitacora.some((l) => l.resultado === 'cache'),
  `${bitacora.filter((l) => l.resultado === 'ok').length} pedidos, ${bitacora.filter((l) => l.resultado === 'cache').length} de la caché`);

console.log(`\n${fallas === 0 ? 'todo en verde' : `${fallas} falla(s)`} · evidencia en ${SALIDA}`);
process.exit(fallas === 0 ? 0 : 1);
