/**
 * Plantillas, de punta a punta en Chromium con la app y la galería encendidas (PRP-014 fase 7): «Nueva landing» →
 * «Desde una plantilla» (Turno 25 primero, la madre solo en Descubre) → el editor abre la anatomía de la etapa con el
 * diseño elegido y los textos POR CONFIRMAR → el Supervisor real la juzga y, con textos por escribir, no se aprueba →
 * escritos, se aprueba → la card aparece en el panel. Luego «Duplicar una página»: la copia sale igual byte por byte y
 * sin aprobar. Al final borra lo que creó (con `--deja` lo conserva). Pide Chromium y los dos servidores.
 *
 * Uso: node evidencia/plantillas-navegador.ts [url de la app] [--deja]
 */
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Frame, type Page } from 'playwright';
import type { VistaEditor } from '../dist/editor/index.js';
import { rutas } from '../servicios/comun.ts';
import { guardaCaptura } from '../../../scripts/lib/captura.mjs';

const app = (process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:3000').replace(/\/$/, '');
const deja = process.argv.includes('--deja');
const salida = join(rutas().salida, 'plantillas');
mkdirSync(salida, { recursive: true });
const resultados: [string, boolean, string][] = [];
const anota = (paso: string, ok: boolean, detalle = '') => { resultados.push([paso, ok, detalle]); };
const creadas: string[] = [];

interface PaginaPanel { inquilino: string; landing: string | null; madre: boolean; etapa: string; origen: string; titulo: string; captura: string | null; estado: string }
interface PanelApp { negocios: { slug: string; casa: boolean; nichos: { slug: string }[] }[]; paginas: PaginaPanel[] }

const json = async <T>(r: Response): Promise<T> => { if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return (await r.json()) as T; };
const panel = () => fetch(`${app}/api/landing-pages`).then((r) => json<PanelApp>(r));
const vistaDe = (id: string) => fetch(`${app}/api/landing-pages/editor/turno-25/${id}`).then((r) => json<VistaEditor>(r));
const lienzoHtml = (id: string) => fetch(`${app}/api/landing-pages/editor/turno-25/${id}/lienzo/index.html`).then((r) => r.text());
const guarda = (id: string, base: number, ruta: string, texto: string) => fetch(`${app}/api/landing-pages/editor/turno-25/${id}`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ base, accion: { tipo: 'parche', parche: { op: 'texto', ruta, texto } } }),
}).then((r) => json<VistaEditor>(r));

const lienzo = async (p: Page): Promise<Frame> => {
  const h = await p.waitForSelector('[data-prueba="lienzo"]');
  const f = await h.contentFrame();
  if (!f) throw new Error('el lienzo no tiene marco');
  await f.waitForSelector('[data-bloque="0"]');
  return f;
};
const version = async (p: Page) => {
  await p.waitForSelector('[data-prueba="estado-guardado"][data-estado="guardado"]');
  return Number(/versión (\d+)/.exec((await p.textContent('[data-prueba="estado-guardado"]')) ?? '')?.[1]);
};
const idDeUrl = (u: string) => /\/editor\/turno-25\/([0-9a-f-]{36})$/.exec(u)?.[1] ?? '';
const revisa = async (p: Page) => {
  await p.click('[data-prueba="revisar"]');
  await p.waitForFunction(() => document.querySelector('[data-prueba="veredicto"]')?.getAttribute('data-veredicto') !== 'sin-revisar', undefined, { timeout: 120_000 });
  return p.getAttribute('[data-prueba="veredicto"]', 'data-veredicto');
};

/** Crear desde plantilla en la pantalla: Turno 25, primer nicho, Compara, Portada. */
async function creaDesdePlantilla(p: Page, nicho: string): Promise<string> {
  await p.goto(`${app}/landing-pages/nueva`);
  await p.click('[data-prueba="modo"][data-modo="plantilla"]');
  await p.waitForSelector('[data-prueba="desde-plantilla"]');
  anota('«Desde una plantilla» abre con Turno 25, la casa, elegido', (await p.inputValue('[data-prueba="negocio-plantilla"]')) === 'turno-25');
  const madreSolaEnDescubre = (await p.isDisabled('[data-prueba="etapa-plantilla"] input[value="compara"]')) && (await p.isDisabled('[data-prueba="etapa-plantilla"] input[value="decide"]'));
  anota('con la página madre, solo se puede elegir Descubre', madreSolaEnDescubre);
  await p.selectOption('[data-prueba="pagina-plantilla"]', nicho);
  await p.check('[data-prueba="etapa-plantilla"] input[value="compara"]');
  await p.check('input[name="diseno"][value="portada"]');
  await p.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(salida, 'nueva-plantilla.webp')));
  await p.click('[data-prueba="crea-plantilla"]');
  await p.waitForURL(/\/landing-pages\/editor\/turno-25\/[0-9a-f-]{36}$/);
  const id = idDeUrl(p.url());
  creadas.push(id);
  return id;
}

/** El editor abre la anatomía con el diseño elegido; el Supervisor la aprueba pero, con textos por escribir, no se aprueba. */
async function abreYNoAprueba(p: Page, id: string, original: VistaEditor) {
  const n = await version(p);
  const f = await lienzo(p);
  const clase = (await f.getAttribute('body', 'class')) ?? '';
  const v = await vistaDe(id);
  anota('el editor abre la versión 1 con el diseño elegido', n === 1 && clase.includes('d-portada'), `versión ${n}, ${clase}`);
  anota('la anatomía es la de Compara: las mismas secciones que una página del trío de esa etapa',
    v.bloques.map((b) => b.tipo).join() === original.bloques.map((b) => b.tipo).join(), v.bloques.map((b) => b.nombre).join(' · '));
  anota('los textos llegan POR CONFIRMAR y se señalan en «Falta confirmar»', v.porConfirmar.ranuras.length > 0 && (await p.isVisible('[data-prueba="por-confirmar"]')) && ((await f.textContent('body')) ?? '').includes('POR CONFIRMAR'), `${v.porConfirmar.ranuras.length} textos por escribir`);
  await p.screenshot().then((b) => guardaCaptura(b, join(salida, 'editor-plantilla.webp')));
  const veredicto = await revisa(p);
  const bloqueado = await p.isDisabled('[data-prueba="aprobar"]');
  anota('el Supervisor real la juzga entera, y con textos por escribir no se puede aprobar', veredicto === 'aprobado' && bloqueado && (await p.isVisible('[data-prueba="faltan-textos"]')),
    `${(await p.textContent('[data-prueba="veredicto"]')) ?? ''} ${(await p.textContent('[data-prueba="faltan-textos"]')) ?? ''}`);
}

/** Una persona escribe el primero en la pantalla; los demás van por la misma ruta del editor, con el mismo filtro. */
async function escribeYAprueba(p: Page, id: string, original: VistaEditor) {
  let v = await vistaDe(id);
  const textoDe = (ruta: string) => original.ranuras.find((r) => r.ruta === ruta)?.valor ?? '';
  const [primera, ...resto] = v.porConfirmar.ranuras;
  if (primera!.bloque !== null) await (await lienzo(p)).click(`[data-bloque="${primera!.bloque}"]`);
  const campo = `[data-prueba="campo-texto"][data-ruta="${primera!.ruta}"]`;
  await p.fill(campo, textoDe(primera!.ruta));
  await p.locator(campo).blur();
  await p.waitForFunction(() => document.querySelector('[data-prueba="estado-guardado"]')?.textContent?.includes('versión 2'));
  v = await vistaDe(id);
  for (const r of resto) v = await guarda(id, v.version.numero, r.ruta, textoDe(r.ruta));
  anota('escritos todos los textos, ya no queda nada por escribir', v.porConfirmar.ranuras.length === 0 && !v.porConfirmar.pendientes.some((x) => x.startsWith('Textos nuevos')), `versión ${v.version.numero}`);
  await p.reload();
  await version(p);
  const veredicto = await revisa(p);
  await p.click('[data-prueba="aprobar"]');
  await p.waitForSelector('[data-prueba="estado-aprobacion"][data-estado="aprobada"]');
  anota('con los textos escritos, el Supervisor la aprueba y se aprueba su huella', veredicto === 'aprobado', (await p.textContent('[data-prueba="estado-aprobacion"]')) ?? '');
}

/** En el panel: la card de la nueva, con su origen y su estado, abre el editor; su foto llega en una lectura siguiente. */
async function enElPanel(p: Page, id: string) {
  await p.goto(`${app}/landing-pages`);
  const card = await p.waitForSelector(`[data-prueba="pagina"][data-origen="plantilla"]:has(a[href$="${id}"])`);
  const texto = (await card.textContent()) ?? '';
  anota('el panel lista la landing de plantilla: «Desde plantilla» y «Aprobada»', texto.includes('Desde plantilla') && texto.includes('Aprobada'), texto.replace(/\s+/g, ' ').trim());
  await card.$eval('a', (a) => { (a as HTMLAnchorElement).click(); });
  await p.waitForURL(new RegExp(`/landing-pages/editor/turno-25/${id}$`));
  anota('la card abre el editor de esa landing en la misma pestaña', true);
  let foto: string | null = null;
  for (let i = 0; i < 30 && !foto; i += 1) {
    foto = (await panel()).paginas.find((x) => x.landing === id)?.captura ?? null;
    if (!foto) await new Promise((ok) => { setTimeout(ok, 1500); });
  }
  anota('la card recibe la foto de la versión actual', foto?.includes(`landing--${id}--v`) ?? false, foto ?? 'sin foto');
}

/** Duplicar una página de Turno 25: la copia sale igual byte por byte, sin aprobar, y abre en el editor. */
async function duplica(p: Page, original: string) {
  await p.goto(`${app}/landing-pages/nueva`);
  await p.click('[data-prueba="modo"][data-modo="copia"]');
  await p.waitForSelector('[data-prueba="duplica-landing"]');
  anota('«Duplicar una página» abre con las páginas de Turno 25', (await p.inputValue('[data-prueba="negocio-copia"]')) === 'turno-25' && (await p.$$('[data-prueba="para-copiar"]')).length > 0, `${(await p.$$('[data-prueba="para-copiar"]')).length} páginas`);
  await p.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(salida, 'nueva-duplicar.webp')));
  await p.click(`[data-prueba="para-copiar"][data-landing="${original}"] [data-prueba="duplica"]`);
  await p.waitForURL(/\/landing-pages\/editor\/turno-25\/[0-9a-f-]{36}$/);
  const id = idDeUrl(p.url());
  creadas.push(id);
  await version(p);
  const [a, b, v] = await Promise.all([lienzoHtml(id), lienzoHtml(original), vistaDe(id)]);
  const titulo = (await vistaDe(original)).landing.titulo;
  anota('la copia es otra landing, con el mismo lienzo byte por byte', id !== original && a === b, `${a.length} bytes`);
  anota('la copia empieza en la versión 1, sin aprobar y con su propio nombre', v.version.numero === 1 && v.aprobacion === null && v.landing.titulo === `Copia de ${titulo}` && (await p.getAttribute('[data-prueba="estado-aprobacion"]', 'data-estado')) === 'sin-aprobar', v.landing.titulo);
}

const GUIA = ['capa:laboratorio:capa/laboratorio/laboratorio/capa/primer-arranque', JSON.stringify({ version: 1, terminado: true, paso: 4, nivel: 'lo-importante', voz: false })] as const;
const b = await chromium.launch();
const contexto = async (ancho: number, alto: number) => {
  const c = await b.newContext({ viewport: { width: ancho, height: alto } });
  await c.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }, GUIA);
  return c;
};
const p = await (await contexto(1440, 900)).newPage();
const errores: string[] = [];
const SANDBOX = /frame is sandboxed and the 'allow-scripts' permission is not set/;
p.on('pageerror', (e) => errores.push(e.message));
p.on('console', (c) => { if (c.type() === 'error' && !SANDBOX.test(c.text())) errores.push(c.text()); });
try {
  const inicio = await panel();
  const casa = inicio.negocios[0]!;
  anota('el panel trae primero la casa, con sus nichos', casa.slug === 'turno-25' && casa.casa && casa.nichos.length > 0);
  // Una página de Compara del trío: su nicho es el de la plantilla, y con ella se comparan la anatomía y los textos.
  const deCompara = inicio.paginas.find((x) => x.origen === 'trio' && x.inquilino === 'turno-25' && x.etapa === 'compara' && x.landing);
  if (!deCompara) throw new Error('Turno 25 no tiene una página de Compara del trío');
  const original = await vistaDe(deCompara.landing!);
  const nicho = original.especificacion.nicho!;
  const id = await creaDesdePlantilla(p, nicho);
  await abreYNoAprueba(p, id, original);
  await escribeYAprueba(p, id, original);
  await enElPanel(p, id);
  await duplica(p, deCompara.landing!);
  const movil = await (await contexto(390, 844)).newPage();
  await movil.goto(`${app}/landing-pages/nueva`);
  await movil.click('[data-prueba="modo"][data-modo="plantilla"]');
  await movil.waitForSelector('[data-prueba="desde-plantilla"]');
  anota('«Nueva landing» en un teléfono no desborda a lo ancho', !(await movil.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
  await movil.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(salida, 'nueva-telefono.webp')));
} finally {
  await b.close();
  if (!deja) {
    const carpeta = join(rutas().landings, 'turno-25');
    const capturas = join(rutas().salida, 'capturas');
    for (const id of creadas) {
      rmSync(join(carpeta, id), { recursive: true, force: true });
      if (existsSync(capturas)) for (const f of readdirSync(capturas).filter((x) => x.startsWith(`landing--${id}--`))) rmSync(join(capturas, f));
    }
  }
}
anota('sin errores en la consola', errores.length === 0, errores.slice(0, 3).join(' | '));

console.log('| Paso | Resultado | Detalle |\n|---|---|---|');
for (const [paso, ok, detalle] of resultados) console.log(`| ${paso} | ${ok ? 'sí' : '**NO**'} | ${detalle.replaceAll('|', '/')} |`);
const malos = resultados.filter((r) => !r[1]).length;
console.log(`\n${resultados.length - malos} de ${resultados.length} pasos en verde. Capturas en ${salida}.${deja ? '' : ' Lo creado se borró.'}`);
process.exit(malos ? 1 : 0);
