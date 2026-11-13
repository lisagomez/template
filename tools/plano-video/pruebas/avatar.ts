/**
 * El avatar en cámara (spec 016, fase 7b, HeyGen), sin red y sin navegador: la compilación lo pone una vez, mudo y en su
 * recuadro; la revisión del proyecto solo admite ese clip con su huella y su etiqueta muda; el Supervisor (`video_avatar`)
 * lo confirma con el proceso de medios; y el agente del video lo pide con la voz ya verificada y, si no sirve, sigue
 * solo con láminas y lo dice. Lo que hace el navegador con él está en `evidencia/avatar-navegador.ts`.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Tarea } from '../../trio/dist/index.js';
import {
  CHEQUEOS_VIDEO, compila, creaPuerta, cacheArchivo, criticoReglas, ETIQUETA_AVATAR, ExpedienteVideo, escribeProyecto, guionistaPlantillas, hechosDe,
  leeExternos, libroArchivo, motorVideo, revisaProyecto, wavMono16, type AdaptadorExterno, type Audio, type AvatarCompila, type Material, type MediosExternos, type MotorDeVoz,
} from '../dist/index.js';
import { material, temporal } from './_ayuda.ts';

const huella = (b: Uint8Array) => `sha256:${createHash('sha256').update(b).digest('hex')}`;
const mp4De = (segundos: number) => {
  const r = join(temporal('plano-avatar-'), 'a.mp4');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `testsrc2=s=180x320:r=30:d=${segundos}`, '-pix_fmt', 'yuv420p', r]);
  return new Uint8Array(readFileSync(r));
};
const AVATAR = mp4De(4);
const comp = { version: 1, escenas: [{ duracion: 3, fondo: 'inverso', disposicion: 'centro', elementos: [{ tipo: 'texto', ruta: 'bloques.0.titular', estilo: 'titular', entrada: 'aparece', retraso: 0 }] }] };
const voz = () => { const wav = wavMono16(new Float32Array(24_000 * 3).fill(0.1), 24_000); return { wav, huella: huella(wav), segundos: 3 }; };
const avatar = (segundos = 4): AvatarCompila => ({ mp4: AVATAR, huella: huella(AVATAR), segundos });

test('avatar: la compilación lo pone una vez, mudo y en su recuadro; sin voz o corto, no compila', () => {
  const c = compila(comp, material(), { proporcion: '9:16', borrador: true, voz: voz(), avatar: avatar() });
  assert.ok(c.ok);
  if (!c.ok) return;
  assert.equal((c.compilado.html.match(ETIQUETA_AVATAR) ?? []).length, 1);
  assert.match(c.compilado.html, /<div id="root" class="con-avatar"/);
  assert.equal(c.compilado.avatar, avatar().huella);
  assert.ok(c.compilado.archivos.has('assets/avatar.mp4'));
  const sinVoz = compila(comp, material(), { proporcion: '9:16', borrador: true, avatar: avatar() });
  assert.ok(!sinVoz.ok && /sin voz no hay avatar/.test(sinVoz.motivo));
  const corto = compila(comp, material(), { proporcion: '16:9', borrador: true, voz: voz(), avatar: avatar(2) });
  assert.ok(!corto.ok && /dice toda la voz/.test(corto.motivo));
});

test('avatar: la revisión admite solo ese clip, con su huella y su etiqueta muda', () => {
  const proyecto = () => {
    const c = compila(comp, material(), { proporcion: '9:16', borrador: true, voz: voz(), avatar: avatar() });
    if (!c.ok) throw new Error(c.motivo);
    const dir = join(temporal('plano-proyecto-'), 'p');
    escribeProyecto(dir, c.compilado);
    return { dir, c: c.compilado };
  };
  const bien = proyecto();
  assert.equal(revisaProyecto(bien.dir, { voz: bien.c.voz, avatar: bien.c.avatar }), null);
  assert.match(revisaProyecto(bien.dir, { voz: bien.c.voz }) ?? '', /avatar\.mp4 es audio o video/, 'sin pedirlo, el clip no entra');
  assert.match(revisaProyecto(bien.dir, { voz: bien.c.voz, avatar: `sha256:${'0'.repeat(64)}` }) ?? '', /no es el avatar que se pidió/);
  const conSonido = proyecto();
  writeFileSync(join(conSonido.dir, 'index.html'), readFileSync(join(conSonido.dir, 'index.html'), 'utf8').replace(' muted playsinline', ' playsinline'));
  assert.match(revisaProyecto(conSonido.dir, { voz: conSonido.c.voz, avatar: conSonido.c.avatar }) ?? '', /avatar mudo una vez, y lo lleva 0/, 'un avatar que suena no se rinde');
  const dos = proyecto();
  const html = readFileSync(join(dos.dir, 'index.html'), 'utf8');
  writeFileSync(join(dos.dir, 'index.html'), html.replace('</div></body>', '<video src="assets/avatar.mp4" muted></video></div></body>'));
  assert.match(revisaProyecto(dos.dir, { voz: dos.c.voz, avatar: dos.c.avatar }) ?? '', /trae «<video»/, 'otro video, aunque sea el mismo archivo, no');
});

/** Un paquete con avatar como lo deja el motor, y su verdad. */
function paquete(cambia: { avatar?: Uint8Array; mudo?: boolean; usos?: unknown[] } = {}) {
  const raiz = temporal('plano-paquete-');
  const c = compila(comp, material(), { proporcion: '9:16', borrador: true, voz: voz(), avatar: avatar() });
  if (!c.ok) throw new Error(c.motivo);
  const dir = join(raiz, '9x16', 'proyecto');
  mkdirSync(join(raiz, '9x16'), { recursive: true });
  escribeProyecto(dir, c.compilado);
  if (cambia.avatar) writeFileSync(join(dir, 'assets', 'avatar.mp4'), cambia.avatar);
  if (cambia.mudo === false) writeFileSync(join(dir, 'index.html'), readFileSync(join(dir, 'index.html'), 'utf8').replace(' muted playsinline', ' playsinline'));
  writeFileSync(join(raiz, 'externos.json'), JSON.stringify({ usos: cambia.usos ?? [{ servicio: 'heygen', usado: true, motivo: null, pedido: 'a'.repeat(64), devuelto: huella(AVATAR) }], avisos: [] }));
  const m = material();
  const expediente = new ExpedienteVideo(temporal('plano-expediente-'));
  expediente.guarda('turno-25', 'video-1', { hechos: hechosDe({ marca: m.marca, textos: m.textos, accion: m.accion }), textos: [...m.textos.keys()], logo: null, imagenes: [], prohibidas: [], huellaVersion: `sha256:${'c'.repeat(64)}`, proporciones: ['9:16'] });
  return (medios?: MediosExternos) => ({ raiz, inquilino: 'turno-25', taskId: 'video-1', departamento: 'video', archivos: [], referencia: { expediente, voz: () => { throw new Error('sin voz'); }, ...(medios ? { medios } : {}) } });
}
const medios = (guardado: string | null): MediosExternos => ({ pide: async () => ({ ok: false, codigo: 'apagado', motivo: '' }), estado: async () => [], guardado: async () => guardado });
const juzga = async (ctx: unknown) => CHEQUEOS_VIDEO['video_avatar']!(ctx as never);

test('avatar: el Supervisor lo confirma con el proceso de medios; cada siembra cae', async () => {
  const bien = await juzga(paquete()(medios(huella(AVATAR))));
  assert.deepEqual(bien.hallazgos, [], bien.evidencia);
  const casos: [string, unknown, RegExp][] = [
    ['otro clip', paquete({ avatar: mp4De(3) })(medios(huella(AVATAR))), /no es el que devolvió HeyGen/],
    ['con sonido', paquete({ mudo: false })(medios(huella(AVATAR))), /no va una vez y mudo/],
    ['sin pedirlo', paquete({ usos: [] })(medios(huella(AVATAR))), /no pidió a un servicio que el negocio encendió/],
    ['el proceso no lo guardó', paquete()(medios(null)), /no guardó ese avatar para este negocio/],
    ['sin proceso de medios', paquete()(), /no tiene cómo confirmar/],
  ];
  for (const [nombre, ctx, motivo] of casos) {
    const r = await juzga(ctx);
    assert.match(r.hallazgos.map((x) => x.evidencia).join(' '), motivo, nombre);
  }
  const sin = await CHEQUEOS_VIDEO['video_avatar']!({ ...paquete()(medios(null)), raiz: temporal() } as never);
  assert.deepEqual(sin.hallazgos, [], 'sin avatar no hay nada que juzgar');
});

function vozFalsa(): MotorDeVoz {
  const dice = new Map<number, string>();
  let largo = 6000;
  return {
    id: 'local-falsa',
    sintetiza: (t) => { largo += 11; dice.set(largo, t); return Promise.resolve({ muestras: new Float32Array(largo).fill(0.5), hz: 24_000 } as Audio); },
    transcribe: (a) => Promise.resolve(dice.get(a.muestras.length) ?? ''),
  };
}

async function corre(clip: Uint8Array) {
  const llamadas: { voz: number }[] = [];
  const heygen: AdaptadorExterno = {
    id: 'heygen', tipo: 'video/mp4', disponible: true, fijado: 'falso', estima: () => 0.1,
    llama(p) { if (p.servicio !== 'heygen') throw new Error('otro'); llamadas.push({ voz: p.voz.length }); return Promise.resolve({ bytes: clip, costeUsd: null }); },
  };
  const d = temporal('plano-medios-');
  const puerta = creaPuerta({ config: leeExternos(), permisos: { registros: async () => [{ servicio: 'heygen', encendido: true, opciones: { avatar: 'avatar_de_prueba' }, topeUsdMes: null }] }, libro: libroArchivo(d), cache: cacheArchivo(d), adaptadores: [heygen] });
  const rendidos: { avatar: AvatarCompila | undefined }[] = [];
  const rinde = async (_c: unknown, _m: Material, p: { carpeta: string; proporcion: string; avatar?: AvatarCompila }) => {
    rendidos.push({ avatar: p.avatar });
    const archivo = join(p.carpeta, `video-${p.proporcion.replace(':', 'x')}-borrador.mp4`);
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=navy:s=108x192:d=1:r=30', '-pix_fmt', 'yuv420p', archivo]);
    return { ok: true as const, archivo, proyecto: p.carpeta, medida: { ancho: 108, alto: 192, fps: 30, segundos: 1, cuadros: 30, pistasDeSonido: 1 }, huellas: [], ms: 1 };
  };
  const dir = temporal('plano-tarea-');
  const motor = motorVideo({ materialDe: async () => ({ material: material(), voz: { trato: 'tu', nuncaUsa: [] }, brief: [] }), guionista: guionistaPlantillas, critico: criticoReglas(), voz: vozFalsa, rinde: rinde as never, externos: puerta });
  const tarea = { task_id: 'video-prueba-v1-00000000', contexto: { inquilino: 'turno-25', landing: 'l1', version: 1, huellaVersion: `sha256:${'c'.repeat(64)}`, proporciones: ['9:16', '16:9'] }, observaciones: [] } as unknown as Tarea;
  await motor.corre({ tarea, dir, medidor: { antes() {}, anota() {} } });
  return { llamadas, rendidos, externos: JSON.parse(readFileSync(join(dir, 'externos.json'), 'utf8')) as { usos: { servicio: string; usado: boolean; motivo: string | null }[] } };
}

test('avatar: el agente lo pide una vez con la voz verificada y lo pone en las dos proporciones; uno corto no entra y se dice', async () => {
  const largo = await corre(mp4De(20));
  assert.equal(largo.llamadas.length, 1, 'un avatar para el video, no uno por proporción');
  assert.ok(largo.llamadas[0]!.voz > 44, 'a HeyGen sale la voz grabada');
  assert.equal(largo.rendidos.length, 2);
  assert.ok(largo.rendidos.every((r) => r.avatar?.huella === largo.rendidos[0]!.avatar?.huella && r.avatar));
  assert.deepEqual(largo.externos.usos.map((u) => [u.servicio, u.usado]), [['heygen', true]]);
  const corto = await corre(mp4De(1));
  assert.ok(corto.rendidos.every((r) => r.avatar === undefined), 'sin avatar, solo láminas');
  assert.match(corto.externos.usos[0]!.motivo ?? '', /el avatar dura 1\.00 s/);
});
