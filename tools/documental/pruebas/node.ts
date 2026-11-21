/** Capa Node sin red: fuentes (medios, HTML, un enlace por dominio), palabras con tiempo y sonido determinista. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esMedio, palabrasDeTokens, sintetizaEfectos, textoDeHtml, unoPorDominio, jsonDe } from '../dist/node/index.js';
import type { Composicion } from '../dist/index.js';

test('solo medios de la lista; un enlace por dominio raíz, intercalados', () => {
  assert.equal(esMedio('https://www.theguardian.com/x'), true);
  assert.equal(esMedio('https://blog-cualquiera.net/x'), false);
  const r = unoPorDominio(['https://www.lego.com/a', 'https://www.lego.com/b', 'https://www.lego.com/c', 'https://www.theguardian.com/x', 'https://edition.cnn.com/y', 'https://time.com/t']);
  assert.deepEqual(r.slice(0, 4), ['https://www.lego.com/a', 'https://www.theguardian.com/x', 'https://edition.cnn.com/y', 'https://time.com/t']);
  assert.ok(!r.includes('https://www.lego.com/c'), 'como mucho dos por dominio');
});

test('el HTML se reduce a texto: sin scripts, estilos ni menús', () => {
  const t = textoDeHtml('<html><head><title>T</title><script>alert(1)</script><style>p{}</style></head><body><nav>menú</nav><p>Hola &amp; adiós</p></body></html>');
  assert.equal(t.titulo, 'T');
  assert.match(t.texto, /Hola & adiós/);
  assert.doesNotMatch(t.texto, /alert|menú|p\{\}/);
});

test('palabras con su instante a partir de los tokens del transcriptor', () => {
  const p = palabrasDeTokens([' En', ' ', '2', '0', '0', '4', ',', ' la', ' empres', 'a'], [0, 0.24, 0.4, 0.48, 0.64, 0.72, 1.04, 1.12, 1.28, 1.52], 2);
  assert.deepEqual(p.map((x) => x.texto), ['En', '2004', 'la', 'empresa']);
  assert.equal(p[1]!.t0, 0.4);
  assert.equal(p[3]!.t1, 2);
});

test('los efectos son deterministas y suenan en el instante de cada golpe', () => {
  const c = { duracion: 3, golpes: [{ t: 1, tipo: 'impacto', fuerza: 1 }] } as unknown as Composicion;
  const a = sintetizaEfectos(c), b = sintetizaEfectos(c);
  assert.deepEqual(a, b);
  const energia = (desde: number, hasta: number) => { let e = 0; for (let i = Math.floor(desde * 48000) * 2; i < Math.floor(hasta * 48000) * 2; i++) e += a[i]! ** 2; return e; };
  assert.ok(energia(1, 1.1) > 100 * energia(0.5, 0.9), 'el golpe cae en su segundo, no antes');
});

test('el JSON de una respuesta se extrae aunque venga en un bloque', () => {
  assert.deepEqual(jsonDe<{ a: number }>('Aquí va:\n```json\n{"a": 1}\n```'), { a: 1 });
  assert.throws(() => jsonDe('sin objeto'), /JSON/);
});

test('un artículo largo de Wikipedia se lee entero, por tramos; un medio no', async () => {
  const { tramosDeLectura } = await import('../dist/node/index.js');
  const wiki = { id: 'w', url: '', dominio: 'en.wikipedia.org', titulo: '', idioma: 'en' as const, licencia: '', obtenida: '', huella: '', texto: 'x'.repeat(31721) };
  const t = tramosDeLectura([wiki, { ...wiki, id: 'g', dominio: 'theguardian.com', texto: 'y'.repeat(20000) }]);
  assert.deepEqual(t.map((x) => `${x.id}:${x.texto.length}`), ['w:31721', 'w:14000', 'w:4521', 'g:20000']);
});

test('la narración tolera nombres extranjeros, nunca una cifra distinta', async () => {
  const { comparaNarracion } = await import('../dist/node/index.js');
  const base = (g: string, o: string) => ({ dice: false, errores: g === o ? 0 : 5, permitidos: 1, cifrasDistintas: /2004/.test(g) && !/2004/.test(o) ? ['2004'] : [] });
  const c = comparaNarracion(base);
  assert.equal(c('Ese mismo año, Kjeld Kirk Kristiansen dimitió como consejero delegado.', 'Ese mismo año Kajel Kik Kistiansen de invitió como consejero delegado').dice, true);
  assert.equal(c('En 2004 Kjeld Kirk dimitió.', 'En 2005 Kajel dimitió').dice, false, 'una cifra distinta no pasa');
});

test('el porcentaje se compara por su valor, no por cómo se escribe', async () => {
  const { comparaNarracion } = await import('../dist/node/index.js');
  const { comparaConGuion } = await import('../../plano-video/dist/index.js');
  const c = comparaNarracion(comparaConGuion);
  assert.equal(c('La fabricación vuelve a casa, antes externalizada en un 80 %.', 'La fabricación vuelve a casa, antes externalizada en un 80%.').dice, true);
  assert.equal(c('Creció un 80 %.', 'Creció un 60%.').dice, false);
});

test('SABOTAJE un encargo repetido reusa el expediente reciente de uno igual; otro encargo o uno viejo, no', async () => {
  const { mkdtemp, mkdir, writeFile, utimes } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { expedienteReusable } = await import('../dist/node/index.js');
  const base = await mkdtemp(join(tmpdir(), 'doc-reuso-'));
  const e = { tema: 'LEGO', idioma: 'es' as const, minutos: 10, angulo: 'crisis', topeUsd: 2 };
  const pon = async (id: string, encargo: object, diasAtras: number) => {
    await mkdir(join(base, 'tareas'), { recursive: true });
    await mkdir(join(base, 'producciones', id), { recursive: true });
    await writeFile(join(base, 'tareas', `${id}.json`), JSON.stringify({ id, encargo }));
    const ruta = join(base, 'producciones', id, 'expediente.json');
    await writeFile(ruta, '{}');
    const t = (Date.now() - diasAtras * 86_400_000) / 1000;
    await utimes(ruta, t, t);
  };
  await pon('vieja-aaaaaa', e, 9);
  await pon('solo-vieja-e', { ...e, angulo: 'otro' }, 9);
  await pon('reciente-bbb', { ...e, topeUsd: 3 }, 1);
  await pon('otra-cccccc', { ...e, tema: 'Nokia' }, 0);
  await pon('anterior-dd', e, 2);
  assert.equal((await expedienteReusable(base, e))?.tarea, 'reciente-bbb', 'el más reciente de un encargo igual; el tope no cuenta');
  assert.equal(await expedienteReusable(base, { ...e, minutos: 12 }), null, 'otros minutos, otro encargo');
  assert.equal(await expedienteReusable(base, { ...e, angulo: 'otro' }), null, 'de más de 7 días: se vuelve a investigar');
  assert.equal(await expedienteReusable(join(base, 'no-existe'), e), null);
});
