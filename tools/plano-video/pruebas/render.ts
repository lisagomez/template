/**
 * El render aislado (spec 016, fase 6), sin navegador: un programa falso ocupa el lugar del CLI de HyperFrames para
 * probar lo que el render garantiza por su cuenta. El entorno no hereda nada (ninguna llave); el navegador se comprueba
 * por su huella; un render que se pasa de tiempo se corta con todo su espacio de procesos y no deja video; y desde dentro
 * no se llega a la red: un servidor testigo en la máquina no recibe nada.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { comandoAislado, compruebaNavegador, entornoDelRender, rinde, sha256DeArchivo, TIEMPO_MAXIMO_MS, tiempoDelRender, type NavegadorFijado } from '../dist/index.js';
import { temporal } from './_ayuda.ts';

/** Un navegador falso con su `navegador.json`: lo que se comprueba es la huella, no el programa. */
async function navegadorFalso(): Promise<{ fijado: NavegadorFijado; raiz: string }> {
  const raiz = temporal();
  writeFileSync(join(raiz, 'chrome'), 'no soy chrome');
  return { raiz, fijado: { nota: '', version: '1.2.3.4', plataforma: 'prueba', archivo: 'chrome', huella: await sha256DeArchivo(join(raiz, 'chrome')) } };
}

/** Un CLI falso: recibe `render -o <salida> …` como el de verdad y hace lo que diga `cuerpo`. */
function cliFalso(cuerpo: string): string {
  const dir = temporal();
  const ruta = join(dir, 'cli.mjs');
  writeFileSync(ruta, `const salida = process.argv[process.argv.indexOf('-o') + 1];\n${cuerpo}\n`);
  return ruta;
}

test('el entorno del render no hereda nada del proceso: ninguna llave, y telemetría, actualizaciones y .env apagados', () => {
  process.env.OPENROUTER_API_KEY = 'sk-canario';
  process.env.HEYGEN_API_KEY = 'canario';
  const e = entornoDelRender('/tmp/casa', '/ruta/chrome');
  assert.ok(!Object.values(e).some((v) => v.includes('canario')));
  assert.ok(!Object.keys(e).some((k) => /KEY|TOKEN|SECRET|PASSWORD|SUPABASE|OPENROUTER|HEYGEN|GEMINI|ELEVENLABS|AWS|GOOGLE/.test(k)), JSON.stringify(Object.keys(e)));
  for (const k of ['HYPERFRAMES_NO_TELEMETRY', 'DO_NOT_TRACK', 'HYPERFRAMES_NO_UPDATE_CHECK', 'HYPERFRAMES_NO_CAPTURE_DOTENV']) assert.equal(e[k], '1', k);
  assert.equal(e.HYPERFRAMES_BROWSER_PATH, '/ruta/chrome');
  const c = comandoAislado(['node', 'cli.mjs']);
  assert.equal(c.programa, 'unshare');
  assert.deepEqual(c.args.slice(0, 4), ['-rn', '--pid', '--fork', '--kill-child']);
  assert.ok(c.args.includes('ip link set lo up && exec "$@"'));
});

test('el navegador se comprueba por su huella: sin él o con otro, no se rinde', async () => {
  const n = await navegadorFalso();
  assert.equal((await compruebaNavegador(n.fijado, n.raiz)).ok, true);
  const otro = await compruebaNavegador({ ...n.fijado, huella: `sha256:${'0'.repeat(64)}` }, n.raiz);
  assert.ok(!otro.ok && /no es el fijado/.test(otro.motivo));
  const falta = await compruebaNavegador({ ...n.fijado, archivo: 'no-existe' }, n.raiz);
  assert.ok(!falta.ok && /falta el navegador/.test(falta.motivo));
  const r = await rinde({ proyecto: temporal(), salida: join(temporal(), 'v.mp4'), tiempoMaximoMs: 5000, cli: cliFalso('process.exit(0)'), navegador: { fijado: { ...n.fijado, huella: `sha256:${'0'.repeat(64)}` }, raiz: n.raiz } });
  assert.ok(!r.ok && /no es el fijado/.test(r.motivo));
});

test('el tiempo de un render no pasa del máximo firmado (180 s): se puede pedir menos, nunca más', () => {
  assert.equal(TIEMPO_MAXIMO_MS, 180_000);
  assert.equal(tiempoDelRender(), 180_000);
  assert.equal(tiempoDelRender(5000), 5000);
  assert.equal(tiempoDelRender(10 * 60_000), 180_000);
});

test('un render que se pasa de tiempo se corta entero y no deja video; uno que falla dice por qué', async () => {
  const n = await navegadorFalso();
  const salida = join(temporal(), 'v.mp4');
  const inicio = Date.now();
  const r = await rinde({
    proyecto: temporal(), salida, tiempoMaximoMs: 800, navegador: n,
    cli: cliFalso("import { writeFileSync } from 'node:fs'; import { spawn } from 'node:child_process';\nwriteFileSync(salida, 'a medias'); spawn('sleep', ['30'], { detached: true, stdio: 'ignore' }); setTimeout(() => {}, 60000);"),
  });
  assert.ok(!r.ok && /se cortó/.test(r.motivo), JSON.stringify(r));
  assert.ok(Date.now() - inicio < 5000, 'se cortó a tiempo');
  assert.equal(existsSync(salida), false, 'no queda un video a medias');
  const mal = await rinde({ proyecto: temporal(), salida: join(temporal(), 'v.mp4'), tiempoMaximoMs: 5000, navegador: n, cli: cliFalso("console.error('Lint: 1 error(s) — missing thing'); process.exit(1);") });
  assert.ok(!mal.ok && /falló.*missing thing/.test(mal.motivo), JSON.stringify(mal));
  const bien = await rinde({ proyecto: temporal(), salida: join(temporal(), 'v.mp4'), tiempoMaximoMs: 5000, navegador: n, cli: cliFalso("import { writeFileSync } from 'node:fs'; writeFileSync(salida, 'video');") });
  assert.ok(bien.ok && readFileSync(bien.archivo, 'utf8') === 'video');
  assert.equal(existsSync(join(dirname(bien.archivo), '.casa-render')), false, 'la casa del render no se queda junto al video');
});

test('desde dentro del render no se llega a la red: el servidor testigo de la máquina no recibe nada', async () => {
  const ip = Object.values(networkInterfaces()).flat().find((x) => x && x.family === 'IPv4' && !x.internal)?.address ?? '127.0.0.1';
  let pedidos = 0;
  const testigo = createServer((_q, s) => { pedidos += 1; s.end('ok'); });
  await new Promise<void>((ok) => { testigo.listen(0, '0.0.0.0', ok); });
  const puerto = (testigo.address() as AddressInfo).port;
  const intenta = `try { await fetch('http://${ip}:${puerto}/telemetria', { signal: AbortSignal.timeout(2000) }); console.error('LLEGÓ'); process.exit(3); } catch (e) { console.error('sin red: ' + (e.cause?.code ?? e.name)); process.exit(4); }`;
  try {
    const fuera = await fetch(`http://${ip}:${puerto}/control`);
    assert.equal(fuera.status, 200, 'el testigo sí se alcanza desde fuera del aislamiento');
    assert.equal(pedidos, 1);
    const r = await rinde({ proyecto: temporal(), salida: join(temporal(), 'v.mp4'), tiempoMaximoMs: 10000, navegador: await navegadorFalso(), cli: cliFalso(intenta) });
    assert.ok(!r.ok && /sin red/.test(r.motivo), JSON.stringify(r));
    assert.equal(pedidos, 1, 'desde dentro no llegó nada');
  } finally { await new Promise<void>((ok) => { testigo.close(() => { ok(); }); }); }
});
