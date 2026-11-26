/**
 * La validación final del PRP-014 (fase 10), de punta a punta en Chromium con la app, la galería (sin gasto) y Docker:
 *   · **Nogal y Sal** (ficticia, sin formulario): el trío GENERA su página madre → se EDITA un texto en el editor → el
 *     Supervisor la REVISA → una persona la APRUEBA → la PUBLICA en su dominio de prueba (juzgada otra vez) → un Caddy
 *     real la sirve por HTTPS byte por byte → se despublica.
 *   · **Turno 25** (con formulario): su plantilla escrita, revisada y aprobada no se puede publicar (aviso sin revisar,
 *     dominio por confirmar), así que el formulario se prueba en su vista de laboratorio: un visitante ENVÍA el formulario
 *     → «Contactos» lo MUESTRA → se borra a petición.
 * Juntos, los dos caminos son la cadena entera; unidos en una sola página esperan el aviso vigente (C3 T-22). Al final
 * borra lo que creó, salvo la página del trío. Con `--deja` lo conserva.
 *
 * Uso: node evidencia/recorrido-final.ts [url de la app] [--deja]
 *
 * **Ya no corre tal cual** (visto el 2026-11-14): desde Plano (spec 016, fase 1) las rutas de la app piden sesión, y desde
 * la fase 9 publicar pide la prueba del laboratorio. La validación final de Plano es la de su fase 10.
 */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, rmSync } from 'node:fs';
import { request } from 'node:https';
import { connect } from 'node:net';
import { join, resolve } from 'node:path';
import { chromium, type Frame, type Page } from 'playwright';
import { leeRecursos, renderiza } from '../dist/index.js';
import type { VistaEditor } from '../dist/editor/index.js';
import { rutas } from '../servicios/comun.ts';
import { guardaCaptura } from '../../../scripts/lib/captura.mjs';

const app = (process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:3000').replace(/\/$/, '');
const deja = process.argv.includes('--deja');
const REPO = resolve(import.meta.dirname, '../../..');
const salida = join(rutas().salida, 'recorrido-final');
const sitios = join(rutas().salida, '..', 'sitios-publicados');
const CONTENEDOR = 'lp-caddy-laboratorio';
mkdirSync(salida, { recursive: true });
const resultados: [string, boolean, string][] = [];
const anota = (paso: string, ok: boolean, detalle = '') => { resultados.push([paso, ok, detalle]); };
const creadas: [string, string][] = [];
const EN_VUELO = new Set(['recibida', 'en_ejecucion', 'en_revision', 'rechazada']);

const json = async <T>(r: Response): Promise<T> => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return (await r.json()) as T; };
const api = (ruta: string, cuerpo?: unknown) => fetch(`${app}/api/landing-pages${ruta}`, cuerpo === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
const vistaDe = (slug: string, id: string) => api(`/editor/${slug}/${id}`).then((r) => json<VistaEditor>(r));
const espera = (ms: number) => new Promise((ok) => { setTimeout(ok, ms); });
interface Pedido { id: string; pregunta: string | null; tareas: { taskId: string; estado: string }[] }
interface PaginaPanel { inquilino: string; taskId: string; landing: string | null; origen: string | null; etapa: string; madre: boolean; vista?: string | null }
const panel = () => api('').then((r) => json<{ paginas: PaginaPanel[] }>(r));

/** El trío genera la madre de Nogal y Sal y sus nichos (página neutra, sin contexto del funnel) y la galería registra la madre como landing. */
async function generaConElTrio(): Promise<string> {
  let p = await json<Pedido>(await api('', { inquilino: 'nogal-y-sal', etapas: ['descubre'], madre: true, diseno: 'mosaico', contexto: { origen: '', conversion: '', objeciones: [] } }));
  for (let i = 0; i < 180 && (p.tareas.length === 0 || p.tareas.some((t) => EN_VUELO.has(t.estado))); i += 1) {
    // El trío propone el mapa (la madre y sus nichos) y espera un «sí» antes de generar.
    if (p.pregunta && p.tareas.length === 0) p = await json<Pedido>(await api(`/nogal-y-sal/${p.id}`, { texto: 'sí' }));
    await espera(2000);
    p = await api(`/nogal-y-sal/${p.id}`).then((r) => json<Pedido>(r));
  }
  const t = p.tareas.find((x) => x.taskId.includes('madre')) ?? p.tareas[0];
  anota('GENERAR: el trío hace la página madre y el Supervisor la aprueba', t?.estado === 'aprobada', `${t?.taskId ?? 'sin tarea'}: ${t?.estado ?? ''}`);
  const fila = (await panel()).paginas.find((x) => x.taskId === t?.taskId);
  if (!fila?.landing) throw new Error('la página del trío no quedó registrada como landing');
  return fila.landing;
}

const lienzo = async (p: Page): Promise<Frame> => {
  const f = await (await p.waitForSelector('[data-prueba="lienzo"]')).contentFrame();
  if (!f) throw new Error('el lienzo no tiene marco');
  await f.waitForSelector('[data-bloque="0"]');
  return f;
};

async function editaRevisaAprueba(p: Page, id: string): Promise<void> {
  await p.goto(`${app}/landing-pages/editor/nogal-y-sal/${id}`);
  const v = await vistaDe('nogal-y-sal', id);
  const r = v.ranuras.find((x) => x.bloque === 0 && x.clase === 'libre') ?? v.ranuras.find((x) => x.clase === 'libre')!;
  await (await lienzo(p)).click(`[data-bloque="${r.bloque ?? 0}"]`);
  const campo = `[data-prueba="campo-texto"][data-ruta="${r.ruta}"]`;
  await p.fill(campo, `${r.valor} Sin cambios en tu operación.`);
  await p.locator(campo).blur();
  await p.waitForFunction((n) => document.querySelector('[data-prueba="estado-guardado"]')?.textContent?.includes(`versión ${n}`), v.version.numero + 1);
  anota('EDITAR: una persona cambia un texto en el editor y queda una versión nueva', true, r.ruta);
  await p.click('[data-prueba="revisar"]');
  await p.waitForFunction(() => document.querySelector('[data-prueba="veredicto"]')?.getAttribute('data-veredicto') !== 'sin-revisar', undefined, { timeout: 180_000 });
  anota('REVISAR: el Supervisor real juzga la versión editada y la aprueba', (await p.getAttribute('[data-prueba="veredicto"]', 'data-veredicto')) === 'aprobado');
  await p.click('[data-prueba="aprobar"]');
  await p.waitForSelector('[data-prueba="estado-aprobacion"][data-estado="aprobada"]');
  anota('APROBAR: una persona aprueba la huella', true);
}

async function publicaDesdeElEditor(p: Page): Promise<string> {
  await p.waitForSelector('[data-prueba="panel-publicar"]');
  await p.click('[data-prueba="publica"]').catch(() => undefined);
  await p.selectOption('[data-prueba="dominio-publicar"]', 'nogal-y-sal.test');
  await p.check('[data-prueba="confirma-promesas"]');
  if (await p.isVisible('[data-prueba="reemplaza"]')) await p.check('[data-prueba="reemplaza"]');
  await p.click('[data-prueba="boton-publicar"]');
  await p.waitForSelector('[data-prueba="publicada-url"]', { timeout: 200_000 });
  const url = ((await p.textContent('[data-prueba="publicada-url"]')) ?? '').trim();
  anota('PUBLICAR: confirmadas las promesas, se juzga otra vez y sale en su dominio', url.startsWith('https://nogal-y-sal.test/'), url);
  return url;
}

function https(host: string, ruta: string, ca: string | null): Promise<{ status: number; cuerpo: string }> {
  return new Promise((ok) => {
    const r = request({ host: '127.0.0.1', port: 8443, path: ruta, servername: host, headers: { host }, ...(ca ? { ca } : { rejectUnauthorized: false }) }, (res) => {
      const partes: Buffer[] = [];
      res.on('data', (x: Buffer) => partes.push(x));
      res.on('end', () => ok({ status: res.statusCode ?? 0, cuerpo: Buffer.concat(partes).toString('utf8') }));
    });
    r.on('error', () => ok({ status: 0, cuerpo: '' }));
    r.end();
  });
}

async function sirveCaddy(id: string, url: string): Promise<void> {
  mkdirSync(sitios, { recursive: true });
  execFileSync('docker', ['rm', '-f', CONTENEDOR], { stdio: 'ignore' });
  execFileSync('docker', ['run', '-d', '--rm', '--name', CONTENEDOR, '--network', 'host', '-v', `${resolve(import.meta.dirname, '../caddy/Caddyfile.laboratorio')}:/etc/caddy/Caddyfile:ro`, '-v', `${sitios}:/srv/sitios:ro`, 'caddy:2-alpine'], { stdio: 'ignore' });
  try {
    for (let i = 0; i < 60 && !(await new Promise<boolean>((ok) => { const s = connect(8443, '127.0.0.1', () => { s.end(); ok(true); }); s.on('error', () => ok(false)); })); i += 1) await espera(500);
    const { host, pathname } = new URL(url);
    await https(host, pathname, null);
    const ca = execFileSync('docker', ['exec', CONTENEDOR, 'cat', '/data/caddy/pki/authorities/local/root.crt'], { encoding: 'utf8' });
    const spec = (await vistaDe('nogal-y-sal', id)).especificacion;
    const r = await https(host, pathname, ca);
    anota('SERVIR: Caddy la da por HTTPS, byte por byte la versión aprobada', r.status === 200 && r.cuerpo === String(renderiza(spec, leeRecursos(spec, REPO)).get('sitio/index.html')), `HTTP ${r.status}`);
  } finally {
    execFileSync('docker', ['rm', '-f', CONTENEDOR], { stdio: 'ignore' });
  }
}

async function despublica(p: Page): Promise<void> {
  await p.goto(`${app}/landing-pages/publicacion/nogal-y-sal`);
  await p.waitForSelector('[data-prueba="publicacion"]');
  while (await p.locator('[data-prueba="publicada"]').count()) {
    const n = await p.locator('[data-prueba="publicada"]').count();
    await p.locator('[data-prueba="despublica"]').first().click();
    await p.locator('[data-prueba="confirma-despublicar"]').first().click();
    await p.waitForFunction((k) => document.querySelectorAll('[data-prueba="publicada"]').length < k, n);
  }
}

/** Turno 25: plantilla con los textos de su hermana del trío, revisada y aprobada por la API del editor. */
async function turnoAprobada(): Promise<string> {
  const trio = (await panel()).paginas.find((x) => x.inquilino === 'turno-25' && x.origen === 'trio' && x.etapa === 'compara' && !x.madre && x.landing)!;
  const original = await vistaDe('turno-25', trio.landing!);
  const { id } = await json<{ id: string }>(await api('/plantilla', { inquilino: 'turno-25', nicho: original.especificacion.nicho, etapa: 'compara', diseno: 'portada', pedido: randomUUID() }));
  creadas.push(['turno-25', id]);
  let v = await vistaDe('turno-25', id);
  for (const r of v.porConfirmar.ranuras) v = await json<VistaEditor>(await api(`/editor/turno-25/${id}`, { base: v.version.numero, accion: { tipo: 'parche', parche: { op: 'texto', ruta: r.ruta, texto: original.ranuras.find((x) => x.ruta === r.ruta)?.valor ?? '' } } }));
  const rev = await json<VistaEditor>(await api(`/editor/turno-25/${id}/revision`, {}));
  await json(await api(`/editor/turno-25/${id}/aprobacion`, { version: rev.version.numero }));
  return id;
}

async function formulario(p: Page, id: string): Promise<void> {
  const previa = await api(`/publicacion/turno-25/${id}/previa`).then((r) => json<{ dominios: { motivos: string[] }[] }>(r));
  anota('Turno 25 no se publica: aviso sin revisar y dominio por confirmar', previa.dominios.length === 0 || previa.dominios.every((d) => d.motivos.some((m) => /formulario/.test(m))));
  const card = (await panel()).paginas.find((x) => x.landing === id);
  await p.goto(card!.vista!);
  await p.fill('#c-nombre', 'Visitante del recorrido');
  await p.fill('#c-correo', 'recorrido.final@ejemplo.invalid');
  await p.fill('#c-empresa', 'Empresa de prueba');
  await p.check('#c-acepto_aviso');
  await Promise.all([p.waitForURL(/\/formulario$/), p.click('form.formulario button[type="submit"]')]);
  anota('ENVIAR: un visitante llena el formulario en la vista de laboratorio', ((await p.textContent('body')) ?? '').includes('Recibido'));
  await p.goto(`${app}/landing-pages/contactos/turno-25`);
  await p.waitForSelector('[data-prueba="contacto"]');
  const fila = p.locator('[data-prueba="contacto"]', { hasText: 'recorrido.final@ejemplo.invalid' });
  anota('VER CONTACTO: «Contactos» lo muestra con el aviso que aceptó', (await fila.count()) === 1 && ((await fila.textContent()) ?? '').includes('aviso-landings-borrador'));
  await p.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(salida, 'contactos.webp')));
  await fila.locator('[data-prueba="borra-contacto"]').click();
  await fila.locator('[data-prueba="confirma-borrado"]').click();
  await p.waitForFunction(() => ![...document.querySelectorAll('[data-prueba="contacto"]')].some((e) => e.textContent?.includes('recorrido.final@')));
  anota('y se borra a petición', true);
}

/** El aviso de Chromium de que el lienzo no corrió un `<script>` (el JSON-LD) es el sandbox haciendo su trabajo (C3 T-7). */
const SANDBOX = /frame is sandboxed and the 'allow-scripts' permission is not set/;
const GUIA = ['capa:laboratorio:capa/laboratorio/laboratorio/capa/primer-arranque', JSON.stringify({ version: 1, terminado: true, paso: 4, nivel: 'lo-importante', voz: false })] as const;
const b = await chromium.launch();
const errores: string[] = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }, GUIA);
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error' && !SANDBOX.test(m.text())) errores.push(m.text()); });
  const madre = await generaConElTrio();
  await editaRevisaAprueba(p, madre);
  const url = await publicaDesdeElEditor(p);
  await p.screenshot().then((b) => guardaCaptura(b, join(salida, 'publicada.webp')));
  await sirveCaddy(madre, url);
  await despublica(p);
  anota('DESPUBLICAR: se retira desde «Publicación»', (await p.locator('[data-prueba="publicada"]').count()) === 0);
  await formulario(p, await turnoAprobada());
} finally {
  await b.close();
  if (!deja) for (const [slug, id] of creadas) rmSync(join(rutas().landings, slug, id), { recursive: true, force: true });
}
anota('sin errores en la consola', errores.length === 0, errores.slice(0, 3).join(' | '));

console.log('| Paso | Resultado | Detalle |\n|---|---|---|');
for (const [paso, ok, detalle] of resultados) console.log(`| ${paso} | ${ok ? 'sí' : '**NO**'} | ${detalle.replaceAll('|', '/')} |`);
const malos = resultados.filter((r) => !r[1]).length;
console.log(`\n${resultados.length - malos} de ${resultados.length} pasos en verde. Capturas en ${salida}.${deja ? '' : ' Lo creado se borró (la página del trío se queda en la galería).'}`);
process.exit(malos ? 1 : 0);
