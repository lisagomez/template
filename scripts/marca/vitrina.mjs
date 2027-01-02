#!/usr/bin/env node
/**
 * Mediciones del registro de VITRINA (marca v2), en un navegador de verdad. Sirve turno25.com con sus cabeceras
 * (sirve-landing.mjs) y, si se le da la app, fotografía el muestrario.
 *
 *   landing   / y /cotizador/ a 1440 y 375 px: hero, cifras, recorrido y cierre, con el % de naranja de cada
 *             captura; consola, peticiones fuera de localhost y violaciones de la CSP.
 *   bucles    la página entera a pasos de media pantalla: cuántos bucles corren a la vez en lo visible (tope de
 *             `movimiento.vitrina.tope-bucles`) y que ninguno corra fuera de pantalla.
 *   reducido  con movimiento reducido: capturas del estado final y `document.getAnimations()` sin bucles.
 *   cuadros   en emulación móvil (375 px, táctil, DPR 3): cuadros por segundo del hero con sus bucles y tareas
 *             largas mientras se mueve.
 *   muestrario (con --app) cada patrón de vitrina en dos fotogramas, antes y después de moverse.
 *
 * Uso: node scripts/marca/vitrina.mjs --salida <dir> [--app http://localhost:3117] [--puerto 4325]
 *      node scripts/marca/vitrina.mjs --solo-muestrario --app <base> --salida <dir>   solo el muestrario
 *      node scripts/marca/vitrina.mjs --contraprueba   solo bucles, con un IntersectionObserver que nunca avisa de
 *                                                      que algo salió de pantalla: la medición TIENE que dar rojo
 * Exit 1 si hay red externa, errores de consola, violaciones de CSP, bucles de más o fuera de pantalla, o bucles
 * con movimiento reducido.
 */
import { chromium, devices } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sirve } from './sirve-landing.mjs';
import { proporcionColor } from './proporcion-color.mjs';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? d : process.argv[i + 1]; };
const SALIDA = resolve(arg('salida', 'capturas-vitrina'));
const APP = arg('app', null);
const CONTRAPRUEBA = process.argv.includes('--contraprueba');
const TOPE = JSON.parse(readFileSync(join(RAIZ, '.claude/design-systems/turno-25/tokens.json'), 'utf8')).movimiento.vitrina['tope-bucles'];
const VISTAS = { 1440: { width: 1440, height: 900 }, 375: { width: 375, height: 812 } };
const SECCIONES = { hero: '.hero', cifras: '.stats', recorrido: '.jr', cierre: '#contacto' };
const LOCAL = /^(https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/|data:|blob:|about:)/;
const fallas = [];

/**
 * Corre en la página: los bucles que corren ahora y si se ven. CSS: getAnimations; GSAP: data-bucle-activo; SMIL (el
 * fondo del hero de /cotizador/), que getAnimations no ve: cada <svg> con animaciones dice si está en pausa.
 */
const SMIL = 'animate, animateTransform, animateMotion';
const estadoDeBucles = () => [...document.querySelectorAll('[data-bucle]')].map((el) => {
  const r = el.getBoundingClientRect();
  const visible = r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && getComputedStyle(el).visibility !== 'hidden';
  const css = el.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations === Infinity);
  const smil = [...el.querySelectorAll('svg')].filter((s) => s.querySelector('animate, animateTransform, animateMotion') && !s.animationsPaused());
  const corre = css.some((a) => a.playState === 'running') || el.dataset.bucleActivo === 'true' || smil.length > 0;
  return { bucle: el.dataset.bucle, visible, corre };
});

/** Lo que se comprobó en esta corrida: el resumen en verde solo dice eso. */
const hechos = [];

/** Cada pasada falla con lo que registró: peticiones fuera de localhost, errores de consola o violaciones de CSP. */
function revisaIncidentes(donde, registro) {
  const n = registro.externas.length + registro.errores.length + registro.csp.length;
  if (n) fallas.push(`${donde}: externas ${registro.externas.join(', ') || '0'} · errores ${registro.errores.join(' | ') || '0'} · CSP ${registro.csp.join(', ') || '0'}`);
}

async function pagina(navegador, vista, opciones = {}) {
  const contexto = await navegador.newContext({ ...vista, ...opciones });
  const p = await contexto.newPage();
  const registro = { externas: [], errores: [], csp: [] };
  p.on('request', (q) => { if (!LOCAL.test(q.url())) registro.externas.push(q.url()); });
  p.on('console', (m) => { if (m.type() === 'error') registro.errores.push(m.text().slice(0, 200)); });
  p.on('pageerror', (e) => registro.errores.push(String(e.message).slice(0, 200)));
  await p.exposeFunction('__csp', (v) => registro.csp.push(v));
  await p.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => window.__csp(`${e.violatedDirective} ${e.blockedURI}`)));
  if (CONTRAPRUEBA) {
    await p.addInitScript(() => {
      window.IntersectionObserver = class { constructor(cb) { this.cb = cb; } observe(el) { this.cb([{ target: el, isIntersecting: true }]); } unobserve() {} disconnect() {} };
    });
  }
  return { p, contexto, registro };
}

async function irA(p, selector) {
  await p.evaluate((s) => { document.documentElement.style.scrollBehavior = 'auto'; const el = document.querySelector(s); scrollTo(0, el.getBoundingClientRect().top + scrollY - 80); }, selector);
  await p.waitForTimeout(1600);
}

async function landing(navegador, base) {
  const filas = [];
  for (const ruta of ['/', '/cotizador/']) {
    for (const [ancho, vista] of Object.entries(VISTAS)) {
      const { p, contexto, registro } = await pagina(navegador, { viewport: vista });
      await p.goto(base + ruta, { waitUntil: 'networkidle' });
      await p.waitForTimeout(1800);
      for (const [nombre, sel] of Object.entries(SECCIONES)) {
        if (nombre !== 'hero') await irA(p, sel);
        const png = await p.screenshot();
        const archivo = `landing${ruta === '/' ? '' : '-cotizador'}-${nombre}-${ancho}.png`;
        writeFileSync(join(SALIDA, archivo), png);
        filas.push({ ruta, ancho, nombre, naranja: await proporcionColor(p, png), archivo, errores: registro.errores.length, externas: registro.externas.length, csp: registro.csp.length });
      }
      revisaIncidentes(`${ruta} @${ancho}`, registro);
      filas.push({ ruta, ancho, registro });
      await contexto.close();
    }
  }
  console.log('\n## Landing: capturas, % de naranja y consola al capturar\n\n| ruta | ancho | sección | % naranja | errores de consola | peticiones externas | violaciones de CSP | archivo |\n|---|---|---|---|---|---|---|---|');
  for (const f of filas.filter((x) => x.nombre)) console.log(`| ${f.ruta} | ${f.ancho} | ${f.nombre} | ${(f.naranja * 100).toFixed(2)} % | ${f.errores} | ${f.externas} | ${f.csp} | ${f.archivo} |`);
  console.log('\n| ruta | ancho | peticiones fuera de localhost | errores de consola | violaciones de CSP |\n|---|---|---|---|---|');
  for (const f of filas.filter((x) => x.registro)) console.log(`| ${f.ruta} | ${f.ancho} | ${f.registro.externas.length} | ${f.registro.errores.length} | ${f.registro.csp.length} |`);
  hechos.push('capturas y % de naranja de / y /cotizador/ a 1440 y 375 px, sin peticiones fuera de localhost, errores de consola ni violaciones de CSP');
}

async function bucles(navegador, base) {
  console.log(`\n## Bucles a la vez por pantalla (tope ${TOPE}) y fuera de pantalla\n\n| ruta | ancho | pasos | máximo a la vez | dónde | corriendo fuera de pantalla |\n|---|---|---|---|---|---|`);
  for (const ruta of ['/', '/cotizador/']) {
    for (const [ancho, vista] of Object.entries(VISTAS)) {
      const { p, contexto, registro } = await pagina(navegador, { viewport: vista });
      await p.goto(base + ruta, { waitUntil: 'networkidle' });
      await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
      await p.waitForTimeout(2500);
      const alto = await p.evaluate(() => document.documentElement.scrollHeight);
      let maximo = { n: -1 }; const fuera = new Set(); let pasos = 0;
      for (let y = 0; y < alto; y += vista.height / 2, pasos++) {
        await p.evaluate((v) => scrollTo(0, v), y);
        await p.waitForTimeout(350);
        const e = await p.evaluate(estadoDeBucles);
        const corriendo = e.filter((b) => b.visible && b.corre);
        if (corriendo.length > maximo.n) maximo = { n: corriendo.length, y, cuales: corriendo.map((b) => b.bucle).join(', ') };
        e.filter((b) => !b.visible && b.corre).forEach((b) => fuera.add(b.bucle));
      }
      if (maximo.n > TOPE || fuera.size) fallas.push(`${ruta} @${ancho}: ${maximo.n} bucles a la vez (tope ${TOPE}); fuera de pantalla: ${[...fuera].join(', ')}`);
      console.log(`| ${ruta} | ${ancho} | ${pasos} | ${maximo.n} | y=${Math.round(maximo.y)}: ${maximo.cuales} | ${fuera.size ? [...fuera].join(', ') : 'ninguno'} |`);
      revisaIncidentes(`bucles ${ruta} @${ancho}`, registro);
      await contexto.close();
    }
  }
  hechos.push(`como mucho ${TOPE} bucles a la vez y ninguno corriendo fuera de pantalla (GSAP, CSS y SMIL)`);
}

async function reducido(navegador, base) {
  console.log('\n## Movimiento reducido\n\n| ruta | ancho | animaciones | en bucle | corriendo | bucles GSAP activos | SVG con SMIL corriendo | captura |\n|---|---|---|---|---|---|---|---|');
  for (const ruta of ['/', '/cotizador/']) {
    for (const [ancho, vista] of Object.entries(VISTAS)) {
      const { p, contexto, registro } = await pagina(navegador, { viewport: vista, reducedMotion: 'reduce' });
      await p.goto(base + ruta, { waitUntil: 'networkidle' });
      await p.waitForTimeout(1500);
      const archivo = `reducido${ruta === '/' ? '' : '-cotizador'}-hero-${ancho}.png`;
      writeFileSync(join(SALIDA, archivo), await p.screenshot());
      await irA(p, '.stats');
      writeFileSync(join(SALIDA, archivo.replace('hero', 'cifras')), await p.screenshot());
      const a = await p.evaluate((sel) => {
        const todas = document.getAnimations();
        const smil = [...document.querySelectorAll('svg')].filter((s) => s.querySelector(sel) && !s.animationsPaused()).length;
        return { total: todas.length, bucle: todas.filter((x) => x.effect?.getTiming().iterations === Infinity).length, corriendo: todas.filter((x) => x.playState === 'running').length, gsap: document.querySelectorAll('[data-bucle-activo="true"]').length, smil };
      }, SMIL);
      if (a.bucle || a.gsap || a.smil) fallas.push(`${ruta} @${ancho} reducido: ${a.bucle} bucles CSS, ${a.gsap} GSAP, ${a.smil} SVG con SMIL`);
      console.log(`| ${ruta} | ${ancho} | ${a.total} | ${a.bucle} | ${a.corriendo} | ${a.gsap} | ${a.smil} | ${archivo} (+ cifras) |`);
      revisaIncidentes(`reducido ${ruta} @${ancho}`, registro);
      await contexto.close();
    }
  }
  hechos.push('con movimiento reducido, cero bucles CSS o GSAP y el SMIL en pausa');
}

async function cuadros(navegador, base) {
  const { p, contexto, registro } = await pagina(navegador, { ...devices['Pixel 7'], viewport: VISTAS[375] });
  await p.goto(base + '/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);
  const m = await p.evaluate(() => new Promise((ok) => {
    const largas = []; const obs = new PerformanceObserver((l) => l.getEntries().forEach((e) => largas.push(Math.round(e.duration))));
    try { obs.observe({ type: 'longtask', buffered: false }); } catch { /* sin longtask */ }
    const marcas = []; const t0 = performance.now();
    const paso = (t) => { marcas.push(t); if (t - t0 < 3000) requestAnimationFrame(paso); else { obs.disconnect(); ok({ marcas, largas }); } };
    requestAnimationFrame(paso);
  }));
  const intervalos = m.marcas.slice(1).map((t, i) => t - m.marcas[i]);
  const fps = (intervalos.length / ((m.marcas.at(-1) - m.marcas[0]) / 1000)).toFixed(1);
  const lentos = intervalos.filter((x) => x > 1000 / 50).length;
  console.log(`\n## Cuadros en emulación móvil (Pixel 7, 375 px, hero con sus bucles, 3 s)\n\n- ${fps} cuadros por segundo; ${lentos} de ${intervalos.length} cuadros por encima de 20 ms; tareas largas: ${m.largas.length ? m.largas.join(', ') + ' ms' : 'ninguna'}`);
  revisaIncidentes('cuadros / @375', registro);
  hechos.push(`${fps} cuadros por segundo en la emulación móvil`);
  await contexto.close();
}

async function muestrario(navegador, app) {
  const ids = ['entrada', 'asienta', 'revela', 'digito', 'sello', 'destello', 'brillo-borde', 'carril', 'deriva', 'pulso', 'cristal'];
  console.log('\n## Muestrario: cada patrón de vitrina, antes y después\n');
  for (const [ancho, vista] of Object.entries(VISTAS)) {
    const { p, contexto, registro } = await pagina(navegador, { viewport: vista });
    await contexto.addInitScript(() => { try { localStorage.setItem('capa:laboratorio:capa/laboratorio/laboratorio/capa/primer-arranque', JSON.stringify({ version: 1, terminado: true, paso: 4, nivel: 'lo-importante', voz: false })); } catch { /* sin almacenamiento */ } });
    await p.goto(`${app}/laboratorio-marca`, { waitUntil: 'networkidle', timeout: 240_000 });
    for (const tema of ['claro', 'oscuro']) {
      if (tema === 'oscuro') await p.getByRole('button', { name: 'Ver en oscuro' }).click();
      for (const seccion of ['mu-color', 'mu-tipo', 'mu-logo', 'mu-interfaz', 'mu-vitrina']) {
        await p.locator(`#${seccion}`).evaluate((el) => el.scrollIntoView({ block: 'start' }));
        await p.waitForTimeout(500);
        const png = await p.screenshot();
        const archivo = `muestrario-${seccion.slice(3)}-${tema}-${ancho}.png`;
        writeFileSync(join(SALIDA, archivo), png);
        console.log(`- ${archivo}: ${(await proporcionColor(p, png) * 100).toFixed(2)} % de naranja · errores de consola: ${registro.errores.length}`);
      }
      if (tema === 'oscuro') await p.getByRole('button', { name: 'Ver en claro' }).click();
    }
    for (const id of ids) {
      const tarjeta = p.locator(`[data-patron="vitrina-${id}"]`).first();
      await tarjeta.scrollIntoViewIfNeeded();
      const boton = tarjeta.getByRole('button').first();
      const demo = tarjeta.locator('[data-demo]').first();
      const foto = (cuando) => demo.screenshot({ path: join(SALIDA, `muestrario-${id}-${ancho}-${cuando}.png`) });
      if (id === 'revela' || id === 'cristal') {
        // Atados al scroll de su caja: antes, arriba; después, bajada.
        const caja = demo.locator('.overflow-y-auto');
        await caja.evaluate((c) => { c.scrollTop = 0; });
        await p.waitForTimeout(300);
        await foto('antes');
        await caja.evaluate((c) => { c.scrollTop = 140; });
        await p.waitForTimeout(600);
        await foto('despues');
        console.log(`- muestrario-${id}-${ancho}-antes.png y -despues.png · errores de consola: ${registro.errores.length}`);
        continue;
      }
      if (await boton.count()) await boton.click();
      await p.waitForTimeout(80);
      // Fotogramas fijos con la Web Animations API: el 15 % del recorrido antes; el final (o el 60 % de un bucle) después.
      // El destello cruza rápido (curva de salida): al 6 % del ciclo su brillo está sobre el botón.
      const antes = id === 'destello' ? 0.06 : 0.15;
      const fija = (fase) => demo.evaluate((el, [f, a]) => el.getAnimations({ subtree: true }).forEach((an) => {
        const t = an.effect.getComputedTiming();
        const vuelta = Number(t.duration) || 0;
        an.pause();
        if (f === 'despues' && t.iterations !== Infinity) an.finish();
        else an.currentTime = (t.delay || 0) + vuelta * (f === 'antes' ? a : 0.6);
      }), [fase, antes]);
      await fija('antes');
      await foto('antes');
      await fija('despues');
      await foto('despues');
      console.log(`- muestrario-${id}-${ancho}-antes.png y -despues.png · errores de consola: ${registro.errores.length}`);
      if (['carril', 'deriva', 'brillo-borde', 'pulso'].includes(id)) await boton.click();
    }
    console.log(`- ${ancho} px: ${ids.length} patrones × 2 fotogramas · errores de consola: ${registro.errores.length} · peticiones fuera de localhost: ${registro.externas.length} · violaciones de CSP: ${registro.csp.length}`);
    revisaIncidentes(`muestrario @${ancho}`, registro);
    await contexto.close();
  }
  hechos.push(`muestrario: cinco secciones en claro y oscuro y ${ids.length} patrones antes y después, a 1440 y 375 px, sin errores`);
}

mkdirSync(SALIDA, { recursive: true });
const { servidor, url, cabeceras } = await sirve({ puerto: Number(arg('puerto', 4325)) });
const navegador = await chromium.launch();
try {
  console.log(`# Vitrina de turno25.com (${url}) · CSP servida:\n\n\`${cabeceras['Content-Security-Policy']}\``);
  if (CONTRAPRUEBA) {
    console.log('\nCONTRAPRUEBA: los bucles nunca se enteran de que salieron de pantalla.');
    await bucles(navegador, url);
  } else if (process.argv.includes('--solo-muestrario')) {
    await muestrario(navegador, APP);
  } else {
    await landing(navegador, url);
    await bucles(navegador, url);
    await reducido(navegador, url);
    await cuadros(navegador, url);
    if (APP) await muestrario(navegador, APP);
  }
} finally {
  await navegador.close();
  servidor.close();
}
console.log(fallas.length ? `\n✗ ${fallas.length} falla(s):\n${fallas.map((f) => `  - ${f}`).join('\n')}` : `\n✓ vitrina conforme en lo que corrió: ${hechos.join('; ')}`);
process.exit(fallas.length ? 1 : 0);
