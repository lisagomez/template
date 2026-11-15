/**
 * La composición como dato y su compilación (spec 016, fase 6), sin navegador: solo textos de la versión, solo fotos
 * del negocio, el logo byte por byte, nada que corra en el navegador, tiempos en cuadros enteros y la marca de borrador
 * como lo único que cambia entre el borrador y el final. Y la revisión del proyecto, que no deja rendir nada que pida algo
 * de fuera.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compila, composicionBase, escribeProyecto, primeraFamilia, revisaProyecto, type Compilado, type Composicion } from '../dist/index.js';
import { HUELLA_FOTO, LOGO, material, temporal } from './_ayuda.ts';

const base = (): Composicion => composicionBase(material(), { titular: 'bloques.0.titular', apoyo: 'bloques.0.bajada', imagen: HUELLA_FOTO });
const compilado = (c: unknown, borrador = true, m = material()): Compilado => {
  const r = compila(c, m, { proporcion: '9:16', borrador });
  assert.ok(r.ok, r.ok ? '' : r.motivo);
  return (r as Extract<typeof r, { ok: true }>).compilado;
};
const falla = (c: unknown, patron: RegExp, m = material()) => {
  const r = compila(c, m, { proporcion: '16:9', borrador: true });
  assert.equal(r.ok, false, 'se esperaba que no compilara');
  if (!r.ok) assert.match(r.motivo, patron);
};

test('la composición base compila a un HTML sin scripts, con los textos de la versión escapados y el logo byte por byte', () => {
  const c = compilado(base());
  assert.equal(c.duracion, 8);
  assert.ok(!/<script/i.test(c.html));
  assert.ok(c.html.includes('Agenda en línea &lt;b&gt;para&lt;/b&gt; tu equipo &amp; tus pacientes'), 'el texto va escapado');
  assert.ok(c.html.includes('data-no-timeline') && c.html.includes('data-width="1080" data-height="1920"'));
  assert.deepEqual(c.archivos.get('assets/logo.png'), LOGO, 'el logo va tal como lo subió el negocio');
  assert.ok(/<img id="s0e0" class="clip el logo/.test(c.html) && !/filter|mask|clip-path/.test(c.html), 'el logo se escala, no se redibuja ni se filtra');
  const dir = join(temporal(), 'proyecto');
  escribeProyecto(dir, c);
  assert.equal(revisaProyecto(dir), null, 'lo que compila no pide nada de fuera');
  assert.deepEqual(new Uint8Array(readFileSync(join(dir, 'assets/logo.png'))), LOGO);
});

test('el borrador y el final son la misma página salvo la franja de la marca', () => {
  const b = compilado(base(), true).html;
  const f = compilado(base(), false).html;
  assert.ok(b.includes('BORRADOR') && !f.includes('BORRADOR'));
  assert.equal(b.replace(/<div id="borrador"[^>]*>[^<]*<\/div>/, ''), f);
});

test('solo textos de la versión, fotos del negocio y su logo; tiempos en cuadros enteros y a lo más 30 s', () => {
  const con = (cambio: (c: Composicion) => void) => { const c = structuredClone(base()); cambio(c); return c; };
  falla(con((c) => { c.escenas[0]!.elementos[1] = { tipo: 'texto', ruta: 'bloques.9.titular', estilo: 'titular', entrada: 'sube', retraso: 0 }; }), /no está en esta versión/);
  falla(con((c) => { c.escenas[1]!.elementos[0] = { tipo: 'imagen', huella: `sha256:${'b'.repeat(64)}`, ajuste: 'cubre', entrada: 'aparece', retraso: 0 }; }), /no es de este negocio/);
  falla(base(), /no tiene logo/, material({ logo: null }));
  falla(con((c) => { c.escenas[0]!.duracion = 2.51; }), /cuadros enteros/);
  falla(con((c) => { c.escenas[0]!.elementos[1]!.retraso = 2.5; }), /antes de que acabe su escena/);
  falla({ version: 1, escenas: Array.from({ length: 4 }, () => ({ duracion: 8, fondo: 'fondo', elementos: [{ tipo: 'accion' }] })) }, /a lo más 30 s/);
  falla({ version: 1, escenas: [{ duracion: 2, fondo: 'fondo', elementos: [{ tipo: 'html', contenido: '<script>alert(1)</script>' }] }] }, /no es válida/);
  falla({ version: 1, escenas: [{ duracion: 2, fondo: '#ff0000', elementos: [{ tipo: 'accion' }] }] }, /no es válida/);
  falla(base(), /nombre o un peso válido/, material({ tipografia: { titulos: 'X', cuerpo: 'Y', fuentes: [{ familia: 'X"}body{background:url(https://x)}', peso: '400', bytes: LOGO }] } }));
  falla(base(), /tipografía/, material({ tipografia: { titulos: 'X";}', cuerpo: 'Y', fuentes: [] } }));
  falla(base(), /no tiene archivo/, material({ tipografia: { titulos: 'Arial', cuerpo: 'Arial', fuentes: [] } }));
  assert.equal(primeraFamilia('"Source Sans 3", ui-sans-serif, system-ui'), 'Source Sans 3');
});

test('la revisión no deja rendir un proyecto que pide algo de fuera, trae algo que corre o algo que suena', () => {
  const casos: [string, string, RegExp][] = [
    ['index.html', '<html><body><img src="https://cdn.ejemplo/x.png"></body></html>', /https:/],
    ['index.html', '<html><body><script>fetch("/x")</script></body></html>', /<script/],
    ['index.html', '<html><body><img src="//cdn.ejemplo/x.png"></body></html>', /\/\//],
    ['index.html', '<html><head><style>@import "x.css";</style></head></html>', /@import/],
    ['index.html', '<html><head><style>.a{background:url(http://10.0.0.1/x)}</style></head></html>', /http:/],
    ['index.html', '<html><body><img src="../../secreto.png"></body></html>', /fuera de assets/],
    ['index.html', '<html><body><img src="data:image/png;base64,AAAA"></body></html>', /data:/],
    ['index.html', '<html><body><iframe src="assets/x.html"></iframe></body></html>', /<iframe/],
    ['.env', 'OPENROUTER_API_KEY=algo', /\.env/],
    ['index.html', '<html><body><audio src="assets/musica.mp3" autoplay></audio></body></html>', /<audio.*voz de su guion/],
    ['index.html', '<html><body><video src="assets/clip.webm"></video></body></html>', /<video.*voz de su guion/],
    ['assets/musica.mp3', 'ID3', /musica\.mp3 es audio o video.*voz de su guion/],
  ];
  for (const [archivo, contenido, motivo] of casos) {
    const dir = temporal();
    mkdirSync(join(dir, 'assets'), { recursive: true });
    if (archivo !== 'index.html') writeFileSync(join(dir, 'index.html'), '<html></html>');
    writeFileSync(join(dir, archivo), contenido);
    const r = revisaProyecto(dir);
    assert.ok(r, `${contenido.slice(0, 50)}: se esperaba un rechazo`);
    assert.match(r, motivo);
  }
});
