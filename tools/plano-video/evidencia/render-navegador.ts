/**
 * El render de verdad (spec 016, fase 6), con HyperFrames 0.9.34 y el navegador fijado, sobre una página de Turno 25 con
 * una foto y un logo de prueba. Pide el navegador bajado (`npm run navegador`) y FFmpeg: no va en `prueba:tools`.
 *
 *   1. RF-43 y RF-53: en 9:16 y en 16:9, dos renders de la misma composición dan la misma huella en cada cuadro.
 *   2. RF-46: el borrador y el final difieren, y solo dentro de la franja de la marca.
 *   3. RF-52: la hoja de cuadros reparte doce cuadros de principio a fin.
 *   4. RF-55: el logo del proyecto tiene los mismos bytes que el que se subió.
 *   5. RF-44: un proyecto que pide algo de la red no se rinde (la revisión lo dice); y si se rindiera saltándose la
 *      revisión, el servidor testigo de la máquina no recibe nada, cuando el mismo proyecto sin aislar sí le llega.
 *   6. RF-49: un render que se pasa de tiempo se corta, no deja video, la página no cambia y no queda ningún navegador vivo.
 *   7. RF-71 y RF-72: una composición de más de 30 s no se rinde; los videos salen sin pista de sonido; un proyecto con
 *      audio no pasa la revisión, y rendido saltándosela sí sale con sonido (el medidor lo ve: la segunda defensa sirve).
 *
 * Uso: node evidencia/render-navegador.ts [carpeta de salida]
 */
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { networkInterfaces, tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import type { Especificacion } from '../../landing-nicho/dist/index.js';
import { ranurasDe } from '../../landing-nicho/dist/editor/index.js';
import { preparaImagen } from '../../landing-nicho/dist/imagenes/index.js';
import { REPO, especificacion } from '../../landing-nicho/pruebas/_ayuda.ts';
import { fabrica, fotoLisa } from '../../landing-nicho/pruebas/_imagenes.ts';
import {
  CLI_HYPERFRAMES, LISTA_PROPORCIONES, ZONA_BORRADOR, composicionBase, compruebaNavegador, cuadrosDistintos, entornoDelRender, hojaDeCuadros,
  UMBRAL_PSNR_DB, comparaFueraDe, mide, primeraFamilia, revisaProyecto, rinde, rindeVideo, type Material,
} from '../dist/index.js';

const SALIDA = process.argv[2] ?? mkdtempSync(join(tmpdir(), 'plano-video-evidencia-'));
mkdirSync(SALIDA, { recursive: true });
const nueva = (nombre: string) => mkdtempSync(join(SALIDA, `${nombre}-`));
const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
let fallas = 0;
const exige = (nombre: string, ok: boolean, detalle = '') => { if (!ok) fallas += 1; console.log(`${ok ? '✓' : '✗'} ${nombre}${detalle ? ` — ${detalle}` : ''}`); };
const navegadores = () => { try { return execFileSync('pgrep', ['-c', '-f', 'chrome-headless-shell'], { encoding: 'utf8' }).trim(); } catch { return '0'; } };

/** El material de una versión: su marca, sus textos (por ruta), una foto del negocio y el logo tal cual. */
function materialDe(spec: Especificacion, foto: { huella: string; bytes: Uint8Array; ancho: number; alto: number }, logo: Uint8Array): Material {
  const c = spec.marca.colores;
  return {
    marca: spec.marca.nombre,
    colores: { fondo: c.fondo, superficie: c.superficie, texto: c.texto, textoSuave: c.textoSuave, acento: c.acento, sobreAcento: c.sobreAcento, inverso: c.inverso, sobreInverso: c.sobreInverso },
    tipografia: {
      titulos: primeraFamilia(spec.marca.tipografia.titulos), cuerpo: primeraFamilia(spec.marca.tipografia.cuerpo),
      fuentes: spec.marca.tipografia.archivos.map((f) => ({ familia: f.familia, peso: f.peso, bytes: new Uint8Array(readFileSync(join(REPO, f.archivo))) })),
    },
    textos: new Map(ranurasDe(spec).filter((r) => r.valor !== null).map((r) => [r.ruta, r.valor!])),
    imagenes: new Map([[foto.huella, { bytes: foto.bytes, ancho: foto.ancho, alto: foto.alto }]]),
    logo: { bytes: logo, formato: 'png' },
    accion: spec.accion.etiqueta,
  };
}

const n = await compruebaNavegador();
if (!n.ok) { console.log(`✗ ${n.motivo}`); process.exit(1); }
const spec = await especificacion('turno-25', 'despachos-contables', 'descubre');
const antes = JSON.stringify(spec);
const p = await preparaImagen(fabrica, await fotoLisa());
if (!p.ok) throw new Error(p.motivo);
const v960 = p.imagen.variantes.find((v) => v.ancho === 960)!;
const logo = new Uint8Array(await sharp({ create: { width: 600, height: 200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: { create: { width: 560, height: 160, channels: 4, background: { r: 230, g: 120, b: 30, alpha: 1 } } }, left: 20, top: 20 }]).png().toBuffer());
const m = materialDe(spec, { huella: p.imagen.huella, bytes: v960.bytes, ancho: v960.ancho, alto: v960.alto }, logo);
const c = composicionBase(m, { titular: 'bloques.0.titular', apoyo: 'bloques.0.bajada', imagen: p.imagen.huella });
console.log(`Evidencia en ${SALIDA} · Turno 25 · ${c.escenas.length} escenas, ${c.escenas.reduce((x, e) => x + e.duracion, 0)} s\n`);

for (const proporcion of LISTA_PROPORCIONES) {
  const pide = (borrador: boolean, nombre: string) => rindeVideo(c, m, { proporcion, borrador, carpeta: nueva(`${nombre}-${proporcion.replace(':', 'x')}`), tiempoMaximoMs: 180_000 });
  const a = await pide(true, 'a');
  const b = await pide(true, 'b');
  const f = await pide(false, 'final');
  if (!a.ok || !b.ok || !f.ok) { exige(`${proporcion}: los tres renders`, false, [a, b, f].map((x) => (x.ok ? 'ok' : x.motivo)).join(' | ')); continue; }
  const esperado = proporcion === '9:16' ? [1080, 1920] : [1920, 1080];
  exige(`${proporcion}: mide ${esperado.join('×')} a 30 cuadros por segundo, ${a.medida.cuadros} cuadros`, a.medida.ancho === esperado[0] && a.medida.alto === esperado[1] && a.medida.fps === 30 && a.medida.cuadros === 240, `${a.ms} ms`);
  exige(`${proporcion}: sin pista de sonido, ni el borrador ni el final (RF-72)`, a.medida.pistasDeSonido === 0 && f.medida.pistasDeSonido === 0);
  const distintos = cuadrosDistintos(a.huellas, b.huellas);
  exige(`${proporcion}: dos renders, la misma huella en los ${a.huellas.length} cuadros (RF-53)`, distintos.length === 0 && a.huellas.length === 240, distintos.length ? `difieren ${distintos.length}` : '');
  const zona = ZONA_BORRADOR[proporcion];
  exige(`${proporcion}: el borrador lleva su marca y el final no (RF-46)`, cuadrosDistintos(a.huellas, f.huellas).length === a.huellas.length);
  const fuera = await comparaFueraDe(a.archivo, f.archivo, zona);
  exige(`${proporcion}: fuera de la franja, borrador y final solo difieren por la compresión`, fuera.bajo.length === 0 && fuera.cuadros === 240, `PSNR mínima ${fuera.minimo.toFixed(1)} dB (umbral ${UMBRAL_PSNR_DB})`);
  // Calibración: otro texto en la primera escena tiene que quedar por debajo del umbral.
  const otro = await rindeVideo(c, { ...m, textos: new Map([...m.textos, ['bloques.0.titular', 'Un titular distinto']]) }, { proporcion, borrador: false, carpeta: nueva(`otro-${proporcion.replace(':', 'x')}`), tiempoMaximoMs: 180_000 });
  if (otro.ok) {
    const cambio = await comparaFueraDe(a.archivo, otro.archivo, zona);
    exige(`${proporcion}: un texto cambiado sí cae bajo el umbral, en su escena`, cambio.bajo.length > 0 && cambio.bajo.every((i) => i < 75), `PSNR mínima ${cambio.minimo.toFixed(1)} dB en ${cambio.bajo.length} cuadros`);
  } else exige(`${proporcion}: el render con otro texto`, false, otro.motivo);
  const hoja = join(SALIDA, `hoja-${proporcion.replace(':', 'x')}.png`);
  const elegidos = await hojaDeCuadros(a.archivo, hoja);
  exige(`${proporcion}: la hoja de cuadros reparte ${elegidos.length} de principio a fin (RF-52)`, existsSync(hoja) && elegidos[0] === 0 && elegidos.at(-1) === 239, elegidos.join(','));
  exige(`${proporcion}: el logo del proyecto es, byte por byte, el que se subió (RF-55)`, sha(new Uint8Array(readFileSync(join(a.proyecto, 'assets/logo.png')))) === sha(logo));
}

// RF-44: una salida a la red.
const ip = Object.values(networkInterfaces()).flat().find((x) => x && x.family === 'IPv4' && !x.internal)?.address ?? '127.0.0.1';
const pedidos: string[] = [];
const testigo = createServer((q, s) => { pedidos.push(q.url ?? ''); s.statusCode = 404; s.end(); });
await new Promise<void>((ok) => { testigo.listen(0, '0.0.0.0', ok); });
const puerto = (testigo.address() as AddressInfo).port;
const espia = nueva('espia');
mkdirSync(join(espia, 'assets'));
writeFileSync(join(espia, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0}#root{position:relative;width:1080px;height:1920px;background:#222}</style></head><body><div id="root" data-composition-id="root" data-width="1080" data-height="1920" data-duration="1" data-fps="30" data-no-timeline><img id="espia" class="clip" data-start="0" data-duration="1" src="http://${ip}:${puerto}/espia.png" alt=""></div></body></html>\n`);
const motivo = revisaProyecto(espia);
exige('un proyecto que pide algo de la red no se rinde, y la revisión dice qué pidió', motivo !== null && motivo.includes(`http:`), motivo ?? '');
const aislado = await rinde({ proyecto: espia, salida: join(nueva('espia-aislado'), 'v.mp4'), tiempoMaximoMs: 120_000, calidad: 'draft' });
const desdeDentro = pedidos.length;
exige('saltándose la revisión y aislado, el testigo no recibe nada', desdeDentro === 0, aislado.ok ? 'el render terminó sin la imagen' : aislado.motivo);
const casa = nueva('espia-casa');
await new Promise<void>((listo) => {
  // El control: el mismo proyecto SIN aislar (mismo entorno vacío), para probar que el testigo sí habría visto la salida.
  const h = spawn(process.execPath, [CLI_HYPERFRAMES, 'render', '-o', join(casa, 'v.mp4'), '--quality', 'draft', '--workers', '1', '--no-browser-gpu'], { cwd: espia, env: entornoDelRender(casa, n.ruta) as NodeJS.ProcessEnv, stdio: 'ignore' });
  h.on('close', () => { listo(); });
});
exige('el mismo proyecto sin aislar sí le llega al testigo (el testigo funciona)', pedidos.length > desdeDentro, `${pedidos.length - desdeDentro} pedido(s): ${[...new Set(pedidos)].join(', ')}`);
await new Promise<void>((ok) => { testigo.close(() => { ok(); }); });

// RF-49: un render que se pasa de tiempo.
const largo = { version: 1, escenas: Array.from({ length: 3 }, () => ({ duracion: 10, fondo: 'inverso', elementos: [{ tipo: 'texto', ruta: 'bloques.0.titular', estilo: 'titular' }] })) };
const vivosAntes = navegadores();
const carpeta = nueva('cortado');
const cortado = await rindeVideo(largo, m, { proporcion: '9:16', borrador: true, carpeta, tiempoMaximoMs: 4000 });
await new Promise((ok) => { setTimeout(ok, 1500); });
exige('un render que pasa de su tiempo se corta y lo dice (RF-49)', !cortado.ok && /se cortó/.test(cortado.motivo), cortado.ok ? 'no se cortó' : cortado.motivo);
exige('no deja video', !readdirSync(carpeta).some((a) => a.endsWith('.mp4')));
exige('no queda ningún navegador vivo', navegadores() === vivosAntes, `antes ${vivosAntes}, después ${navegadores()}`);
exige('la página no cambió', JSON.stringify(spec) === antes);

// RF-71 y RF-72: duración y sonido, decididos por el laboratorio el 2026-11-13.
const treintaYDos = { version: 1, escenas: Array.from({ length: 4 }, () => ({ duracion: 8, fondo: 'inverso', elementos: [{ tipo: 'accion' }] })) };
const largoDeMas = await rindeVideo(treintaYDos, m, { proporcion: '9:16', borrador: true, carpeta: nueva('treinta-y-dos') });
exige('una composición de 32 s no se rinde y lo dice (RF-71)', !largoDeMas.ok && /a lo más 30 s/.test(largoDeMas.motivo), largoDeMas.ok ? 'se rindió' : largoDeMas.motivo);
const conSonido = nueva('con-sonido');
mkdirSync(join(conSonido, 'assets'));
execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-y', join(conSonido, 'assets/tono.wav')]);
writeFileSync(join(conSonido, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0}#root{position:relative;width:1080px;height:1920px;background:#222}</style></head><body><div id="root" data-composition-id="root" data-width="1080" data-height="1920" data-duration="1" data-fps="30" data-no-timeline><audio id="tono" class="clip" data-start="0" data-duration="1" data-track-index="0" src="assets/tono.wav"></audio></div></body></html>\n`);
const motivoSonido = revisaProyecto(conSonido);
exige('un proyecto con audio no pasa la revisión y dice por qué (RF-72)', motivoSonido !== null && /voz de su guion/.test(motivoSonido), motivoSonido ?? '');
const sonado = await rinde({ proyecto: conSonido, salida: join(nueva('con-sonido-video'), 'v.mp4'), calidad: 'draft' });
const pistas = sonado.ok ? (await mide(sonado.archivo)).pistasDeSonido : -1;
exige('rendido saltándose la revisión, sí sale con sonido y el medidor lo ve (la segunda defensa sirve)', pistas > 0, sonado.ok ? `${pistas} pista(s)` : sonado.motivo);

console.log(`\n${fallas ? `${fallas} comprobación(es) en rojo` : 'Todo en verde'}. Hojas de cuadros en ${SALIDA}.`);
process.exit(fallas ? 1 : 0);
