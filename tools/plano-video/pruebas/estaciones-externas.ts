/**
 * El agente del video con servicios externos (spec 016, fase 7b), sin red: la puerta de verdad con adaptadores falsos
 * en lugar de ElevenLabs y OpenAI, una voz local falsa que «oye» por el largo del audio y un render falso que deja un MP4
 * de un segundo. Lo que se prueba: la voz externa se verifica igual que la local y, si no se puede usar, TODO el video
 * va con la local y queda dicho; la imagen generada entra solo sin fotos del negocio, y el Supervisor la confirma con el
 * proceso de medios por su lado.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Tarea } from '../../trio/dist/index.js';
import {
  cacheArchivo, CHEQUEOS_VIDEO, creaPuerta, criticoReglas, ExpedienteVideo, guionistaPlantillas, hechosDe, leeExternos, libroArchivo,
  motorVideo, wavDePcm16, type AdaptadorExterno, type Audio, type Material, type MediosExternos, type MotorDeVoz, type RegistroServicio,
} from '../dist/index.js';
import { material, temporal } from './_ayuda.ts';

/** Una voz falsa: cada audio tiene un largo único y el «transcriptor» sabe qué texto dice cada largo. */
function vozFalsa() {
  const dice = new Map<number, string>();
  let largo = 6000;
  const audioDe = (texto: string): Audio => { largo += 11; dice.set(largo, texto); return { muestras: new Float32Array(largo).fill(0.5), hz: 24_000 }; };
  const local: MotorDeVoz = { id: 'local-falsa', sintetiza: (t) => Promise.resolve(audioDe(t)), transcribe: (a) => Promise.resolve(dice.get(a.muestras.length) ?? '') };
  const pcm = (a: Audio) => { const b = Buffer.alloc(a.muestras.length * 2); a.muestras.forEach((x, i) => b.writeInt16LE(Math.round(x * 32767), i * 2)); return new Uint8Array(b); };
  return { local, audioDe, pcm };
}

const PNG = (() => {
  const dir = temporal('plano-png-');
  const r = join(dir, 'p.png');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=320x480', '-frames:v', '1', r]);
  return new Uint8Array(readFileSync(r));
})();

function arma(o: { registros: RegistroServicio[]; voz: 'bien' | 'otra-cosa'; dir?: string }) {
  const v = vozFalsa();
  const llamadas = { elevenlabs: 0, imagenes: 0 };
  const config = leeExternos();
  const eleven: AdaptadorExterno = {
    id: 'elevenlabs', tipo: 'audio/wav', disponible: true, fijado: 'falso', estima: () => 0.001,
    llama(p) {
      if (p.servicio !== 'elevenlabs') throw new Error('otro');
      llamadas.elevenlabs += 1;
      return Promise.resolve({ bytes: wavDePcm16(v.pcm(v.audioDe(o.voz === 'bien' ? p.texto : 'una frase que no es del guion')), 24_000), costeUsd: null });
    },
  };
  const imagenes: AdaptadorExterno = {
    id: 'openai-imagenes', tipo: 'image/png', disponible: true, fijado: 'falso', estima: () => 0.07,
    llama() { llamadas.imagenes += 1; return Promise.resolve({ bytes: PNG, costeUsd: null }); },
  };
  const dir = o.dir ?? temporal('plano-medios-');
  const puerta = creaPuerta({ config, permisos: { registros: () => Promise.resolve(o.registros) }, libro: libroArchivo(dir), cache: cacheArchivo(dir), adaptadores: [eleven, imagenes] });
  return { puerta, llamadas, local: v.local, dir };
}

/** Un MP4 de un segundo, como si fuera el render. */
async function rindeFalso(_c: unknown, _m: Material, p: { carpeta: string; proporcion: string }) {
  const archivo = join(p.carpeta, `video-${p.proporcion.replace(':', 'x')}-borrador.mp4`);
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=navy:s=108x192:d=1:r=30', '-pix_fmt', 'yuv420p', archivo]);
  return { ok: true as const, archivo, proyecto: p.carpeta, medida: { ancho: 108, alto: 192, fps: 30, segundos: 1, cuadros: 30, pistasDeSonido: 1 }, huellas: [], ms: 1 };
}

async function corre(medios: MediosExternos, m: Material, local: MotorDeVoz) {
  const dir = temporal('plano-tarea-');
  const motor = motorVideo({ materialDe: () => Promise.resolve({ material: m, voz: { trato: 'tu', nuncaUsa: [] }, brief: [] }), guionista: guionistaPlantillas, critico: criticoReglas(), voz: () => local, rinde: rindeFalso as never, externos: medios });
  const tarea = { task_id: 'video-prueba-v1-00000000', contexto: { inquilino: 'turno-25', landing: 'l1', version: 1, huellaVersion: `sha256:${'c'.repeat(64)}`, proporciones: ['9:16'] }, observaciones: [] } as unknown as Tarea;
  const salida = await motor.corre({ tarea, dir, medidor: { antes() {}, anota() {} } });
  const externos = JSON.parse(readFileSync(join(dir, 'externos.json'), 'utf8')) as { usos: { servicio: string; usado: boolean; motivo: string | null }[]; avisos: string[] };
  return { dir, salida, externos };
}

const encendido = (servicio: RegistroServicio['servicio'], extra: Partial<RegistroServicio> = {}): RegistroServicio => ({ servicio, encendido: true, opciones: { voz: 'VozDePrueba12345' }, topeUsdMes: null, ...extra });
const sinFotos = () => material({ imagenes: new Map() });

test('estaciones externas: con ElevenLabs encendido, cada frase sale, se verifica y la voz es la externa', async () => {
  const a = arma({ registros: [encendido('elevenlabs')], voz: 'bien' });
  const { salida, externos } = await corre(a.puerta, material(), a.local);
  assert.equal((salida.artefactos as { voz: string }).voz, 'elevenlabs');
  assert.ok(a.llamadas.elevenlabs >= 2, 'una llamada por frase');
  assert.deepEqual(externos.usos, [{ servicio: 'elevenlabs', usado: true, motivo: null }]);
  const antes = a.llamadas.elevenlabs;
  const otra = await corre(a.puerta, material(), a.local);
  assert.equal((otra.salida.artefactos as { voz: string }).voz, 'elevenlabs');
  assert.equal(a.llamadas.elevenlabs, antes, 'el mismo guion otra vez sale de la caché, sin llamar');
});

test('estaciones externas: si la voz de ElevenLabs no dice el guion, todo el video va con la local y queda dicho', async () => {
  const a = arma({ registros: [encendido('elevenlabs')], voz: 'otra-cosa' });
  const { salida, externos } = await corre(a.puerta, material(), a.local);
  assert.equal((salida.artefactos as { voz: string }).voz, 'local-falsa');
  assert.equal(a.llamadas.elevenlabs, 3, 'las tres tomas de la primera frase, y no se pide ninguna más');
  assert.equal(externos.usos[0]!.usado, false);
  assert.match(externos.usos[0]!.motivo ?? '', /no dijo el guion/);
  assert.match(salida.notas ?? '', /elevenlabs: no se usó/);
});

test('estaciones externas: apagado o pasado el tope, la voz es la local, sin llamar, y se dice', async () => {
  const apagado = arma({ registros: [], voz: 'bien' });
  const r1 = await corre(apagado.puerta, material(), apagado.local);
  assert.equal((r1.salida.artefactos as { voz: string }).voz, 'local-falsa');
  assert.equal(apagado.llamadas.elevenlabs, 0);
  assert.deepEqual(r1.externos.usos, [], 'apagado no es un intento');
  const tope = arma({ registros: [encendido('elevenlabs', { topeUsdMes: 0.0015 })], voz: 'bien' });
  const r2 = await corre(tope.puerta, material(), tope.local);
  assert.equal((r2.salida.artefactos as { voz: string }).voz, 'local-falsa');
  assert.equal(tope.llamadas.elevenlabs, 1, 'la primera frase cupo; la segunda ya no, y el video se rehízo con la local');
  assert.match(r2.externos.usos[0]!.motivo ?? '', /llegó a su tope del mes/);
});

test('estaciones externas: sin fotos del negocio, la imagen generada entra y el Supervisor la confirma con el proceso de medios', async () => {
  const a = arma({ registros: [encendido('openai-imagenes')], voz: 'bien' });
  const { dir, externos } = await corre(a.puerta, sinFotos(), a.local);
  assert.equal(a.llamadas.imagenes, 1);
  assert.ok(existsSync(join(dir, 'imagen-generada.png')) && existsSync(join(dir, 'indicacion-imagen.txt')));
  const indicacion = readFileSync(join(dir, 'indicacion-imagen.txt'), 'utf8');
  assert.match(indicacion, /Sin texto, sin letras, sin números, sin logotipos y sin personas reconocibles/);
  const uso = externos.usos.find((u) => u.servicio === 'openai-imagenes');
  assert.equal(uso?.usado, true);
  const composicion = readFileSync(join(dir, 'composicion.json'), 'utf8');
  assert.match(composicion, /"tipo":\s*"imagen"/);

  // El Supervisor, por su lado: el expediente dice que el negocio no tiene fotos.
  const m = sinFotos();
  const expediente = new ExpedienteVideo(temporal('plano-expediente-'));
  expediente.guarda('turno-25', 'video-prueba-v1-00000000', { hechos: hechosDe({ marca: m.marca, textos: m.textos, accion: m.accion }), textos: [...m.textos.keys()], logo: null, imagenes: [], prohibidas: [], huellaVersion: `sha256:${'c'.repeat(64)}`, proporciones: ['9:16'] });
  const ctx = (medios?: MediosExternos) => ({ raiz: dir, inquilino: 'turno-25', taskId: 'video-prueba-v1-00000000', departamento: 'video', archivos: [], referencia: { expediente, voz: () => { throw new Error('sin voz'); }, ...(medios ? { medios } : {}) } });
  const bien = await CHEQUEOS_VIDEO['video_imagenes']!(ctx(a.puerta));
  assert.deepEqual(bien.hallazgos, [], bien.evidencia);
  const otroProceso = arma({ registros: [encendido('openai-imagenes')], voz: 'bien' });
  const ajeno = await CHEQUEOS_VIDEO['video_imagenes']!(ctx(otroProceso.puerta));
  assert.match(ajeno.hallazgos.map((x) => x.evidencia).join(' '), /no guardó esa imagen para este negocio/);
  const sinMedios = await CHEQUEOS_VIDEO['video_imagenes']!(ctx());
  assert.match(sinMedios.hallazgos.map((x) => x.evidencia).join(' '), /no tiene cómo confirmarla/);
});

test('estaciones externas: con fotos del negocio no se genera ninguna imagen', async () => {
  const a = arma({ registros: [encendido('openai-imagenes')], voz: 'bien' });
  const { externos } = await corre(a.puerta, material(), a.local);
  assert.equal(a.llamadas.imagenes, 0);
  assert.deepEqual(externos.usos, []);
});
