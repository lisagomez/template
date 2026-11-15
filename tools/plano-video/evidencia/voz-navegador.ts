/**
 * La voz de verdad (spec 016, fase 7), con la voz Piper y el transcriptor Parakeet fijados en `voz.json`, HyperFrames y
 * el navegador fijado, sobre la página de Turno 25. Pide `npm run voz`, `npm run navegador` y FFmpeg: no va en
 * `prueba:tools`.
 *
 *   1. RF-78: cada frase del guion se graba y el transcriptor la verifica; una cifra cambiada no pasa.
 *   2. RF-72: el video sale con una sola pista de sonido, y es la voz: transcrita desde el MP4, cada escena dice su frase.
 *   3. RF-56: cada frase empieza en el cuadro de su escena (su primer sonido, a menos de 0,35 s del corte).
 *   4. RF-53: con la voz guardada, el mismo video otra vez da la misma huella en cada cuadro y el mismo sonido. La voz
 *      sintetizada dos veces no sale idéntica: por eso se guarda.
 *   5. Una pista que no es la grabada no se rinde.
 *
 * Uso: node evidencia/voz-navegador.ts [carpeta de salida]
 */
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  armaPista, cargaMotorDeVoz, comparaConGuion, compruebaNavegador, grabaFrases, guionDePlantilla, hechosDe, hojaDeCuadros, laminasDe, primerSonido,
  rindeVideo, sonidoDe, tramo, wavMono16,
} from '../dist/index.js';
import { turno25 } from './_turno25.ts';

const SALIDA = process.argv[2] ?? mkdtempSync(join(tmpdir(), 'plano-video-voz-'));
mkdirSync(SALIDA, { recursive: true });
const nueva = (nombre: string) => mkdtempSync(join(SALIDA, `${nombre}-`));
const sha = (b: Uint8Array | Float32Array) => createHash('sha256').update(new Uint8Array(b.buffer, b.byteOffset, b.byteLength)).digest('hex');
let fallas = 0;
const exige = (nombre: string, ok: boolean, detalle = '') => { if (!ok) fallas += 1; console.log(`${ok ? '✓' : '✗'} ${nombre}${detalle ? ` — ${detalle}` : ''}`); };

const n = await compruebaNavegador();
if (!n.ok) { console.log(`✗ ${n.motivo}`); process.exit(1); }
const { m } = await turno25();
const hechos = hechosDe({ marca: m.marca, textos: m.textos, accion: m.accion });
const g = guionDePlantilla(hechos);
const motor = cargaMotorDeVoz();
console.log(`Evidencia en ${SALIDA} · Turno 25 · ${g.frases.length} frases · ${motor.id}\n`);

// 1. La voz, frase a frase, verificada.
let t = Date.now();
const grabadas = await grabaFrases(g.frases.map((f) => f.texto), motor);
if (!grabadas.ok) { exige('la voz graba y verifica cada frase (RF-78)', false, grabadas.motivo); process.exit(1); }
exige(`la voz graba y verifica las ${grabadas.frases.length} frases (RF-78)`, true, `${Date.now() - t} ms; ${grabadas.frases.map((f) => `${f.segundos.toFixed(2)} s en ${f.intentos} intento(s), ${f.comparacion.errores} palabra(s) distinta(s)`).join(' · ')}`);
for (const f of grabadas.frases) console.log(`    guion «${f.texto}» · se oyó «${f.oido}»`);
const cifra = await motor.transcribe(await motor.sintetiza('Agenda tu diagnóstico de 30 minutos'));
const cambiada = comparaConGuion('Agenda tu diagnóstico de 13 minutos', cifra);
exige('una cifra cambiada no pasa: se grabó «30» y el guion dice «13»', !cambiada.dice && cambiada.cifrasDistintas.length > 0, `se oyó «${cifra}»`);
const [x, y] = [await motor.sintetiza(g.frases[0]!.texto), await motor.sintetiza(g.frases[0]!.texto)];
console.log(`ℹ la misma frase sintetizada dos veces ${sha(x.muestras) === sha(y.muestras) ? 'sale idéntica' : 'no sale idéntica'}: la voz se guarda por su huella y se reusa`);

// 2. Láminas y pista.
const l = laminasDe(g, grabadas.frases.map((f) => f.segundos), m);
if (!l.ok) { exige('las láminas salen del guion', false, l.motivo); process.exit(1); }
const duracion = l.composicion.escenas.reduce((s, e) => s + e.duracion, 0);
const pista = armaPista(grabadas.frases, l.inicios, duracion);
writeFileSync(join(SALIDA, 'guion.json'), `${JSON.stringify(g, null, 2)}\n`);
writeFileSync(join(SALIDA, 'momentos.json'), `${JSON.stringify(pista.momentos, null, 2)}\n`);
writeFileSync(join(SALIDA, 'voz.wav'), pista.wav);
exige(`las láminas salen del guion: ${l.composicion.escenas.length} escenas, ${duracion.toFixed(2)} s`, duracion <= 30, l.composicion.escenas.map((e) => e.duracion.toFixed(2)).join(' + '));

// 3. El video con la voz.
const voz = { wav: pista.wav, huella: pista.huella, segundos: pista.segundos };
t = Date.now();
const a = await rindeVideo(l.composicion, m, { proporcion: '9:16', borrador: true, carpeta: nueva('voz-a'), voz });
if (!a.ok) { exige('el video con la voz se rinde', false, a.motivo); process.exit(1); }
exige('el video sale con una sola pista de sonido (RF-72)', a.medida.pistasDeSonido === 1, `${a.medida.cuadros} cuadros, ${a.medida.segundos.toFixed(2)} s, ${Date.now() - t} ms`);
const sonido = await sonidoDe(a.archivo);
for (const [i, mo] of pista.momentos.entries()) {
  const finEscena = l.inicios[i + 1] ?? duracion;
  const oido = await motor.transcribe(tramo(sonido, mo.inicio, finEscena));
  const c = comparaConGuion(g.frases[i]!.texto, oido);
  exige(`escena ${i + 1}: desde el MP4 se oye su frase (RF-72, RF-78)`, c.dice, `«${oido}»`);
  const empieza = primerSonido(sonido, mo.inicio, finEscena);
  const tarde = empieza === null ? null : empieza - mo.inicio;
  exige(`escena ${i + 1}: la frase empieza en el cuadro de su escena (RF-56)`, tarde !== null && tarde >= -0.02 && tarde <= 0.35, tarde === null ? 'sin sonido' : `${Math.round(tarde * 1000)} ms después del corte`);
}
const hoja = join(SALIDA, 'hoja-voz-9x16.png');
await hojaDeCuadros(a.archivo, hoja);

// 4. Con la voz guardada, el mismo video.
const b = await rindeVideo(l.composicion, m, { proporcion: '9:16', borrador: true, carpeta: nueva('voz-b'), voz });
if (!b.ok) exige('el mismo video otra vez', false, b.motivo);
else {
  const distintos = a.huellas.filter((h, i) => b.huellas[i] !== h).length;
  exige(`con la voz guardada, el mismo video: la misma huella en los ${a.huellas.length} cuadros (RF-53)`, distintos === 0 && a.huellas.length === b.huellas.length);
  exige('y el mismo sonido, muestra por muestra', sha((await sonidoDe(b.archivo)).muestras) === sha(sonido.muestras));
}

// 5. Una pista que no es la grabada.
const otra = wavMono16(new Float32Array(Math.round(pista.segundos * 22_050)), 22_050);
const ajena = await rindeVideo(l.composicion, m, { proporcion: '9:16', borrador: true, carpeta: nueva('voz-ajena'), voz: { wav: otra, huella: pista.huella, segundos: pista.segundos } });
exige('una pista que no es la grabada no se rinde', !ajena.ok && /no es la voz del guion/.test(ajena.motivo), ajena.ok ? 'se rindió' : ajena.motivo);

console.log(`\n${fallas ? `${fallas} comprobación(es) en rojo` : 'Todo en verde'}. Guion, momentos, voz y hoja de cuadros en ${SALIDA}.`);
process.exit(fallas ? 1 : 0);
