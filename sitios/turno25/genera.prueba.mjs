// Pruebas del generador de turno25.com: cada sabotaje tiene que detenerlo.
//   node --test sitios/turno25/genera.prueba.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { genera, comprueba } from './genera.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));

/** Copia plantilla/ y mensajes/ a una carpeta temporal y deja tocar un archivo antes de generar. */
function sitioDePrueba(cambia = () => {}) {
  const dir = mkdtempSync(join(tmpdir(), 'turno25-genera-'));
  cpSync(join(AQUI, 'plantilla'), join(dir, 'plantilla'), { recursive: true });
  cpSync(join(AQUI, 'mensajes'), join(dir, 'mensajes'), { recursive: true });
  cambia(dir);
  return dir;
}
const editaJson = (dir, archivo, fn) => {
  const ruta = join(dir, archivo);
  writeFileSync(ruta, JSON.stringify(fn(JSON.parse(readFileSync(ruta, 'utf8'))), null, 2));
};
const fallaCon = (dir, patron) => assert.throws(() => genera(dir), patron);

test('la genérica y el borrador de hoy pasan el candado', () => {
  const paginas = genera(sitioDePrueba());
  assert.ok(paginas.some((p) => p.ruta === '/' && p.publicar));
});

test('una cifra de resultado en el mensaje lo detiene (85 %)', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({
    ...m, hero: { ...m.hero, texto: `${m.hero.texto} Reduce 85 % la carga.` } }))), /85%/);
});

test('un antes y después inventado lo detiene (38 h/mes)', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/generica.json', (m) => ({
    ...m, impacto: { ...m.impacto, texto: 'Recupera 38 h/mes.' } }))), /38h\/mes/);
});

test('una cifra metida en la plantilla también lo detiene', () => {
  fallaCon(sitioDePrueba((d) => {
    const p = join(d, 'plantilla/index.html');
    writeFileSync(p, readFileSync(p, 'utf8').replace('</footer>', '<p>3× más rápido</p></footer>'));
  }), /3×/);
});

test('la descripción, que no es texto visible, también se revisa', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({
    ...m, descripcion: `${m.descripcion} 95% menos captura.` }))), /95%/);
});

test('un «POR CONFIRMAR» lo detiene', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({
    ...m, cierre: { titular: 'POR CONFIRMAR' } }))), /POR CONFIRMAR/);
});

test('un campo que la plantilla no conoce lo detiene', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({ ...m, testimonio: 'x' }))), /testimonio/);
});

test('una ruta de otra parte del sitio lo detiene', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({ ...m, ruta: '/privacidad/' }))), /privacidad/);
});

test('sin la genérica publicada no hay sitio', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/generica.json', (m) => ({ ...m, publicar: false }))), /genérica/);
});

test('el texto se escapa: un mensaje no puede meter HTML', () => {
  const paginas = genera(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({
    ...m, cierre: { titular: '<script>alert(1)</script>' } }))));
  const html = paginas.find((p) => p.ruta === '/cotizador/').html;
  assert.ok(!html.includes('<script>alert'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('comprueba: un borrador en public/ o un public/ editado a mano se detectan', () => {
  const paginas = genera(sitioDePrueba());
  const pub = mkdtempSync(join(tmpdir(), 'turno25-public-'));
  for (const p of paginas) {
    mkdirSync(dirname(join(pub, p.archivo)), { recursive: true });
    writeFileSync(join(pub, p.archivo), p.html);
  }
  const fallas = comprueba(paginas, pub);
  assert.ok(fallas.some((f) => /borrador/.test(f)), 'el borrador escrito en public/ tiene que salir');
  writeFileSync(join(pub, 'index.html'), 'editado a mano');
  assert.ok(comprueba(paginas, pub).some((f) => /index\.html no es lo que generan/.test(f)));
});

test('el titular sin parte *destacada* no pasa el esquema', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({
    ...m, hero: { ...m.hero, titular: 'Cotiza en _minutos_' } }))), /destacada/);
});

test('las marcas del titular se vuelven <em> y .sl, y el resto del texto queda libre', () => {
  const html = genera(sitioDePrueba()).find((p) => p.ruta === '/cotizador/').html;
  assert.ok(html.includes('<h1 class="split">Recupera la <em>hora 25</em>: cotiza en <span class="sl">minutos</span>, no en días</h1>'));
});

test('la sección de proceso solo aparece donde el mensaje la trae', () => {
  const paginas = genera(sitioDePrueba());
  assert.ok(!paginas.find((p) => p.ruta === '/').html.includes('id="proceso"'), 'la genérica no la trae');
  const cot = paginas.find((p) => p.ruta === '/cotizador/').html;
  assert.equal((cot.match(/class="proceso-paso/g) ?? []).length, 3);
  assert.ok(cot.indexOf('id="proceso"') < cot.indexOf('IMPACTO EN NÚMEROS'), 'va antes de «Impacto»');
});

test('el proceso lleva exactamente tres pasos', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({
    ...m, proceso: { ...m.proceso, pasos: m.proceso.pasos.slice(0, 2) } }))), /proceso\.pasos/);
});
