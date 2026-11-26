#!/usr/bin/env node
/**
 * Evidencia del laboratorio de voz con Playwright: abre la pagina en produccion, ejercita los
 * casos que la definicion de hecho exige y deja capturas + un JSON con lo que se vio.
 *
 *   node scripts/laboratorio-voz/captura.mjs [--url http://localhost:3000] [--salida carpeta]
 *
 * El token de emparejamiento se lee de .env.local y se inyecta en localStorage: NUNCA se imprime.
 * El microfono se falsea con un WAV generado por la voz sintetica de la maquina (Chromium
 * `--use-file-for-fake-audio-capture`), asi «grabar con el microfono» tambien se demuestra.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { guardaCaptura } from '../lib/captura.mjs';

const arg = (nombre, porDefecto) => {
  const i = process.argv.indexOf(`--${nombre}`);
  return i === -1 ? porDefecto : process.argv[i + 1];
};
const URL_BASE = arg('url', 'http://localhost:3000');
const SALIDA = resolve(arg('salida', 'capturas-laboratorio'));
const PASOS = arg('pasos', 'a,b,c,d,e,f,g,h,i,j,k').split(',');
const paso = (letra) => PASOS.includes(letra);
mkdirSync(SALIDA, { recursive: true });

const raiz = process.cwd();
const env = readFileSync(join(raiz, '.env.local'), 'utf8');
const token = /^DICTADO_MOVIL_TOKEN=(.+)$/m.exec(env)?.[1]?.trim();
if (!token) throw new Error('falta DICTADO_MOVIL_TOKEN en .env.local');
console.log(`token: presente (largo ${token.length})`);

// Un WAV real para el microfono falso: la voz sintetica lee una frase; Chromium lo reproduce como si fuera el mic.
const banco = join(raiz, 'tools/dictado/medicion/banco');
const micWav = join(SALIDA, 'microfono-falso.wav');
if (!existsSync(micWav)) {
  const crudo = join(SALIDA, 'microfono-crudo.wav');
  execFileSync(process.execPath, [join(raiz, 'tools/dictado/dist/node/cli.js'), 'di', 'Probando el micrófono del laboratorio con casco puesto. Tres cajas en el pasillo cuatro, urgente.', '--guarda', crudo, '--sin-sonido'], {
    env: { ...process.env, DICTADO_MODELOS: join(banco, 'modelos'), DICTADO_RUNTIME: banco, DICTADO_DATOS: join(banco, 'datos') },
    cwd: join(raiz, 'tools/dictado'),
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', crudo, '-ar', '48000', '-ac', '1', '-sample_fmt', 's16', micWav]);
}

const previo = existsSync(join(SALIDA, 'resultados.json')) ? JSON.parse(readFileSync(join(SALIDA, 'resultados.json'), 'utf8')) : {};
const resultados = { ...previo, url: URL_BASE, cuando: new Date().toISOString(), consola: [], errores: [], casos: { ...(previo.casos ?? {}) } };
const navegador = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${micWav}`] });
const contexto = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-MX', permissions: ['microphone'] });
await contexto.addInitScript((t) => localStorage.setItem('dictado.token', t), token);
const pagina = await contexto.newPage();
pagina.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') resultados.consola.push(`${m.type()}: ${m.text()}`); });
pagina.on('pageerror', (e) => resultados.errores.push(String(e)));

const abre = async (caso) => {
  await pagina.goto(caso ? `${URL_BASE}/laboratorio-voz?caso=${caso}` : `${URL_BASE}/laboratorio-voz`, { waitUntil: 'networkidle' });
  await pagina.waitForSelector('[data-prueba="resumen"]');
  await pagina.waitForFunction(() => document.querySelectorAll('[data-estado]').length === 20);
};
const captura = async (nombre, selector) => {
  const ruta = join(SALIDA, `${nombre}.webp`);
  if (selector) await pagina.locator(selector).screenshot().then((b) => guardaCaptura(b, ruta));
  else await pagina.screenshot({ fullPage: false }).then((b) => guardaCaptura(b, ruta));
  console.log(`  captura: ${ruta}`);
};
const panel = (n) => pagina.locator(`[data-prueba="panel-${n}"]`);

// (a) el mapa con el semaforo
if (paso('a')) {
console.log('a) mapa de salas');
await abre();
resultados.semaforo = await pagina.$$eval('[data-estado]', (els) => els.map((e) => ({ caso: e.id, estado: e.dataset.estado })));
resultados.resumen = await pagina.locator('[data-prueba="resumen"]').innerText();
await captura('01-mapa-salas');
await pagina.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(SALIDA, '01b-mapa-completo.webp')));

// (b) notas de voz a texto: antes (audio de muestra) / despues (texto + latencia)
}

if (paso('b')) {
console.log('b) caso 1: notas de voz a texto');
await abre(1);
await panel(1).getByRole('button', { name: 'Usar la muestra' }).click();
await panel(1).locator('[data-prueba="texto"]').waitFor({ timeout: 180_000 });
resultados.casos.notas = { texto: await panel(1).locator('[data-prueba="texto"]').innerText(), metricas: await panel(1).locator('[data-prueba="resultado"]').innerText() };
await captura('02-notas-antes-despues', '#caso-1');

// (c) locucion: audio generado y duracion
}

if (paso('c')) {
console.log('c) caso 14: locucion');
await abre(14);
await panel(14).getByRole('button', { name: 'Generar la voz' }).click();
await panel(14).locator('[data-prueba="metricas-locucion"]').waitFor({ timeout: 180_000 });
resultados.casos.locucion = await panel(14).locator('[data-prueba="metricas-locucion"]').innerText();
await captura('03-locucion', '#caso-14');

// (d) call center: llamada a dos canales → turnos → insights con evidencia y score
}

if (paso('d')) {
console.log('d) caso 6: call center');
await abre(6);
await panel(6).getByRole('button', { name: 'Usar la muestra' }).click();
await panel(6).locator('[data-prueba="resultado-asesor"]').waitFor({ timeout: 600_000 });
resultados.casos.callCenter = {
  turnos: await panel(6).locator('[data-prueba="segmentos"]').innerText(),
  insights: await panel(6).locator('[data-prueba="insights"]').innerText(),
  desglose: await panel(6).locator('[data-prueba="desglose"]').innerText(),
  huecos: (await panel(6).locator('[data-prueba="huecos"]').count()) ? await panel(6).locator('[data-prueba="huecos"]').innerText() : '(sin huecos)',
};
await captura('04-call-center', '#caso-6');

// (e) puerta humana con razon, y la vista previa sin ejecutar
}

if (paso('e')) {
console.log('e) casos 11 y 4: puerta humana y vista previa');
await abre(11);
resultados.casos.puerta = await panel(11).innerText();
await captura('05-puerta-humana', '#caso-11');
await abre(4);
resultados.casos.vistaPrevia = await panel(4).locator('[data-prueba="vista-previa"]').innerText();
await captura('06-vista-previa-sin-ejecutar', '#caso-4');

// (f) veredicto guardado y el informe exportado
}

if (paso('f')) {
console.log('f) veredicto e informe');
await abre(1);
const veredicto = pagina.locator('[data-prueba="veredicto-1"]');
await veredicto.getByRole('button', { name: 'Funcionó', exact: true }).click();
await veredicto.getByPlaceholder('Una nota (qué viste, qué falló)').fill('Muestra sintética transcrita completa; latencia bajo un segundo.');
await veredicto.getByRole('button', { name: 'Guardar' }).click();
await veredicto.getByText('Veredicto guardado en esta computadora.').waitFor({ timeout: 20_000 });
await captura('07-veredicto-guardado', '#caso-1 [data-prueba="veredicto-1"]');
const informe = await contexto.request.get(`${URL_BASE}/api/laboratorio/veredictos?formato=md`, { headers: { authorization: `Bearer ${token}` } });
writeFileSync(join(SALIDA, 'informe.md'), await informe.text(), 'utf8');
await abre();
await captura('08-cabecera-informe');
resultados.casos.informe = { estado: informe.status(), bytes: (await informe.body()).length };

// (g) extra: el microfono (falso, con audio real de la voz sintetica) en manos libres
}

if (paso('g')) {
console.log('g) caso 17: microfono');
try {
  await abre(17);
  await panel(17).getByRole('button', { name: 'Grabar con el micrófono' }).click();
  await pagina.waitForTimeout(7_000);
  await panel(17).getByRole('button', { name: 'Terminar grabación' }).click();
  await panel(17).locator('[data-prueba="texto"]').waitFor({ timeout: 180_000 });
  resultados.casos.microfono = await panel(17).locator('[data-prueba="texto"]').innerText();
  await captura('09-microfono-manos-libres', '#caso-17');
} catch (e) {
  resultados.casos.microfono = `no se pudo: ${String(e).slice(0, 200)}`;
}
}


// (h) WER medido en el laboratorio con texto de referencia, y veredicto con metricas → informe con WER
if (paso('h')) {
console.log('h) caso 1: WER con referencia, veredicto con metricas e informe');
await abre(1);
await panel(1).getByRole('button', { name: 'Usar la muestra' }).click();
await panel(1).locator('[data-prueba="texto"]').waitFor({ timeout: 180_000 });
await panel(1).locator('summary', { hasText: 'Medir la precisión' }).click();
await panel(1).getByRole('button', { name: 'usar el texto de la muestra como referencia' }).click();
await panel(1).locator('[data-prueba="wer"]').waitFor({ timeout: 10_000 });
resultados.casos.wer = await panel(1).locator('[data-prueba="wer"]').innerText();
await captura('10-wer-con-referencia', '#caso-1');
const v1 = pagina.locator('[data-prueba="veredicto-1"]');
await v1.getByRole('button', { name: 'Funcionó', exact: true }).click();
await v1.getByPlaceholder('Una nota (qué viste, qué falló)').fill('WER medido contra el texto de la muestra.');
await v1.getByRole('button', { name: 'Guardar' }).click();
await v1.getByText('Veredicto guardado en esta computadora.').waitFor({ timeout: 20_000 });
const informe2 = await contexto.request.get(`${URL_BASE}/api/laboratorio/veredictos?formato=md`, { headers: { authorization: `Bearer ${token}` } });
const md = await informe2.text();
writeFileSync(join(SALIDA, 'informe.md'), md, 'utf8');
resultados.casos.informeWer = md.split('\n').filter((l) => /^\| 1 \|/.test(l))[0] ?? '(sin fila)';
await captura('11-veredicto-con-metricas', '#caso-1 [data-prueba="veredicto-1"]');
}

// (i) datos personales: anadir un termino, corregir un dictado del historial, aceptar un candidato
if (paso('i')) {
console.log('i) tus datos: diccionario, snippets e historial');
await abre();
await pagina.locator('[data-prueba="tus-datos"] summary').click();
await pagina.locator('[data-prueba="datos-personales"] [data-prueba="diccionario"]').waitFor({ timeout: 20_000 });
const dic = pagina.locator('[data-prueba="diccionario"]');
await dic.getByPlaceholder('Nuevo término').fill('Aceros del Norte');
await dic.getByRole('button', { name: 'Añadir' }).click();
await dic.getByText('Aceros del Norte', { exact: true }).waitFor({ timeout: 15_000 });
const sn = pagina.locator('[data-prueba="snippets"]');
await sn.getByPlaceholder('Disparador: mi correo').fill('mi firma');
await sn.getByPlaceholder('Expansión: ana@ejemplo.mx').fill('Ana, Soluciones Norte');
await sn.getByRole('button', { name: 'Añadir' }).click();
await sn.getByText('«mi firma»').waitFor({ timeout: 15_000 });
const hist = pagina.locator('[data-prueba="historial"]');
const primero = hist.locator('li').first();
await primero.getByRole('button', { name: 'corregir' }).click();
const area = primero.locator('textarea');
await area.fill((await area.inputValue()) + ' Cotizapp');
await primero.getByRole('button', { name: 'Guardar corrección' }).click();
await hist.locator('[data-prueba="candidatos"]').waitFor({ timeout: 15_000 });
resultados.casos.datos = { candidatos: await hist.locator('[data-prueba="candidatos"]').innerText() };
await hist.locator('[data-prueba="candidatos"] button').first().click();
await pagina.waitForTimeout(1500);
await captura('12-datos-personales', '[data-prueba="tus-datos"]');
}

// (j) acta exportada de una reunion a dos voces
if (paso('j')) {
console.log('j) caso 9: reunion grupal (una pista, dos voces) y acta exportada');
await abre(9);
await panel(9).getByRole('button', { name: 'Usar la muestra' }).click();
await panel(9).locator('[data-prueba="resultado-asesor"]').waitFor({ timeout: 600_000 });
const [descarga] = await Promise.all([pagina.waitForEvent('download'), panel(9).locator('[data-prueba="descargar-acta"]').click()]);
const rutaActa = join(SALIDA, 'acta.md');
await descarga.saveAs(rutaActa);
resultados.casos.acta = { archivo: descarga.suggestedFilename(), lineas: readFileSync(rutaActa, 'utf8').split('\n').length, turnos: await panel(9).locator('[data-prueba="segmentos"]').innerText() };
await captura('13-reunion-y-acta', '#caso-9');
}

// (k) caso 10: competencias con rubrica por franjas, muletillas «no medible» y aviso de menores
if (paso('k')) {
console.log('k) caso 10: rubrica orientativa y aviso de menores');
await abre(10);
await panel(10).getByRole('button', { name: 'Usar la muestra' }).click();
await panel(10).locator('[data-prueba="rubrica"]').waitFor({ timeout: 300_000 });
resultados.casos.competencias = { rubrica: JSON.parse((await panel(10).locator('[data-prueba="rubrica"]').getAttribute('data-json')) ?? 'null'), metricas: await panel(10).locator('[data-prueba="metricas"]').innerText(), avisoMenores: (await panel(10).innerText()).includes('menores') };
await captura('12-competencias-rubrica', '#caso-10');
}

writeFileSync(join(SALIDA, 'resultados.json'), JSON.stringify(resultados, null, 2), 'utf8');
await navegador.close();
console.log(`listo: ${SALIDA}/resultados.json · errores de pagina: ${resultados.errores.length} · avisos de consola: ${resultados.consola.length}`);
