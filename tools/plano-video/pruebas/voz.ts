/**
 * La estación de la voz sin la voz de verdad (spec 016, RF-56, RF-72 y RF-78): un motor falso que «sintetiza» un tono
 * por frase y «transcribe» lo que se le diga. Prueba qué cuenta como «dice el guion», que se regraba hasta el tope, que
 * la pista pone cada frase en el primer cuadro de su escena y que la huella es la de los bytes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { armaPista, comparaConGuion, grabaFrases, palabrasDe, recortaSilencio, wavMono16, type Audio, type MotorDeVoz } from '../dist/index.js';

const HZ = 22_050;
/** `s` segundos de tono entre `antes` y `despues` segundos de silencio. */
function tono(s: number, antes = 0.2, despues = 0.3): Audio {
  const m = new Float32Array(Math.round((antes + s + despues) * HZ));
  for (let i = Math.round(antes * HZ); i < Math.round((antes + s) * HZ); i++) m[i] = 0.3 * Math.sin((2 * Math.PI * 220 * i) / HZ);
  return { muestras: m, hz: HZ };
}

function motorFalso(oidos: readonly string[][]): MotorDeVoz & { sintesis: number } {
  let frase = -1;
  let intento = 0;
  const textos: string[] = [];
  const m = {
    id: 'falso', sintesis: 0,
    async sintetiza(texto: string) {
      if (textos.at(-1) !== texto) { textos.push(texto); frase += 1; intento = 0; } else intento += 1;
      m.sintesis += 1;
      return tono(1 + frase * 0.5);
    },
    async transcribe() { return oidos[frase]![Math.min(intento, oidos[frase]!.length - 1)]!; },
  };
  return m;
}

test('«dice el guion»: sin acentos ni puntuación; ninguna cifra distinta y, del resto, una palabra de cada diez', () => {
  assert.deepEqual(palabrasDe('Tu contabilidad al día, sin sorpresas: 1,500 clientes.'), ['tu', 'contabilidad', 'al', 'dia', 'sin', 'sorpresas', '1500', 'clientes']);
  assert.ok(comparaConGuion('Tu contabilidad al día, sin sorpresas en el SAT.', 'Tu contabilidad al dia sin sorpresas en el sat').dice);
  const cifra = comparaConGuion('Diagnóstico gratis de 30 minutos', 'Diagnóstico gratis de 13 minutos');
  assert.ok(!cifra.dice && cifra.cifrasDistintas.includes('30'), 'una cifra distinta no pasa nunca');
  const diez = 'Agenda en línea para tu equipo y tus pacientes desde cualquier lugar';
  assert.ok(comparaConGuion(diez, diez.replace('equipo', 'grupo')).dice, 'una palabra de once se tolera');
  assert.ok(!comparaConGuion('Tu recepción sin filas', 'Tu recepción con filas').dice, 'en una frase corta, ninguna');
  assert.ok(!comparaConGuion(diez, 'Otra frase que no tiene nada que ver').dice);
});

test('«dice el guion»: un número dicho con palabra cuenta como su cifra, de los dos lados', () => {
  // Visto el 2026-11-13: el transcriptor oyó «Agenda 1 diagnóstico.» en el video y «Agenda un diagnóstico.» en la toma.
  assert.ok(comparaConGuion('Agenda un diagnóstico', 'Agenda 1 diagnóstico.').dice);
  assert.ok(comparaConGuion('Agenda 1 diagnóstico', 'Agenda un diagnóstico.').dice);
  assert.ok(comparaConGuion('Desde hace veinte años', 'Desde hace 20 años').dice);
  assert.ok(comparaConGuion('Una consulta y veintiún días', 'Una consulta y 21 días').dice);
  const otra = comparaConGuion('Trabajamos con despachos de todo el país desde hace dos años', 'Trabajamos con despachos de todo el país desde hace tres años');
  assert.ok(!otra.dice && otra.cifrasDistintas.includes('2'), 'otro número dicho con palabra ya no se tolera como una palabra de diez');
  assert.ok(!comparaConGuion('Desde hace treinta y cinco años', 'Desde hace 35 años').dice, 'un número de varias palabras no se junta: falla cerrado');
});

test('el silencio de las orillas se quita, con 40 ms de margen', () => {
  const a = recortaSilencio(tono(1, 0.5, 0.7));
  assert.ok(Math.abs(a.muestras.length / HZ - 1.08) < 0.01, `${a.muestras.length / HZ}`);
});

test('cada frase se graba y se verifica; si no dice el guion, se regraba hasta tres veces y luego falla con lo que se oyó', async () => {
  const bien = motorFalso([['Tu recepción, sin filas'], ['algo raro', 'Agenda una llamada']]);
  const r = await grabaFrases(['Tu recepción, sin filas', 'Agenda una llamada'], bien);
  assert.ok(r.ok, r.ok ? '' : r.motivo);
  if (r.ok) {
    assert.deepEqual(r.frases.map((f) => f.intentos), [1, 2], 'la segunda se regrabó una vez');
    assert.ok(Math.abs(r.frases[0]!.segundos - 1.08) < 0.01);
  }
  const mal = motorFalso([['Tu recepción, con filas']]);
  const f = await grabaFrases(['Tu recepción, sin filas'], mal);
  assert.equal(mal.sintesis, 3);
  assert.ok(!f.ok && /frase 1 no se oye como el guion tras 3 intentos: se oyó «Tu recepción, con filas»/.test(f.motivo), f.ok ? '' : f.motivo);
});

test('la pista pone cada frase en el primer cuadro de su escena, dura lo que el video y su huella es la de sus bytes', async () => {
  const r = await grabaFrases(['Uno', 'Dos'], motorFalso([['Uno'], ['Dos']]));
  if (!r.ok) throw new Error(r.motivo);
  const inicios = [0, 2.5];
  const p = armaPista(r.frases, inicios, 5);
  assert.equal(p.segundos, 5);
  assert.deepEqual(p.momentos.map((x) => [x.frase, x.escena, x.inicio]), [[1, 1, 0], [2, 2, 2.5]]);
  assert.equal(p.huella, `sha256:${createHash('sha256').update(p.wav).digest('hex')}`);
  // La voz de la segunda frase empieza a los 2,5 s (más los 40 ms de margen que se dejan antes del sonido).
  const muestras = new Int16Array(p.wav.buffer.slice(p.wav.byteOffset + 44, p.wav.byteOffset + p.wav.byteLength));
  const primera = (desde: number) => { for (let i = Math.round(desde * HZ); i < muestras.length; i++) if (Math.abs(muestras[i]!) > 200) return i / HZ; return -1; };
  assert.ok(Math.abs(primera(2.2) - 2.54) < 0.01, `${primera(2.2)}`);
  assert.throws(() => armaPista(r.frases, [0, 4.5], 5), /frase 2 no cabe/);
  assert.throws(() => armaPista(r.frases, [0], 5), /no coinciden en número/);
});

test('el WAV es PCM de 16 bits, mono, con su cabecera', () => {
  const w = wavMono16(new Float32Array([0, 0.5, -0.5, 1, -1]), HZ);
  const b = Buffer.from(w);
  assert.equal(b.toString('ascii', 0, 4), 'RIFF');
  assert.equal(b.toString('ascii', 8, 12), 'WAVE');
  assert.equal(b.readUInt16LE(22), 1);
  assert.equal(b.readUInt32LE(24), HZ);
  assert.equal(b.readUInt16LE(34), 16);
  assert.equal(b.readUInt32LE(40), 10);
  assert.deepEqual([...new Int16Array(w.buffer.slice(44))], [0, 16384, -16383, 32767, -32767]);
});
