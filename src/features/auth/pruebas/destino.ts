/**
 * Pruebas de `services/destino.ts`: a dónde se vuelve tras entrar y qué rutas piden sesión.
 * Sin navegador, sin Supabase. `node --test src/features/auth/pruebas/*.ts`
 *
 * Generadas y validadas con `tools/autocobertura` (el trío: Supervisor en verde, 100 % de líneas y
 * funciones del módulo) y revisadas por una persona en el PR. Lo que blindan: que el formulario de
 * cuentas no sea una redirección abierta.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DESTINO_POR_DEFECTO, destinoSeguro, esApiProtegida, esRutaDeCuentas, esRutaProtegida, paraQueEsLaCuenta } from '../services/destino.ts';

test('destinoSeguro: acepta las rutas internas conocidas, con subruta y con query', () => {
  for (const ruta of ['/reel', '/reel/123', '/cuenta', '/buzon?x=1', '/sgi/documentos', '/landing-pages', '/landing-pages/editor?id=9']) {
    assert.equal(destinoSeguro(ruta), ruta, ruta);
  }
});

test('destinoSeguro: lo que no es texto vuelve al destino por defecto', () => {
  for (const valor of [null, undefined, 42, {}, ['/reel'], new File([], 'x')]) {
    assert.equal(destinoSeguro(valor), DESTINO_POR_DEFECTO);
  }
  assert.equal(DESTINO_POR_DEFECTO, '/reel');
});

test('destinoSeguro: rechaza redirecciones a otro sitio', () => {
  for (const ruta of ['//evil.com', '//evil.com/reel', 'https://evil.com/reel', 'evil.com', '/\\evil.com', '/reel\\..\\x', 'javascript:alert(1)']) {
    assert.equal(destinoSeguro(ruta), DESTINO_POR_DEFECTO, ruta);
  }
});

test('destinoSeguro: rechaza rutas internas fuera de la lista y prefijos engañosos', () => {
  for (const ruta of ['/', '/admin', '/reels', '/cuentas', '/sgix', '/landing-pagesx', '/api/reel', '/login']) {
    assert.equal(destinoSeguro(ruta), DESTINO_POR_DEFECTO, ruta);
  }
});

test('destinoSeguro: corta en 200 caracteres', () => {
  const larga = `/reel/${'a'.repeat(194)}`;
  assert.equal(larga.length, 200);
  assert.equal(destinoSeguro(larga), larga);
  assert.equal(destinoSeguro(`${larga}a`), DESTINO_POR_DEFECTO);
});

test('esRutaProtegida: las secciones con cuenta y sus subrutas, nada más', () => {
  for (const ruta of ['/reel', '/reel/1', '/cuenta', '/buzon', '/sgi/x', '/landing-pages']) assert.equal(esRutaProtegida(ruta), true, ruta);
  for (const ruta of ['/', '/login', '/reels', '/reel?x=1', '/dashboard', '/api/reel']) assert.equal(esRutaProtegida(ruta), false, ruta);
});

test('esApiProtegida: solo las API de reel, sgi y landing-pages', () => {
  for (const ruta of ['/api/reel', '/api/reel/subir', '/api/sgi', '/api/landing-pages/x']) assert.equal(esApiProtegida(ruta), true, ruta);
  for (const ruta of ['/api', '/api/cuenta', '/api/buzon', '/api/reels', '/reel']) assert.equal(esApiProtegida(ruta), false, ruta);
});

test('esRutaDeCuentas: login y signup, con subruta', () => {
  for (const ruta of ['/login', '/login/olvido', '/signup']) assert.equal(esRutaDeCuentas(ruta), true, ruta);
  for (const ruta of ['/', '/logout', '/loginx', '/cuenta']) assert.equal(esRutaDeCuentas(ruta), false, ruta);
});

test('paraQueEsLaCuenta: landings hablan de landings, al entrar y al crear', () => {
  assert.match(paraQueEsLaCuenta('/landing-pages', 'entrar'), /revisar, aprobar y publicar las landing pages/);
  assert.match(paraQueEsLaCuenta('/landing-pages/editor', 'crear'), /apruebas las landing pages/);
  assert.doesNotMatch(paraQueEsLaCuenta('/landing-pages', 'crear'), /reel/);
});

test('paraQueEsLaCuenta: crear fuera de landings habla de reels, también desde /sgi', () => {
  assert.equal(paraQueEsLaCuenta('/reel', 'crear'), 'Con ella apruebas tus reels y queda constancia de qué aprobaste.');
  // ¿bug?: crear cuenta desde /sgi promete reels; al entrar sí dice ISO. Se prueba lo que hace hoy.
  assert.equal(paraQueEsLaCuenta('/sgi', 'crear'), 'Con ella apruebas tus reels y queda constancia de qué aprobaste.');
});

test('paraQueEsLaCuenta: entrar a /sgi habla del sistema ISO y lo demás de reels', () => {
  assert.equal(paraQueEsLaCuenta('/sgi/documentos', 'entrar'), 'Para tu sistema de gestión ISO 9001 + ISO/IEC 42001.');
  assert.equal(paraQueEsLaCuenta('/reel', 'entrar'), 'Para revisar y aprobar tus reels desde el celular.');
  assert.equal(paraQueEsLaCuenta('/cuenta', 'entrar'), 'Para revisar y aprobar tus reels desde el celular.');
});
