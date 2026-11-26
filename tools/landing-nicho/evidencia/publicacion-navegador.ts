/**
 * Publicar desde la pantalla, en Chromium, con la app y la galería encendidas (PRP-014, fase 9): «Publicación» de Nogal
 * y Sal (ficticia) → su dominio de prueba dado de alta y marcado verificado → en el editor de una landing aprobada,
 * «Publicar»: sin confirmar las promesas no se puede; confirmadas, el Supervisor real la juzga otra vez y sale su
 * dirección → «Publicación» la lista → despublicar en dos pasos y la historia lo dice. Turno 25: su landing aprobada no
 * se puede publicar, y el editor dice por qué (formulario sin aviso vigente, dominio por confirmar). Al final borra las
 * landings que creó, ya despublicadas (con `--deja` las conserva).
 *
 * Uso: node evidencia/publicacion-navegador.ts [url de la app] [--deja]
 */
import { mkdirSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright';
import type { VistaEditor } from '../dist/editor/index.js';
import { rutas } from '../servicios/comun.ts';
import { guardaCaptura } from '../../../scripts/lib/captura.mjs';

const app = (process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:3000').replace(/\/$/, '');
const deja = process.argv.includes('--deja');
const salida = join(rutas().salida, 'publicacion');
mkdirSync(salida, { recursive: true });
const resultados: [string, boolean, string][] = [];
const anota = (paso: string, ok: boolean, detalle = '') => { resultados.push([paso, ok, detalle]); };
const creadas: [string, string][] = [];

const json = async <T>(r: Response): Promise<T> => { if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return (await r.json()) as T; };
const api = (ruta: string, cuerpo?: unknown, metodo = 'POST') => fetch(`${app}/api/landing-pages${ruta}`, cuerpo === undefined && metodo === 'POST' ? {} : { method: metodo, headers: { 'content-type': 'application/json' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
const vistaDe = (slug: string, id: string) => api(`/editor/${slug}/${id}`).then((r) => json<VistaEditor>(r));

/** Una plantilla con los textos de su hermana del trío, revisada y aprobada por la API del editor. */
async function aprobada(slug: string): Promise<string> {
  const panel = await api('').then((r) => json<{ paginas: { inquilino: string; origen: string | null; etapa: string; madre: boolean; landing: string | null }[] }>(r));
  const trio = panel.paginas.find((p) => p.inquilino === slug && p.origen === 'trio' && p.etapa === 'compara' && !p.madre && p.landing);
  if (!trio?.landing) throw new Error(`no hay una página de ${slug} en Compara hecha por el trío`);
  const original = await vistaDe(slug, trio.landing);
  const { id } = await json<{ id: string }>(await api('/plantilla', { inquilino: slug, nicho: original.especificacion.nicho, etapa: 'compara', diseno: 'mosaico', pedido: randomUUID() }));
  creadas.push([slug, id]);
  let v = await vistaDe(slug, id);
  for (const r of v.porConfirmar.ranuras) {
    v = await json<VistaEditor>(await api(`/editor/${slug}/${id}`, { base: v.version.numero, accion: { tipo: 'parche', parche: { op: 'texto', ruta: r.ruta, texto: original.ranuras.find((x) => x.ruta === r.ruta)?.valor ?? '' } } }));
  }
  const rev = await json<VistaEditor>(await api(`/editor/${slug}/${id}/revision`, {}));
  if (rev.revision?.veredicto !== 'aprobado') throw new Error(`no se aprobó: ${JSON.stringify(rev.revision?.hallazgos ?? []).slice(0, 200)}`);
  await json(await api(`/editor/${slug}/${id}/aprobacion`, { version: rev.version.numero }));
  return id;
}

async function dominioVerificado(p: Page, slug: string, dominio: string): Promise<void> {
  await p.goto(`${app}/landing-pages/publicacion/${slug}`);
  await p.waitForSelector('[data-prueba="publicacion"]');
  if (!(await p.locator(`[data-prueba="dominio"][data-dominio="${dominio}"]`).count())) {
    await p.fill('[data-prueba="nuevo-dominio"]', dominio);
    await p.locator('[data-prueba="agrega-dominio"] button[type="submit"]').click();
    await p.waitForSelector(`[data-prueba="dominio"][data-dominio="${dominio}"]`);
  }
  const fila = p.locator(`[data-prueba="dominio"][data-dominio="${dominio}"]`);
  if ((await fila.getAttribute('data-verificado')) !== 'true') {
    await fila.locator('[data-prueba="verifica-dominio"]').click();
    await p.waitForSelector(`[data-prueba="dominio"][data-dominio="${dominio}"][data-verificado="true"]`);
  }
}

const GUIA = ['capa:laboratorio:capa/laboratorio/laboratorio/capa/primer-arranque', JSON.stringify({ version: 1, terminado: true, paso: 4, nivel: 'lo-importante', voz: false })] as const;
const b = await chromium.launch();
const errores: string[] = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }, GUIA);
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  const nogal = await aprobada('nogal-y-sal');
  await dominioVerificado(p, 'nogal-y-sal', 'nogal-y-sal.test');
  anota('el dominio de prueba se da de alta y una persona lo marca verificado', true);
  await p.goto(`${app}/landing-pages/editor/nogal-y-sal/${nogal}`);
  await p.waitForSelector('[data-prueba="panel-publicar"]');
  await p.click('[data-prueba="publica"]').catch(() => undefined);
  await p.selectOption('[data-prueba="dominio-publicar"]', 'nogal-y-sal.test');
  anota('sin confirmar las promesas, «Publicar» no se puede pulsar', await p.isDisabled('[data-prueba="boton-publicar"]'));
  await p.check('[data-prueba="confirma-promesas"]');
  await p.screenshot({ fullPage: false }).then((b) => guardaCaptura(b, join(salida, 'publicar-editor.webp')));
  await p.click('[data-prueba="boton-publicar"]');
  await p.waitForSelector('[data-prueba="publicada-url"]', { timeout: 200_000 });
  const url = (await p.textContent('[data-prueba="publicada-url"]')) ?? '';
  anota('confirmadas, el Supervisor la juzga otra vez y sale su dirección', url.includes('nogal-y-sal.test/'), url.trim());
  await p.goto(`${app}/landing-pages/publicacion/nogal-y-sal`);
  await p.waitForSelector('[data-prueba="publicada"]');
  anota('«Publicación» la lista como activa', (await p.locator('[data-prueba="publicada"]').count()) >= 1);
  await p.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(salida, 'publicacion.webp')));
  while (await p.locator('[data-prueba="publicada"]').count()) {
    const n = await p.locator('[data-prueba="publicada"]').count();
    await p.locator('[data-prueba="despublica"]').first().click();
    await p.locator('[data-prueba="confirma-despublicar"]').first().click();
    await p.waitForFunction((k) => document.querySelectorAll('[data-prueba="publicada"]').length < k, n);
  }
  anota('despublicar en dos pasos la retira, y la historia lo dice', (await p.locator('[data-prueba="historia"] [data-motivo="despublicada"]').count()) >= 1);
  const turno = await aprobada('turno-25');
  await dominioVerificado(p, 'turno-25', 'turno25.test');
  await p.goto(`${app}/landing-pages/editor/turno-25/${turno}`);
  await p.waitForSelector('[data-prueba="panel-publicar"]');
  await p.click('[data-prueba="publica"]').catch(() => undefined);
  await p.waitForSelector('[data-prueba="motivos-dominio"]');
  await p.locator('[data-prueba="motivos-dominio"]').evaluate((e) => { if (e instanceof HTMLDetailsElement) e.open = true; });
  const motivos = (await p.textContent('[data-prueba="motivos-dominio"]')) ?? '';
  anota('Turno 25 no se puede publicar, y el editor dice por qué', /formulario/.test(motivos) && /declara su dirección/.test(motivos), motivos.replace(/\s+/g, ' ').slice(0, 200));
  await p.screenshot({ fullPage: false }).then((b) => guardaCaptura(b, join(salida, 'turno-25-bloqueada.webp')));
  const movil = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await movil.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }, GUIA);
  await movil.goto(`${app}/landing-pages/publicacion/nogal-y-sal`);
  await movil.waitForSelector('[data-prueba="publicacion"]');
  anota('«Publicación» en un teléfono no desborda a lo ancho', !(await movil.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
} finally {
  await b.close();
  if (!deja) for (const [slug, id] of creadas) rmSync(join(rutas().landings, slug, id), { recursive: true, force: true });
}
anota('sin errores en la consola', errores.length === 0, errores.slice(0, 3).join(' | '));

console.log('| Paso | Resultado | Detalle |\n|---|---|---|');
for (const [paso, ok, detalle] of resultados) console.log(`| ${paso} | ${ok ? 'sí' : '**NO**'} | ${detalle.replaceAll('|', '/')} |`);
const malos = resultados.filter((r) => !r[1]).length;
console.log(`\n${resultados.length - malos} de ${resultados.length} pasos en verde. Capturas en ${salida}.${deja ? '' : ' Lo creado se borró.'}`);
process.exit(malos ? 1 : 0);
