/**
 * Renderizador: Chromium sin ventana (Playwright, fijado en la raíz) dibuja cada cuadro con el motor por código y
 * ffmpeg lo codifica. Varios tramos en paralelo, unidos sin recodificar. La página no tiene red: solo se le sirven
 * el motor, las fuentes (con su archivo) y las imágenes registradas; cualquier otra petición se aborta.
 */
import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, extname } from 'node:path';
import type { Composicion } from '../tipos.js';
import { exige } from './archivos.js';

export interface MarcaMotor {
  readonly laminas: Record<string, Record<string, string>>;
  readonly fuentes: Record<string, { familia: string; archivo: string; peso: number }>;
  readonly sello: string;
}

export interface Lienzo {
  readonly comp: Composicion;
  readonly marca: MarcaMotor;
  readonly raizRepo: string;
  readonly carpetaMotor: string;
  readonly imagenes: Readonly<Record<string, string>>;
}

const TIPOS: Record<string, string> = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };
const ORIGEN = 'http://motor.local';

/** Lo que la página puede pedir: nada fuera de esta lista. */
function rutasServidas(l: Lienzo): Map<string, string> {
  const m = new Map<string, string>();
  for (const f of ['pagina.html', 'motor.js', 'base.js', 'materia.js', 'planos-texto.js', 'planos-datos.js']) m.set(`/${f}`, join(l.carpetaMotor, f));
  Object.entries(l.marca.fuentes).forEach(([k, f]) => m.set(`/fuente/${k}${extname(f.archivo)}`, join(l.raizRepo, f.archivo)));
  Object.entries(l.imagenes).forEach(([id, ruta]) => m.set(`/imagen/${id}${extname(ruta)}`, ruta));
  return m;
}

function compParaPagina(l: Lienzo): unknown {
  const fuentes = Object.fromEntries(Object.entries(l.marca.fuentes).map(([k, f]) => [k, { familia: f.familia, peso: f.peso, url: `${ORIGEN}/fuente/${k}${extname(f.archivo)}` }]));
  const imagenes = Object.fromEntries(Object.entries(l.imagenes).map(([id, ruta]) => [id, `${ORIGEN}/imagen/${id}${extname(ruta)}`]));
  return { ...l.comp, marca: { laminas: l.marca.laminas, sello: l.marca.sello, fuentes }, imagenes };
}

type Pagina = import('playwright').Page;

async function abrePagina(navegador: import('playwright').Browser, l: Lienzo): Promise<Pagina> {
  const p = await navegador.newPage({ viewport: { width: l.comp.ancho, height: l.comp.alto }, deviceScaleFactor: 1 });
  const servidas = rutasServidas(l);
  await p.route('**/*', async (r) => {
    const u = new URL(r.request().url());
    const archivo = u.origin === ORIGEN ? servidas.get(u.pathname) : undefined;
    if (!archivo) return r.abort();
    await r.fulfill({ body: await readFile(archivo), contentType: TIPOS[extname(archivo)] ?? 'application/octet-stream' });
  });
  await p.goto(`${ORIGEN}/pagina.html`);
  await p.waitForFunction(() => (window as unknown as { motorListo?: boolean }).motorListo === true);
  await p.evaluate((c) => (window as unknown as { motor: { prepara(c: unknown): Promise<unknown> } }).motor.prepara(c), compParaPagina(l));
  return p;
}

async function capturaJpeg(p: Pagina, cdp: import('playwright').CDPSession, t: number): Promise<Buffer> {
  await p.evaluate((x) => (window as unknown as { motor: { dibuja(t: number): string } }).motor.dibuja(x), t);
  const r = (await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true })) as { data: string };
  return Buffer.from(r.data, 'base64');
}

const X264 = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-x264-params', 'keyint=60:min-keyint=60:scenecut=0', '-threads', '2'];

async function rindeTramo(navegador: import('playwright').Browser, l: Lienzo, a: number, b: number, salida: string, alCuadro: () => void): Promise<void> {
  const p = await abrePagina(navegador, l);
  const cdp = await p.context().newCDPSession(p);
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', ...X264, '-an', salida]);
  let err = '';
  ff.stderr.on('data', (d: Buffer) => { err += d.toString(); });
  const cerrado = new Promise<number>((ok) => ff.on('close', (c) => ok(c ?? -1)));
  for (let i = a; i < b; i++) {
    const jpg = await capturaJpeg(p, cdp, i / l.comp.fps);
    if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
    alCuadro();
  }
  ff.stdin.end();
  if ((await cerrado) !== 0) throw new Error(`ffmpeg del tramo ${a}-${b}: ${err.slice(-400)}`);
  await p.close();
}

export interface ResultadoRender { readonly cuadros: number; readonly ms: number; readonly tramos: number }

/** Rinde el video entero (sin audio) en `trabajadores` tramos paralelos y los une sin recodificar. */
export async function rindeVideo(l: Lienzo, salida: string, trabajadores = 4, alAvanzar?: (hechos: number, total: number) => void, tmp = `${salida}.tramos`): Promise<ResultadoRender> {
  const { chromium } = await import('playwright');
  const t0 = Date.now();
  const total = Math.round(l.comp.duracion * l.comp.fps);
  await mkdir(tmp, { recursive: true });
  const navegador = await chromium.launch({ args: ['--disable-gpu', '--force-color-profile=srgb', '--hide-scrollbars', '--font-render-hinting=none'] });
  let hechos = 0;
  try {
    const n = Math.max(1, Math.min(trabajadores, Math.ceil(total / 300)));
    const cortes = Array.from({ length: n + 1 }, (_, k) => Math.round((total * k) / n));
    const nombres = cortes.slice(0, -1).map((_, k) => join(tmp, `tramo-${String(k).padStart(2, '0')}.mp4`));
    await Promise.all(nombres.map((nom, k) => rindeTramo(navegador, l, cortes[k]!, cortes[k + 1]!, nom, () => { hechos++; if (hechos % 150 === 0) alAvanzar?.(hechos, total); })));
    await writeFile(join(tmp, 'lista.txt'), nombres.map((x) => `file '${x}'`).join('\n'));
    await exige('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(tmp, 'lista.txt'), '-c', 'copy', salida]);
    return { cuadros: total, ms: Date.now() - t0, tramos: n };
  } finally {
    await navegador.close();
  }
}

/** Un cuadro suelto a PNG (miniatura, cuadros grandes de la evidencia). */
export async function rindeCuadros(l: Lienzo, instantes: readonly number[], salidas: readonly string[]): Promise<void> {
  const { chromium } = await import('playwright');
  const navegador = await chromium.launch({ args: ['--disable-gpu', '--force-color-profile=srgb', '--hide-scrollbars'] });
  try {
    const p = await abrePagina(navegador, l);
    for (const [i, t] of instantes.entries()) {
      await p.evaluate((x) => (window as unknown as { motor: { dibuja(t: number): string } }).motor.dibuja(x), t);
      await p.screenshot({ path: salidas[i]!, type: 'png' });
    }
  } finally { await navegador.close(); }
}
