/**
 * El editor visual, de punta a punta en Chromium, con la app y la galería encendidas (PRP-014 fase 3):
 * abrir una landing de Turno 25 → cambiar el titular → mover una sección → recargar (persiste) → deshacer, más el texto
 * que promete de más, el conflicto de dos pestañas, el lienzo que no navega ni envía, y capturas en celular y
 * escritorio. Las ediciones van sobre una copia de prueba nueva en cada corrida (origen `prueba:editor-navegador:<hora>`): las páginas del trío no
 * se tocan. Pide Chromium y los dos servidores: no va en `prueba:tools`.
 *
 * Uso: node evidencia/editor-navegador.ts [url de la app]   (la galería en LANDING_LABORATORIO_URL o 127.0.0.1:4780)
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Frame, type Page } from 'playwright';
import { almacenArchivo } from '../dist/almacen/index.js';
import type { VistaEditor } from '../dist/editor/index.js';
import { rutas } from '../servicios/comun.ts';
import { guardaCaptura } from '../../../scripts/lib/captura.mjs';

const app = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '');
const salida = join(rutas().salida, 'editor');
mkdirSync(salida, { recursive: true });
const resultados: [string, boolean, string][] = [];
const anota = (paso: string, ok: boolean, detalle = '') => { resultados.push([paso, ok, detalle]); };

/** Una página de Turno 25 con dos secciones que se puedan mover, desde el panel, y dos copias de prueba. */
async function copiaDePrueba(): Promise<{ id: string; otra: string; tercera: string; cuarta: string; original: string }> {
  const panel = (await (await fetch(`${app}/api/landing-pages`)).json()) as { paginas: { inquilino: string; landing: string | null; madre: boolean }[] };
  for (const p of panel.paginas.filter((x) => x.inquilino === 'turno-25' && x.landing && !x.madre)) {
    const v = (await (await fetch(`${app}/api/landing-pages/editor/turno-25/${p.landing}`)).json()) as VistaEditor;
    if (v.bloques.filter((b) => !b.fijo).length < 2) continue;
    const especificacion = (await almacenArchivo(rutas().landings).versiones('turno-25').lee(p.landing!))[0]!.especificacion;
    const copia = (sufijo: string) => almacenArchivo(rutas().landings).crea({
      inquilino: 'turno-25', titulo: `${v.landing.titulo} (prueba del editor ${sufijo})`, origen: `prueba:editor-navegador:${Date.now()}:${sufijo}`,
      especificacion, autor: 'evidencia', cuando: new Date().toISOString(),
    });
    return { id: (await copia('a')).id, otra: (await copia('b')).id, tercera: (await copia('c')).id, cuarta: (await copia('d')).id, original: p.landing! };
  }
  throw new Error('no hay una página de Turno 25 con dos secciones que se muevan');
}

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
const esperaVersion = (p: Page, n: number) => p.waitForFunction((x) => document.querySelector('[data-prueba="estado-guardado"]')?.textContent?.includes(`versión ${x}`), n);
const orden = (p: Page) => p.$$eval('[data-prueba="seccion"]', (xs) => xs.map((x) => x.getAttribute('data-tipo')).join(' · '));
const titularLienzo = async (p: Page) => (await (await lienzo(p)).textContent('[data-bloque="0"] h1'))?.trim() ?? '';
const TITULAR = '[data-prueba="campo-texto"][data-ruta="bloques.0.titular"]';

async function escribeTitular(p: Page, texto: string) {
  await (await lienzo(p)).click('[data-bloque="0"] h1');
  await p.waitForSelector('[data-prueba="panel-seccion"][data-tipo="hero"]');
  await p.fill(TITULAR, texto);
  await p.locator(TITULAR).blur();
}

async function recorrido(p: Page, url: string) {
  await p.goto(url);
  const v1 = await version(p);
  const antes = await titularLienzo(p);
  const ordenAntes = await orden(p);
  anota('abre la landing con la página real en el lienzo', v1 === 1 && antes.length > 0, `versión ${v1}, titular «${antes}»`);
  const carga = await (await lienzo(p)).evaluate(async () => {
    await document.fonts.ready;
    return { hojas: document.styleSheets.length, fuentes: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family), ancho: window.innerWidth };
  });
  anota('el lienzo carga su hoja y su fuente con la CSP del paquete', carga.hojas > 0 && carga.fuentes.length > 0, `${carga.hojas} hoja, fuentes ${carga.fuentes.join(', ')}`);
  anota('en escritorio la página se dibuja a su ancho real y se escala', carga.ancho >= 1280, `${carga.ancho}px, escala ${await p.getAttribute('[data-escala]', 'data-escala')}`);

  await escribeTitular(p, 'Tu despacho, sin capturar a mano');
  await esperaVersion(p, 2);
  anota('cambiar el titular guarda una versión y el lienzo lo enseña', (await titularLienzo(p)) === 'Tu despacho, sin capturar a mano');

  const movible = p.locator('[data-prueba="seccion"][draggable="true"]').first();
  const segunda = p.locator('[data-prueba="seccion"][draggable="true"]').nth(1);
  await movible.dragTo(segunda);
  await esperaVersion(p, 3);
  const ordenMovido = await orden(p);
  anota('arrastrar mueve una sección', ordenMovido !== ordenAntes, `${ordenAntes} → ${ordenMovido}`);
  await (await lienzo(p)).click('[data-bloque="1"]');
  await p.waitForSelector('[data-prueba="panel-seccion"]');
  await p.screenshot().then((b) => guardaCaptura(b, join(salida, 'editor-escritorio.webp')));

  await p.reload();
  await version(p);
  await (await lienzo(p)).click('[data-bloque="0"] h1');
  const persiste = (await p.inputValue(TITULAR)) === 'Tu despacho, sin capturar a mano';
  anota('al recargar persiste: titular, orden y versión', persiste && (await orden(p)) === ordenMovido && (await version(p)) === 3);

  await p.click('[data-prueba="deshacer"]');
  await esperaVersion(p, 4);
  anota('deshacer regresa el orden', (await orden(p)) === ordenAntes);
  await p.click('[data-prueba="deshacer"]');
  await esperaVersion(p, 5);
  anota('deshacer otra vez regresa el titular', (await titularLienzo(p)) === antes);
  return { ordenAntes };
}

async function rechazos(p: Page) {
  const n = await version(p);
  await escribeTitular(p, 'Ahorra 36 horas al mes');
  const aviso = await p.waitForSelector('[data-prueba="rechazo"]');
  anota('un titular con una cifra se rechaza y dice por qué', /promete algo/.test((await aviso.textContent()) ?? '') && (await version(p)) === n, (await aviso.textContent()) ?? '');
  const f = await lienzo(p);
  const antes = f.url();
  await f.click('a >> nth=0').catch(() => undefined);
  await p.waitForTimeout(300);
  anota('un clic en una liga del lienzo no navega', f.url() === antes);
  anota('el marco no corre scripts', (await p.getAttribute('[data-prueba="lienzo"]', 'sandbox')) === 'allow-same-origin');
}

const htmlDe = async (p: Page, i: number) => (await (await lienzo(p)).locator(`[data-bloque="${i}"]`).evaluate((el) => el.outerHTML));
/** La sección sin lo que es del lienzo: su número, su tipo y el estilo de selección que pinta el editor. */
const sinLienzo = (html: string) => html.replace(/ data-bloque="\d+"| data-tipo="[a-z]+"| style="[^"]*"/g, '');
const indiceLibre = (p: Page) => p.$$eval('[data-prueba="seccion"]', (xs) => xs.findIndex((x) => x.getAttribute('data-tipo') === 'libre'));

async function escribeEn(p: Page, ruta: string, texto: string) {
  const campo = `[data-prueba="campo-texto"][data-ruta="${ruta}"]`;
  await p.fill(campo, texto);
  await p.locator(campo).blur();
}

async function componeLibre(p: Page, url: string): Promise<string> {
  await p.goto(url);
  let n = await version(p);
  await p.locator('[data-prueba="seccion"]').nth(1).locator('button').first().click();
  await p.selectOption('[data-prueba="agregar-seccion"]', 'libre');
  await esperaVersion(p, ++n);
  await p.waitForSelector('[data-prueba="panel-libre"]');
  const i = await indiceLibre(p);
  anota('agregar una sección libre la deja elegida, con su panel', i > 1, `sección ${i + 1}`);
  await escribeEn(p, `bloques.${i}.filas.0.columnas.0.elementos.0.texto`, 'Tu cierre de mes, en orden');
  await esperaVersion(p, ++n);
  await p.selectOption('[data-prueba="columnas-libre"]', '2');
  await esperaVersion(p, ++n);
  await p.locator('[data-prueba="agrega-elemento-libre"]').nth(1).selectOption('boton');
  await esperaVersion(p, ++n);
  await p.selectOption('[data-prueba="elemento-libre"][data-tipo="titular"] [data-prueba="estilo-libre"][data-clave="tamano"]', 'xl');
  await esperaVersion(p, ++n);
  const html = await htmlDe(p, i);
  anota('la sección libre se ve en la página: titular grande, dos columnas y el botón principal', /lt-xl/.test(html) && /c-2/.test(html) && /data-accion="principal"/.test(html) && html.includes('Tu cierre de mes, en orden'));
  await escribeEn(p, `bloques.${i}.filas.0.columnas.0.elementos.1.texto`, 'Cierra tu mes en 2 días, garantizado');
  const aviso = await p.waitForSelector('[data-prueba="rechazo"]');
  anota('dentro de la sección libre, un texto que promete se rechaza', /promete algo/.test((await aviso.textContent()) ?? ''), (await aviso.textContent()) ?? '');
  await escribeEn(p, `bloques.${i}.filas.0.columnas.0.elementos.1.texto`, 'Revisa cada cliente con calma.');
  await esperaVersion(p, ++n);
  await p.fill('#nombre-bloque', 'Cierre de mes');
  await p.click('[data-prueba="guardar-bloque"] button[type="submit"]');
  await p.waitForSelector('[data-prueba="guardar-bloque"] [role="status"]');
  anota('guardar la sección en la biblioteca del negocio', true);
  await p.screenshot().then((b) => guardaCaptura(b, join(salida, 'editor-libre.webp')));
  return sinLienzo(await htmlDe(p, i));
}

async function insertaDeLaBiblioteca(p: Page, otra: string, original: string) {
  await p.goto(otra);
  const n = await version(p);
  await p.selectOption('[data-prueba="agregar-seccion"]', { label: 'Cierre de mes · Sección libre' });
  await esperaVersion(p, n + 1);
  const j = await indiceLibre(p);
  const html = sinLienzo(await htmlDe(p, j));
  anota('la sección guardada entra en otra landing y se ve igual, byte por byte', html === original, `${html.length} caracteres`);
}

const veredicto = (p: Page) => p.getAttribute('[data-prueba="veredicto"]', 'data-veredicto');
const estadoAprobacion = (p: Page) => p.getAttribute('[data-prueba="estado-aprobacion"]', 'data-estado');

/** Revisar con el Supervisor real, aprobar la huella, editar (la aprobación queda revocada), y una versión sembrada en rojo. */
async function revisaYAprueba(p: Page, url: string, id: string) {
  await p.goto(url);
  const n = await version(p);
  await p.click('[data-prueba="revisar"]');
  await p.waitForFunction(() => document.querySelector('[data-prueba="veredicto"]')?.getAttribute('data-veredicto') !== 'sin-revisar', undefined, { timeout: 120_000 });
  anota('revisar: el Supervisor juzga la versión actual en un navegador real', (await veredicto(p)) === 'aprobado', (await p.textContent('[data-prueba="veredicto"]')) ?? '');
  await p.click('[data-prueba="aprobar"]');
  await p.waitForSelector('[data-prueba="estado-aprobacion"][data-estado="aprobada"]');
  anota('aprobar deja la huella de esa versión aprobada', true, (await p.textContent('[data-prueba="estado-aprobacion"]')) ?? '');
  await p.selectOption('[data-prueba="diseno"]', 'portada');
  await esperaVersion(p, n + 1);
  anota('editar deja la aprobación revocada y la revisión vieja ya no cuenta', (await estadoAprobacion(p)) === 'revocada' && (await veredicto(p)) === 'sin-revisar');
  const pv = almacenArchivo(rutas().landings).versiones('turno-25');
  const h = await pv.lee(id);
  const sembrada = structuredClone(h[h.length - 1]!.especificacion);
  const i = sembrada.bloques.findIndex((b) => b.tipo === 'objeciones');
  const o = sembrada.bloques[i] as Extract<typeof sembrada.bloques[number], { tipo: 'objeciones' }>;
  o.items[0]!.pregunta = '¿Solo hoy revisan mi caso?';
  sembrada.procedencia.push({ tipo: 'libre', texto: o.items[0]!.pregunta, fuente: 'una versión vieja', ranura: `bloques.${i}.items.0.pregunta` });
  await pv.agrega(id, { numero: h.length + 1, especificacion: sembrada, movimiento: { op: 'inicio' }, autor: 'evidencia', cuando: new Date().toISOString(), anterior: h.length, deshecha: null });
  await p.reload();
  await version(p);
  await p.click('[data-prueba="revisar"]');
  await p.waitForSelector('[data-prueba="veredicto"][data-veredicto="rechazado"]', { timeout: 120_000 });
  const grupo = await p.getAttribute('[data-prueba="grupo-hallazgos"]', 'data-bloque');
  const roja = await (await lienzo(p)).getAttribute(`[data-bloque="${i}"]`, 'data-hallazgo');
  anota('una versión sembrada con urgencia falsa queda en rojo y señalada en su sección', grupo === String(i) && roja === 'si', `sección ${grupo}, marcada en el lienzo: ${roja}`);
  anota('con hallazgos no se puede aprobar', await p.isDisabled('[data-prueba="aprobar"]'));
  await p.screenshot().then((b) => guardaCaptura(b, join(salida, 'editor-revision.webp')));
}

/** Pedir al trío los textos de «Preguntas», ver la propuesta con su gasto y usarla: una versión con la procedencia de la IA. */
async function reescribeConIA(p: Page, url: string) {
  await p.goto(url);
  const n = await version(p);
  const i = await p.$$eval('[data-prueba="seccion"]', (xs) => xs.findIndex((x) => x.getAttribute('data-tipo') === 'objeciones'));
  await p.locator('[data-prueba="seccion"]').nth(i).locator('button').first().click();
  await p.click('[data-prueba="pide-reescritura"]');
  await p.waitForFunction(() => ['lista', 'fallo'].includes(document.querySelector('[data-prueba="reescribe-ia"]')?.getAttribute('data-estado') ?? ''), undefined, { timeout: 600_000 });
  const estado = await p.getAttribute('[data-prueba="reescribe-ia"]', 'data-estado');
  const texto = (await p.textContent('[data-prueba="reescribe-ia"]')) ?? '';
  anota('pedir textos al trío: el Orquestador, el Ejecutor y el Supervisor devuelven una propuesta', estado === 'lista', texto.slice(0, 160));
  if (estado !== 'lista') return;
  const gasto = (await p.textContent('[data-prueba="reescribe-ia"] p.text-xs.text-muted-foreground')) ?? '';
  anota('la propuesta dice lo que costó (o que no llamó al modelo)', /Costó US\$|Sin llamadas al modelo/.test(texto), gasto);
  await p.click('[data-prueba="usa-propuesta"]');
  await esperaVersion(p, n + 1);
  await p.waitForSelector('[data-prueba="reescribe-ia"][data-estado="nada"]');
  const historial = await (await fetch(`${app}/api/landing-pages/editor/turno-25/${url.split('/').pop()}`)).json() as VistaEditor;
  anota('usar la propuesta crea una versión «Reescribió una sección con IA», con la procedencia de la IA', historial.historial[0]?.que === 'Reescribió una sección con IA'
    && historial.especificacion.procedencia.some((x) => /^reescritura con IA \(lp-/.test(x.fuente)), historial.historial[0]?.que ?? '');
  await p.screenshot().then((b) => guardaCaptura(b, join(salida, 'editor-reescritura.webp')));
}

async function conflicto(p: Page, otra: Page, url: string) {
  await p.goto(url);
  await version(p);
  await otra.goto(url);
  await version(otra);
  await otra.selectOption('[data-prueba="diseno"]', 'portada');
  await esperaVersion(otra, (await version(p)) + 1);
  await p.selectOption('[data-prueba="diseno"]', 'video-central');
  const c = await p.waitForSelector('[data-prueba="estado-guardado"][data-estado="conflicto"]');
  anota('dos pestañas: la segunda que guarda recibe el conflicto y no pisa', /otra pestaña/.test((await c.textContent()) ?? ''), (await c.textContent()) ?? '');
}

const { id, otra, tercera, cuarta, original } = await copiaDePrueba();
const url = `${app}/landing-pages/editor/turno-25/${id}`;
/** La guía de bienvenida de la capa ya vista, como en los demás recorridos: si no, su velo tapa el editor. */
const GUIA = ['capa:laboratorio:capa/laboratorio/laboratorio/capa/primer-arranque', JSON.stringify({ version: 1, terminado: true, paso: 4, nivel: 'lo-importante', voz: false })] as const;
const b = await chromium.launch();
const contexto = async (ancho: number, alto: number) => {
  const c = await b.newContext({ viewport: { width: ancho, height: alto } });
  await c.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }, GUIA);
  return c;
};
const ctx = await contexto(1440, 900);
const p = await ctx.newPage();
const errores: string[] = [];
/** El aviso de Chromium de que el marco no corrió un `<script>` (el JSON-LD) es el sandbox haciendo su trabajo. */
const SANDBOX = /frame is sandboxed and the 'allow-scripts' permission is not set/;
/** Los tres rechazos que este recorrido provoca a propósito: dos textos que prometen (422) y el conflicto (409). */
const PROVOCADOS = /Failed to load resource: the server responded with a status of (422|409)/;
let bloqueados = 0;
let provocados = 0;
p.on('pageerror', (e) => errores.push(e.message));
p.on('console', (c) => {
  if (c.type() !== 'error') return;
  if (SANDBOX.test(c.text())) bloqueados += 1;
  else if (PROVOCADOS.test(c.text())) provocados += 1;
  else errores.push(c.text());
});
try {
  await p.goto(`${app}/landing-pages`);
  const editar = await p.waitForSelector(`[data-prueba="editar"][href$="${original}"]`);
  anota('la card de la página trae «Editar» hacia su landing', (await editar.getAttribute('href')) === `/landing-pages/editor/turno-25/${original}`);
  await recorrido(p, url);
  await rechazos(p);
  await p.click('[data-prueba="dispositivo-movil"]');
  await p.waitForFunction(() => (document.querySelector('[data-prueba="lienzo"]') as HTMLElement | null)?.offsetWidth === 390);
  const interior = await (await lienzo(p)).evaluate(() => window.innerWidth);
  anota('la vista de celular dibuja la página a 390 px', interior === 390, `${interior}px por dentro`);
  await p.screenshot().then((b) => guardaCaptura(b, join(salida, 'editor-celular.webp')));
  const movil = await (await contexto(390, 844)).newPage();
  await movil.goto(url);
  await version(movil);
  const desborda = await movil.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  anota('el editor en un teléfono no desborda a lo ancho', !desborda);
  await movil.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(salida, 'editor-telefono.webp')));
  await insertaDeLaBiblioteca(p, `${app}/landing-pages/editor/turno-25/${otra}`, await componeLibre(p, url));
  await revisaYAprueba(p, `${app}/landing-pages/editor/turno-25/${tercera}`, tercera);
  await reescribeConIA(p, `${app}/landing-pages/editor/turno-25/${cuarta}`);
  await conflicto(p, await ctx.newPage(), url);
} finally {
  await b.close();
}
anota('sin errores en la consola del editor, fuera de los tres rechazos provocados', errores.length === 0 && provocados === 3, errores.slice(0, 3).join(' | ') || `${provocados} rechazos provocados`);
anota('el sandbox bloqueó los scripts de la página en cada carga del lienzo', bloqueados > 0, `${bloqueados} avisos de Chromium`);

console.log('| Paso | Resultado | Detalle |\n|---|---|---|');
for (const [paso, ok, detalle] of resultados) console.log(`| ${paso} | ${ok ? 'sí' : '**NO**'} | ${detalle.replaceAll('|', '/')} |`);
const malos = resultados.filter((r) => !r[1]).length;
console.log(`\n${resultados.length - malos} de ${resultados.length} pasos en verde. Capturas en ${salida}.`);
process.exit(malos ? 1 : 0);
