/**
 * El adaptador de Cloudflare contra lo que documenta su API REST (docs ai-gateway/usage/rest-api y la página
 * de `bytedance/seedance-1-pro-fast`, leídas el 2026-11-28), con un `fetch` falso: ninguna llamada sale.
 *  - la referencia (un modelo de terceros) va por `POST /ai/run` con `{model, input}`, y el video se trae de la
 *    URL de `result.video`;
 *  - los fotogramas (`@cf/`) siguen por `/ai/run/{modelo}`, la ruta verificada en TAR-8;
 *  - la llamada de video es síncrona y lleva su propio plazo, no el de 90 s de la red.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { FalloProveedor, creaRed, generadorWorkersAi, motorWorkersAi, type PeticionClip } from '../dist/index.js';
import { temporal } from './_ayuda.ts';

const VIDEO = Buffer.from('bytes del video');

/**
 * Un fetch que anota cada llamada; `demoraMs` retrasa la de `/ai/run` y respeta la señal de corte, como uno de verdad;
 * `descargaFalla` hace que las primeras N descargas del video respondan 403.
 */
function espia(o: { respuesta?: object; demoraMs?: number; descargaFalla?: number } = {}) {
  let fallas = o.descargaFalla ?? 0;
  const llamadas: { url: string; metodo: string; cuerpo: string; cab: Record<string, string> }[] = [];
  const f = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    llamadas.push({ url: u, metodo: init?.method ?? 'GET', cuerpo: String(init?.body ?? ''), cab: (init?.headers ?? {}) as Record<string, string> });
    if (/\/ai\/run/.test(u)) {
      if (o.demoraMs) {
        await new Promise<void>((ok, no) => {
          const t = setTimeout(ok, o.demoraMs);
          init?.signal?.addEventListener('abort', () => { clearTimeout(t); no(new Error('cortada por su plazo')); });
        });
      }
      return Response.json(o.respuesta ?? { state: 'Completed', result: { video: 'https://videos.ejemplo/clip.mp4' } }, { headers: { 'cf-aig-log-id': 'log-1' } });
    }
    if (u.includes('/ai-gateway/gateways/')) return Response.json({ result: { cost: 0.102960 } });
    if (fallas > 0) { fallas -= 1; return new Response('prohibido', { status: 403 }); }
    return new Response(VIDEO, { headers: { 'content-type': 'video/mp4' } });
  }) as typeof fetch;
  return { f, llamadas };
}

function peticion(dir: string): PeticionClip {
  const fotograma = join(dir, 'e01-h.png');
  writeFileSync(fotograma, 'png de prueba');
  return {
    taskId: 't-1', intento: 1, toma: { escena: 'e01', formato: 'h', motor: 'referencia' } as PeticionClip['toma'], prompt: 'una taza de té', fotograma: { ruta: fotograma, sha256: 'sha256:x' },
    ancho: 1280, alto: 720, duracionS: 5, semilla: 7, parametros: { resolution: '720p', duration: 5 },
  };
}

const motor = (f: typeof fetch, extra: { plazoRedMs?: number; plazoVideoMs?: number } = {}) => motorWorkersAi({
  red: creaRed({ gasto: true, fetch: f, ...(extra.plazoRedMs ? { plazoMs: extra.plazoRedMs } : {}) }), cuenta: 'cuenta', gateway: 'banco-video', llave: () => 'llave',
  id: 'referencia', modelo: 'bytedance/seedance-1-pro-fast', aceptaFotograma: true, pausaDescargaMs: 1, ...(extra.plazoVideoMs ? { plazoVideoMs: extra.plazoVideoMs } : {}),
});

test('la referencia va por POST /ai/run con {model, input}, por el gateway y sin guardar el cuerpo; el video se trae de su URL', async () => {
  const dir = temporal('banco-cf-');
  const { f, llamadas } = espia();
  const r = await motor(f).genera(peticion(dir), join(dir, 'clip.mp4'));
  const run = llamadas[0]!;
  assert.equal(new URL(run.url).pathname, '/client/v4/accounts/cuenta/ai/run');
  const cuerpo = JSON.parse(run.cuerpo) as { model: string; input: Record<string, unknown> };
  assert.equal(cuerpo.model, 'bytedance/seedance-1-pro-fast');
  assert.deepEqual(Object.keys(cuerpo.input).sort(), ['duration', 'image', 'prompt', 'resolution', 'seed']);
  assert.equal(cuerpo.input.duration, 5);
  assert.match(String(cuerpo.input.image), /^data:image\/png;base64,/);
  assert.equal(run.cab['cf-aig-gateway-id'], 'banco-video');
  assert.equal(run.cab['cf-aig-collect-log-payload'], 'false');
  assert.equal(llamadas.at(-1)!.url, 'https://videos.ejemplo/clip.mp4');
  assert.deepEqual(readFileSync(join(dir, 'clip.mp4')), VIDEO);
  assert.deepEqual([r.refOrigen, r.costo.usd, r.costo.origen], ['log-1', 0.10296, 'registro_pasarela']);
});

test('siembra: un video que no llegó a «Completed» es un fallo del proveedor, con su costo', async () => {
  const dir = temporal('banco-cf-');
  const { f } = espia({ respuesta: { state: 'Failed', result: {} } });
  await assert.rejects(motor(f).genera(peticion(dir), join(dir, 'clip.mp4')), (e: Error) => e instanceof FalloProveedor && /state: Failed/.test(e.message) && e.costo.usd === 0.10296);
});

test('la llamada de video espera con su plazo, no con el de la red: un video pagado no se corta a los 90 s', async () => {
  const dir = temporal('banco-cf-');
  const { f } = espia({ demoraMs: 300 });
  const r = await motor(f, { plazoRedMs: 100, plazoVideoMs: 2000 }).genera(peticion(dir), join(dir, 'clip.mp4'));
  assert.equal(r.refOrigen, 'log-1', 'con la red a 100 ms y el video a 2 s, una respuesta de 300 ms llega');
});

test('los fotogramas (@cf/) siguen por /ai/run/{modelo}, la ruta verificada en TAR-8, con la entrada como cuerpo', async () => {
  const dir = temporal('banco-cf-');
  const llamadas: { url: string; cuerpo: string }[] = [];
  const f = (async (url: string | URL | Request, init?: RequestInit) => {
    llamadas.push({ url: String(url), cuerpo: String(init?.body ?? '') });
    if (String(url).includes('/ai-gateway/')) return Response.json({ result: { cost: 0.03 } });
    return Response.json({ success: true, result: { image: Buffer.from('png').toString('base64') } }, { headers: { 'cf-aig-log-id': 'log-2' } });
  }) as typeof fetch;
  const g = generadorWorkersAi({ red: creaRed({ gasto: true, fetch: f }), cuenta: 'cuenta', gateway: 'banco-video', llave: () => 'llave', modelo: '@cf/leonardo/lucid-origin' });
  await g.genera({ escena: 'e01', formato: 'h', prompt: 'p', ancho: 1280, alto: 720, semilla: 1 }, join(dir, 'f.png'));
  assert.equal(new URL(llamadas[0]!.url).pathname, '/client/v4/accounts/cuenta/ai/run/@cf/leonardo/lucid-origin');
  assert.deepEqual(Object.keys(JSON.parse(llamadas[0]!.cuerpo) as object).sort(), ['height', 'prompt', 'seed', 'width']);
});

test('la URL del video se encuentra también dentro del sobre de Cloudflare ({success, result: {state, result: {video}}})', async () => {
  const dir = temporal('banco-cf-');
  const { f, llamadas } = espia({ respuesta: { success: true, errors: [], result: { state: 'Completed', result: { video: 'https://videos.ejemplo/envuelto.mp4' } } } });
  await motor(f).genera(peticion(dir), join(dir, 'clip.mp4'));
  assert.equal(llamadas.at(-1)!.url, 'https://videos.ejemplo/envuelto.mp4');
  assert.deepEqual(readFileSync(join(dir, 'clip.mp4')), VIDEO);
  const { f: f2 } = espia({ respuesta: { success: true, result: { state: 'Failed', result: {} } } });
  await assert.rejects(motor(f2).genera(peticion(dir), join(dir, 'clip2.mp4')), /state: Failed/, 'el estado también se lee dentro del sobre');
});

test('siembra: una respuesta sin video dice su forma (claves y tipos), nunca sus valores', async () => {
  const dir = temporal('banco-cf-');
  const { f } = espia({ respuesta: { success: true, result: { output: { media: 'https://secreto.ejemplo/firmado?token=abc' } } } });
  await assert.rejects(motor(f).genera(peticion(dir), join(dir, 'clip.mp4')), (e: Error) => /no trae el video \(forma \{success:boolean,result:\{output:\{media:string\}\}\}\)/.test(e.message) && !e.message.includes('secreto.ejemplo'));
  assert.ok(existsSync(join(dir, 'clip.mp4.respuesta.json')), 'la respuesta pagada quedó guardada');
});

test('una descarga que falla se reintenta: a la tercera llega el video, y la respuesta dice su forma', async () => {
  const dir = temporal('banco-cf-');
  const { f, llamadas } = espia({ descargaFalla: 2 });
  const r = await motor(f).genera(peticion(dir), join(dir, 'clip.mp4'));
  assert.equal(llamadas.filter((l) => l.url === 'https://videos.ejemplo/clip.mp4').length, 3);
  assert.deepEqual(readFileSync(join(dir, 'clip.mp4')), VIDEO);
  assert.equal(r.formaRespuesta, '{state:string,result:{video:string}}', 'la forma, sin valores, queda como evidencia');
  assert.equal(existsSync(join(dir, 'clip.mp4.respuesta.json')), false, 'con el video aquí, la respuesta no se guarda');
});

test('siembra: si la descarga no llega, el error dice código y dominio (no la ruta ni la firma) y la respuesta se guarda 0600', async () => {
  const dir = temporal('banco-cf-');
  const url = 'https://videos.ejemplo/firmado/clip.mp4?firma=secreta';
  const { f } = espia({ respuesta: { state: 'Completed', result: { video: url } }, descargaFalla: 9 });
  await assert.rejects(motor(f).genera(peticion(dir), join(dir, 'clip.mp4')), (e: Error) =>
    e instanceof FalloProveedor && /la descarga desde videos\.ejemplo falló 3 veces \(la última: HTTP 403\)/.test(e.message) && !e.message.includes('firma') && e.costo.usd === 0.10296);
  const guardada = join(dir, 'clip.mp4.respuesta.json');
  assert.equal(statSync(guardada).mode & 0o777, 0o600);
  assert.equal((JSON.parse(readFileSync(guardada, 'utf8')) as { cuerpo: { result: { video: string } } }).cuerpo.result.video, url, 'con ella se baja después sin volver a pagar');
});
