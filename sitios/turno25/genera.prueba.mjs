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

test('las páginas de hoy pasan el candado', () => {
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

test('un «POR CONFIRMAR» o un {{marcador}} no se publica: en la genérica detiene todo', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/generica.json', (m) => ({
    ...m, cierre: { titular: 'POR CONFIRMAR' } }))), /falta confirmar antes de publicar.*cierre\.titular/);
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/generica.json', (m) => ({
    ...m, cierre: { titular: '{{CONDICIONES_PILOTO}}' } }))), /falta confirmar antes de publicar/);
});

const conPendiente = (m) => ({ ...m, publicar: false, oferta: { ...m.oferta, condiciones: '{{CONDICIONES_PILOTO}}' } });

test('un borrador sí puede llevar pendientes: se arma y los lista', () => {
  const cot = genera(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', conPendiente)))
    .find((p) => p.ruta === '/cotizador/');
  assert.equal(cot.publicar, false);
  assert.deepEqual(cot.pendientes, ['oferta.condiciones']);
});

test('el mismo borrador con «publicar»: true se detiene por el pendiente', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({ ...conPendiente(m), publicar: true }))),
    /oferta\.condiciones/);
});

test('cada página lleva «impacto» u «oferta», una de las dos', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({
    ...m, impacto: { titular: 'x', texto: 'y' } }))), /una de las dos/);
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({ ...m, oferta: undefined }))), /una de las dos/);
});

test('una tarjeta de la oferta con una cifra sin aprobar lo detiene (6 sem no está en el cotizador, 45 % no existe)', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({
    ...m, oferta: { ...m.oferta, cifras: [{ ...m.oferta.cifras[0], numero: '45', unidad: '%' }, ...m.oferta.cifras.slice(1)] } }))), /45%/);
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
  const paginas = genera(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({ ...m, publicar: false }))));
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
  assert.ok(html.includes('<h1 class="split v-titular">Recupera la <em>hora 25</em>: cotiza en <span class="sl">minutos</span>, no en días</h1>'));
});

test('la sección de proceso solo aparece donde el mensaje la trae', () => {
  const paginas = genera(sitioDePrueba());
  assert.ok(!paginas.find((p) => p.ruta === '/').html.includes('id="proceso"'), 'la genérica no la trae');
  const cot = paginas.find((p) => p.ruta === '/cotizador/').html;
  assert.equal((cot.match(/class="proceso-paso/g) ?? []).length, 3);
  assert.ok(cot.indexOf('id="oferta"') < cot.indexOf('id="proceso"'), 'va después de la oferta («¿Cuántas horas…?»)');
  assert.ok(cot.indexOf('id="proceso"') < cot.indexOf('SOLUCIONES A LA MEDIDA'), 'y antes de «Soluciones»');
  assert.ok(!cot.includes('IMPACTO EN NÚMEROS'), 'con oferta no hay «Impacto»');
});

test('el proceso lleva exactamente tres pasos', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({
    ...m, proceso: { ...m.proceso, pasos: m.proceso.pasos.slice(0, 2) } }))), /proceso\.pasos/);
});

test('el recorrido es de cada página: la genérica conserva el suyo y el cotizador trae el propio', () => {
  const paginas = genera(sitioDePrueba());
  const tarjetas = (html) => [...html.matchAll(/<h3>([^<]+)<\/h3>\s*<p>[^<]*<\/p>\s*<div class="step-deliv">/g)].map((m) => m[1]);
  const gen = paginas.find((p) => p.ruta === '/').html;
  const cot = paginas.find((p) => p.ruta === '/cotizador/').html;
  assert.equal(tarjetas(gen).length, 5);
  assert.equal(tarjetas(gen)[0], 'Diagnóstico de retorno');
  assert.equal(tarjetas(cot)[0], 'Diagnóstico de 30 minutos');
  assert.ok(cot.includes('<h2>De la primera revisión al piloto</h2>'));
  assert.ok(!cot.includes('Entregable: Mapa de ahorro'), 'el cotizador no arrastra el texto de la genérica');
});

test('el recorrido lleva exactamente cinco pasos, y sin recorrido no hay página', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({
    ...m, recorrido: { ...m.recorrido, pasos: m.recorrido.pasos.slice(0, 4) } }))), /recorrido\.pasos/);
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => {
    const sinRecorrido = { ...m };
    delete sinRecorrido.recorrido;
    return sinRecorrido;
  })), /recorrido/);
});

test('una cifra sin aprobar en una tarjeta del recorrido lo detiene (40 %)', () => {
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({
    ...m, recorrido: { ...m.recorrido, pasos: m.recorrido.pasos.map((p, i) => (i === 4
      ? { ...p, entregable: 'Ahorro del 40 % comprobado' } : p)) } }))), /40%/);
});

test('el fondo se elige por página: circuito en la genérica, CPQ en el cotizador', () => {
  const paginas = genera(sitioDePrueba());
  const gen = paginas.find((p) => p.ruta === '/').html;
  const cot = paginas.find((p) => p.ruta === '/cotizador/').html;
  assert.ok(gen.includes('<svg class="circuit"') && !gen.includes('class="circuit fondo-cpq"') && !gen.includes('fondo-cpq.js'));
  assert.ok(cot.includes('class="circuit fondo-cpq"') && cot.includes('src="/assets/js/fondo-cpq.js"'));
  fallaCon(sitioDePrueba((d) => editaJson(d, 'mensajes/cotizador.json', (m) => ({ ...m, fondo: 'estrellas' }))), /fondo/);
});

test('ninguna página lleva un script en línea: la CSP solo deja pasar los de archivo', () => {
  for (const p of genera(sitioDePrueba())) {
    const enLinea = [...p.html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]).filter((s) => !/\ssrc=/.test(s));
    assert.deepEqual(enLinea, [], `${p.ruta} trae ${enLinea.join(' ')}`);
  }
});

test('ningún id se repite dentro de una página', () => {
  for (const p of genera(sitioDePrueba())) {
    const ids = [...p.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.deepEqual(repetidos, [], `${p.ruta}: ${repetidos.join(', ')}`);
  }
});

/** Los trazos (`d`) de un símbolo de la plantilla o de un SVG entero. */
const trazos = (svg) => [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
const simbolo = (html, id) => {
  const i = html.indexOf(`<symbol id="${id}"`);
  return i === -1 ? '' : html.slice(i, html.indexOf('</symbol>', i));
};
/** Lo que el lockup de la plantilla trae y el recorte oficial no: tiene que estar vacío. */
export const trazosAjenos = (plantilla, oficial) => {
  const del = new Set(trazos(oficial));
  const suyos = trazos(simbolo(plantilla, 'logo-turno25-light'));
  return suyos.length ? suyos.filter((d) => !del.has(d)) : ['la plantilla no trae el símbolo logo-turno25-light'];
};

test('el logo de la plantilla es el oficial: cada trazo del lockup está en el recorte de la entrega (una sola fuente)', () => {
  const plantilla = readFileSync(join(AQUI, 'plantilla/index.html'), 'utf8');
  const oficial = readFileSync(join(AQUI, 'public/assets/brand/logo-turno-25-recorte.svg'), 'utf8');
  assert.deepEqual(trazosAjenos(plantilla, oficial), []);
  // Contraprueba: un trazo retocado a mano en la plantilla se caza.
  const retocada = plantilla.replace('M 597.30 72.25 H 687.33', 'M 597.30 72.25 H 690.00');
  assert.equal(trazosAjenos(retocada, oficial).length, 1);
});
