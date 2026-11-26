/**
 * L19, se ve de verdad: cada página servida en local, con su estilo, su captura y su costo, y sin
 * errores de consola. Navega de la madre a un nicho por sus propios enlaces. Deja capturas de la
 * galería, del caso sin marca y de «Espera tu clic».
 *
 * Uso: node evidencia/recorrido-galeria.ts [url de la galería]
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { rutas } from '../servicios/comun.ts';
import { guardaCaptura } from '../../../scripts/lib/captura.mjs';

interface Fila { inquilino: string; task_id: string; nicho: string | null; etapa: string; ruta: string; costoUsd: number; sinContexto: boolean }

const url = (process.argv[2] ?? 'http://127.0.0.1:4780/').replace(/\/$/, '');
const r = rutas();
const m = JSON.parse(readFileSync(join(r.salida, 'matriz.json'), 'utf8')) as { filas: Fila[] };
const b = await chromium.launch();
const errores: string[] = [];
let ok = 0;

const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
const p = await ctx.newPage();
p.on('pageerror', (e) => errores.push(e.message));
p.on('console', (c) => { if (c.type() === 'error') errores.push(`${p.url()}: ${c.text()}`); });
for (const f of m.filas) {
  const carpeta = f.sinContexto ? `${f.inquilino}-sin-contexto` : f.inquilino;
  const resp = await p.goto(`${url}/sitios/${carpeta}${f.ruta}`, { waitUntil: 'load' });
  const conEstilo = await p.evaluate(() => getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)');
  const captura = `${f.inquilino}--${f.nicho ?? 'madre'}--${f.etapa}${f.sinContexto ? '--sin-contexto' : ''}`;
  const capturas = ['movil', 'escritorio'].every((v) => existsSync(join(r.salida, 'capturas', `${captura}-${v}.webp`)));
  if (resp?.status() === 200 && conEstilo && capturas && f.costoUsd > 0) ok += 1;
  else errores.push(`${carpeta}${f.ruta}: HTTP ${resp?.status()}, estilo ${String(conEstilo)}, capturas ${String(capturas)}, costo ${f.costoUsd}`);
}
console.log(`Páginas servidas con estilo, captura móvil y escritorio, y costo: ${ok} de ${m.filas.length}.`);

await p.goto(`${url}/sitios/turno-25/`);
await p.click('.tarjeta-nicho >> nth=0');
await p.waitForLoadState('load');
const h1 = await p.textContent('h1');
await p.click('.pie__nav a >> nth=0');
await p.waitForLoadState('load');
console.log(`De la madre a un nicho por sus enlaces: «${h1?.slice(0, 60)}», y de ahí a un hermano: ${p.url().replace(url, '')}`);

const fila = m.filas.find((f) => f.inquilino === 'turno-25' && f.nicho === 'despachos-contables' && f.etapa === 'compara')!;
const dest = join(r.salida, 'capturas');
for (const [nombre, ancho, alto] of [['movil', 360, 640], ['escritorio', 1280, 800]] as const) {
  const c = await b.newContext({ viewport: { width: ancho, height: alto } });
  const q = await c.newPage();
  await q.goto(`${url}/`, { waitUntil: 'load' });
  await q.screenshot({ fullPage: false }).then((b) => guardaCaptura(b, join(dest, `galeria-indice-${nombre}.webp`)));
  await q.goto(`${url}/espera-marca`, { waitUntil: 'load' });
  await q.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(dest, `sin-marca-${nombre}.webp`)));
  await q.goto(`${url}/pagina/${fila.inquilino}/${fila.task_id}`, { waitUntil: 'load' });
  await q.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(dest, `espera-tu-clic-${nombre}.webp`)));
  await c.close();
}
console.log(`Errores de consola y de página: ${errores.length}`);
for (const e of errores.slice(0, 8)) console.log(`  ${e}`);
await b.close();
process.exit(errores.length ? 1 : 0);
