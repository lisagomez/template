/**
 * El medidor: lo que el Supervisor no puede juzgar sin un navegador. Sirve el paquete en 127.0.0.1 y
 * lo abre en Chromium, a 360×640 y a 1280×800. Si algo sale del paquete, se apunta.
 *
 * La proporción de color se mide con el mismo módulo que `scripts/marca/capturas.mjs`, pantalla por
 * pantalla, recorriendo toda la página. LCP y CLS van con móvil simulado (CPU 4× y red lenta):
 * es laboratorio, no campo.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { proporcionColor } from '../../../scripts/marca/proporcion-color.mjs';
import type { Medicion, MedicionVista, Medir } from '../dist/chequeos/lector.js';
import type { ReglaDura } from '../dist/contratos.js';

const TIPOS: Readonly<Record<string, string>> = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

/** Sirve una carpeta. Una ruta que escapa no existe. */
export function sirveCarpeta(raiz: string, puerto = 0): Promise<{ url: string; cierra: () => Promise<void> }> {
  const servidor: Server = createServer((req, res) => {
    const limpio = normalize(decodeURIComponent((req.url ?? '/').split('?')[0]!)).replace(/^(\.\.[/\\])+/, '');
    let ruta = join(raiz, limpio);
    if (existsSync(ruta) && statSync(ruta).isDirectory()) ruta = join(ruta, 'index.html');
    if (!existsSync(ruta)) { res.statusCode = 404; res.end('no encontrado'); return; }
    res.setHeader('content-type', TIPOS[extname(ruta)] ?? 'application/octet-stream');
    createReadStream(ruta).pipe(res);
  });
  return new Promise((ok) => {
    servidor.listen(puerto, '127.0.0.1', () => {
      const p = (servidor.address() as { port: number }).port;
      ok({ url: `http://127.0.0.1:${p}/`, cierra: () => new Promise((fin) => { servidor.close(() => { fin(); }); servidor.closeAllConnections(); }) });
    });
  });
}

/**
 * Corre en la página: lo que se mide del DOM ya pintado. El desborde se compara contra el ancho pedido
 * y no contra `innerWidth`: en móvil Chrome ensancha el viewport hasta el contenido, y esa comparación
 * nunca daba rojo. Lo cazó una siembra con navegador real.
 */
function medidasDelDom(ancho: number) {
  const rgb = (c: string) => (c.match(/[\d.]+/g) ?? ['0', '0', '0', '0']).map(Number);
  const lum = (c: number[]) => {
    const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!);
  };
  const fondoDe = (e: Element | null): number[] => {
    for (let x = e; x; x = x.parentElement) {
      const c = rgb(getComputedStyle(x).backgroundColor);
      if (c.length < 4 || c[3]! > 0.99) return c;
    }
    return [255, 255, 255];
  };
  const visible = (e: Element) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0 && r.width > 1 && r.height > 1 && r.right > 0; };
  const bajo: { texto: string; razon: number; minimo: number }[] = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.textContent?.trim();
    const e = n.parentElement;
    if (!t || !e || !visible(e)) continue;
    const s = getComputedStyle(e);
    const px = parseFloat(s.fontSize);
    const minimo = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
    const [a, b] = [lum(rgb(s.color)), lum(fondoDe(e))];
    const razon = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (razon < minimo) bajo.push({ texto: t.slice(0, 80), razon, minimo });
  }
  const cta = document.querySelector('[data-accion="principal"]');
  const area = innerWidth * innerHeight;
  const cubre = [...document.querySelectorAll('body *')].filter((e) => {
    const s = getComputedStyle(e);
    if (!visible(e)) return false;
    const r = e.getBoundingClientRect();
    return e.matches('dialog[open]') || ((s.position === 'fixed' || s.position === 'sticky') && (r.width * r.height) / area > 0.25);
  }).map((e) => `<${e.tagName.toLowerCase()} class="${e.getAttribute('class') ?? ''}">`);
  const chicos = [...document.querySelectorAll('a,button,input')].filter((e) => visible(e) && !e.classList.contains('saltar') && e.getBoundingClientRect().height < 44).map((e) => `${e.tagName.toLowerCase()} «${(e.textContent ?? '').trim().slice(0, 40)}» de ${Math.round(e.getBoundingClientRect().height)} px`);
  return {
    desborde: document.documentElement.scrollWidth > ancho, ctaFondoPx: cta ? cta.getBoundingClientRect().bottom + scrollY : null,
    objetivosChicos: chicos, bajoContraste: bajo, cubreContenido: cubre, altoTotal: document.documentElement.scrollHeight,
  };
}

const MAX_PANTALLAS = 12;

async function proporciones(p: Page, lienzo: Page, reglas: readonly ReglaDura[], alto: number, total: number): Promise<{ por: Record<string, number>; pantallas: number }> {
  const bandas = reglas.filter((r): r is Extract<ReglaDura, { tipo: 'proporcion-color' }> => r.tipo === 'proporcion-color');
  const por: Record<string, number> = Object.fromEntries(bandas.map((b) => [b.texto, 0]));
  const pantallas = Math.min(MAX_PANTALLAS, Math.ceil(total / alto));
  for (let i = 0; i < pantallas; i += 1) {
    await p.evaluate((y) => { window.scrollTo({ top: y, behavior: 'instant' }); }, i * alto);
    const png = await p.screenshot();
    for (const b of bandas) por[b.texto] = Math.max(por[b.texto]!, 100 * await proporcionColor(lienzo, png, b));
  }
  return { por, pantallas };
}

async function vista(ctx: BrowserContext, url: string, lienzo: Page, reglas: readonly ReglaDura[], ancho: number, alto: number, externas: string[], errores: string[]): Promise<MedicionVista> {
  const p = await ctx.newPage();
  p.on('request', (r) => { if (!/^(https?:\/\/127\.0\.0\.1|data:|blob:|about:)/.test(r.url())) externas.push(r.url()); });
  p.on('pageerror', (e) => { errores.push(e.message); });
  p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  await p.goto(url, { waitUntil: 'load', timeout: 30_000 });
  await p.evaluate(() => document.fonts.ready.then(() => true));
  const { altoTotal, ...m } = await p.evaluate(medidasDelDom, ancho);
  const { por, pantallas } = await proporciones(p, lienzo, reglas, alto, altoTotal);
  await p.close();
  return { ancho, alto, ...m, proporciones: por, pantallas };
}

/** LCP y CLS con móvil simulado. */
async function vitales(b: Browser, url: string): Promise<{ lcpMs: number | null; cls: number | null }> {
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await p.addInitScript(() => {
    const g = globalThis as unknown as { __lcp: number | null; __cls: number };
    g.__lcp = null; g.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) g.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) g.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await p.goto(url, { waitUntil: 'load', timeout: 60_000 });
  await p.waitForTimeout(600);
  const r = await p.evaluate(() => { const g = globalThis as unknown as { __lcp: number | null; __cls: number }; return { lcpMs: g.__lcp, cls: g.__cls }; });
  await ctx.close();
  return r;
}

export interface Medidor { readonly medir: Medir; cierra(): Promise<void> }

export function creaMedidor(): Medidor {
  let navegador: Promise<Browser> | null = null;
  const hechas = new Map<string, Promise<Medicion>>();
  const abre = () => (navegador ??= chromium.launch());

  async function mide(raiz: string, reglas: readonly ReglaDura[]): Promise<Medicion> {
    const b = await abre();
    const s = await sirveCarpeta(join(raiz, 'sitio'));
    const externas: string[] = [];
    const errores: string[] = [];
    const lienzoCtx = await b.newContext();
    const lienzo = await lienzoCtx.newPage();
    try {
      const movilCtx = await b.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
      const movil = await vista(movilCtx, s.url, lienzo, reglas, 360, 640, externas, errores);
      await movilCtx.close();
      const escCtx = await b.newContext({ viewport: { width: 1280, height: 800 } });
      const escritorio = await vista(escCtx, s.url, lienzo, reglas, 1280, 800, externas, errores);
      await escCtx.close();
      return { movil, escritorio, externas: [...new Set(externas)], errores: [...new Set(errores)], ...(await vitales(b, s.url)) };
    } finally {
      await lienzoCtx.close();
      await s.cierra();
    }
  }

  return {
    medir(raiz, reglas) {
      let m = hechas.get(raiz);
      if (!m) { m = mide(raiz, reglas); hechas.set(raiz, m); m.catch(() => { hechas.delete(raiz); }); }
      return m;
    },
    async cierra() { if (navegador) await (await navegador).close(); },
  };
}

/** Capturas de una página entera, en móvil y escritorio. */
export async function capturaPagina(url: string, destinoSinExtension: string, b?: Browser): Promise<void> {
  const nav = b ?? (await chromium.launch());
  for (const [nombre, o] of [['movil', { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ['escritorio', { viewport: { width: 1280, height: 800 } }]] as const) {
    const ctx = await nav.newContext(o);
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready.then(() => true));
    await p.screenshot({ path: `${destinoSinExtension}-${nombre}.png`, fullPage: true });
    await ctx.close();
  }
  if (!b) await nav.close();
}
