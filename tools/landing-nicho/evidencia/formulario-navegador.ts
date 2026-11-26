/**
 * El formulario de punta a punta en Chromium, con la app y la galería encendidas (PRP-014, fase 8): una plantilla de
 * Turno 25 escrita, revisada por el Supervisor real y aprobada → su vista de laboratorio (el origen propio que hace las
 * veces del dominio de la fase 9) → un visitante llena el formulario: sin la casilla no se envía, con ella sí, y la
 * respuesta no repite lo escrito → «Contactos» en el panel lo lista → la hoja CSV baja con la fórmula neutralizada y
 * queda en la bitácora → el sexto envío de la hora desde la misma IP se corta → borrar a petición lo quita y deja su
 * constancia. Todo con contactos de PRUEBA y correos `.invalid`. Al final borra la landing que creó (con `--deja` la
 * conserva). Pide Chromium, los dos servidores y la galería recién encendida (el límite por IP vive en su memoria).
 *
 * Uso: node evidencia/formulario-navegador.ts [url de la app] [--deja]
 */
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright';
import type { VistaEditor } from '../dist/editor/index.js';
import { rutas } from '../servicios/comun.ts';
import { guardaCaptura } from '../../../scripts/lib/captura.mjs';

const app = (process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:3000').replace(/\/$/, '');
const deja = process.argv.includes('--deja');
const salida = join(rutas().salida, 'formulario');
mkdirSync(salida, { recursive: true });
const resultados: [string, boolean, string][] = [];
const anota = (paso: string, ok: boolean, detalle = '') => { resultados.push([paso, ok, detalle]); };

interface PaginaPanel { inquilino: string; landing: string | null; madre: boolean; etapa: string; origen: string | null; vista?: string | null }
const json = async <T>(r: Response): Promise<T> => { if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return (await r.json()) as T; };
const api = (ruta: string, cuerpo?: unknown) => fetch(`${app}/api/landing-pages${ruta}`, cuerpo === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
const panel = () => api('').then((r) => json<{ paginas: PaginaPanel[] }>(r));
const vistaDe = (id: string) => api(`/editor/turno-25/${id}`).then((r) => json<VistaEditor>(r));

/** Un envío como lo haría un navegador, con el `Host` de la vista de laboratorio. */
function envia(vista: string, campos: Record<string, string>): Promise<number> {
  const u = new URL(vista);
  const cuerpo = new URLSearchParams(campos).toString();
  return new Promise((ok, mal) => {
    const r = request({ host: '127.0.0.1', port: Number(u.port), method: 'POST', path: '/formulario', headers: { host: u.host, 'content-type': 'application/x-www-form-urlencoded' } }, (res) => { res.resume(); res.on('end', () => ok(res.statusCode ?? 0)); });
    r.on('error', mal);
    r.end(cuerpo);
  });
}

const CORREO = 'visitante.prueba@ejemplo.invalid';
const completo = (extra: Record<string, string> = {}) => ({ nombre: 'Visitante de prueba', correo: CORREO, empresa: 'Despacho de prueba', telefono: '', pagina_web: '', acepto_aviso: 'si', ...extra });

/** Una plantilla de Turno 25 con los textos de su página hermana del trío, revisada y aprobada por la API del editor. */
async function aprobada(): Promise<{ id: string; ruta: string }> {
  const trio = (await panel()).paginas.find((p) => p.inquilino === 'turno-25' && (p.origen === 'trio' || p.origen?.startsWith('trio:')) && !p.madre && p.etapa === 'compara' && p.landing);
  if (!trio?.landing) throw new Error('no hay una página de Turno 25 en Compara hecha por el trío');
  const original = await vistaDe(trio.landing);
  const nicho = original.especificacion.nicho!;
  const { id } = await json<{ id: string }>(await api('/plantilla', { inquilino: 'turno-25', nicho, etapa: 'compara', diseno: 'mosaico', pedido: randomUUID() }));
  let v = await vistaDe(id);
  const textoDe = (ruta: string) => original.ranuras.find((r) => r.ruta === ruta)?.valor ?? '';
  for (const r of v.porConfirmar.ranuras) {
    v = await json<VistaEditor>(await api(`/editor/turno-25/${id}`, { base: v.version.numero, accion: { tipo: 'parche', parche: { op: 'texto', ruta: r.ruta, texto: textoDe(r.ruta) } } }));
  }
  const revision = await json<{ revision: { veredicto: string; hallazgos: unknown[] } | null }>(await api(`/editor/turno-25/${id}/revision`, {}));
  anota('el Supervisor real aprueba la página con el formulario (casilla y campo trampa incluidos)', revision.revision?.veredicto === 'aprobado', JSON.stringify(revision.revision?.hallazgos ?? []).slice(0, 300));
  await json(await api(`/editor/turno-25/${id}/aprobacion`, { version: v.version.numero }));
  return { id, ruta: v.especificacion.url.ruta };
}

async function visitante(p: Page, vista: string, ruta: string): Promise<void> {
  await p.goto(vista);
  anota('la vista de laboratorio abre la versión aprobada en su ruta', p.url().endsWith(ruta), p.url());
  const f = p.locator('form.formulario');
  await f.scrollIntoViewIfNeeded();
  anota('la casilla del aviso llega sin marcar y es obligatoria', !(await p.isChecked('#c-acepto_aviso')) && (await p.getAttribute('#c-acepto_aviso', 'required')) !== null);
  anota('el campo trampa no se ve ni se alcanza con el tabulador', !(await p.isVisible('.trampa input')) || (await p.locator('.trampa input').boundingBox())!.x < 0, String(await p.getAttribute('.trampa input', 'tabindex')));
  anota('el teléfono es opcional y el correo no', (await p.getAttribute('#c-telefono', 'required')) === null && (await p.getAttribute('#c-correo', 'required')) !== null);
  await p.fill('#c-nombre', 'Visitante de prueba');
  await p.fill('#c-correo', CORREO);
  await p.fill('#c-empresa', 'Despacho de prueba');
  await p.screenshot({ fullPage: false }).then((b) => guardaCaptura(b, join(salida, 'formulario-escritorio.webp')));
  anota('sin marcar la casilla, el navegador no envía', !(await f.evaluate((x) => (x as HTMLFormElement).checkValidity())));
  await p.check('#c-acepto_aviso');
  await Promise.all([p.waitForURL(/\/formulario$/), p.click('form.formulario button[type="submit"]')]);
  const texto = (await p.textContent('body')) ?? '';
  anota('con la casilla se envía y la respuesta no repite lo escrito', texto.includes('Recibido') && !texto.includes('Visitante de prueba') && !texto.includes(CORREO), texto.slice(0, 120));
  await p.screenshot().then((b) => guardaCaptura(b, join(salida, 'recibido.webp')));
  await p.goto(new URL('/aviso-de-privacidad/', vista).toString());
  anota('el aviso abre como borrador no vigente', ((await p.textContent('body')) ?? '').includes('Borrador no vigente'));
}

async function panelDeContactos(p: Page): Promise<void> {
  await p.goto(`${app}/landing-pages/contactos/turno-25`);
  await p.waitForSelector('[data-prueba="contacto"]');
  const filas = await p.locator('[data-prueba="contacto"]').allTextContents();
  anota('«Contactos» lista lo que dejó el visitante', filas.some((t) => t.includes(CORREO)), `${filas.length} contacto(s)`);
  await p.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(salida, 'contactos.webp')));
  const [descarga] = await Promise.all([p.waitForEvent('download'), p.click('[data-prueba="exporta-contactos"]')]);
  const csv = readFileSync((await descarga.path())!, 'utf8');
  anota('la hoja CSV baja con BOM, el contacto y la fórmula neutralizada', csv.startsWith('﻿') && csv.includes(CORREO) && csv.includes(`"'=HYPERLINK(`) && !csv.includes('",=HYPERLINK('), descarga.suggestedFilename());
  for (let n = await p.locator('[data-prueba="contacto"]').count(); n > 0; n -= 1) {
    await p.locator('[data-prueba="borra-contacto"]').first().click();
    await p.locator('[data-prueba="confirma-borrado"]').first().click();
    await p.waitForFunction((k) => document.querySelectorAll('[data-prueba="contacto"]').length < k, n);
  }
  anota('borrar a petición los quita de la lista', (await p.locator('[data-prueba="contacto"]').count()) === 0 && (await p.isVisible('[data-prueba="sin-contactos"]')));
  const bitacora = (await p.textContent('[data-prueba="bitacora"]')) ?? '';
  anota('la bitácora registra la exportación y los borrados, sin datos personales', /export/i.test(bitacora) && /borr/i.test(bitacora) && !bitacora.includes(CORREO), bitacora.replace(/\s+/g, ' ').slice(0, 160));
  await p.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(salida, 'contactos-borrados.webp')));
}

/** La guía de primer arranque de la capa, ya vista: si no, su ventana tapa la pantalla. */
const GUIA = ['capa:laboratorio:capa/laboratorio/laboratorio/capa/primer-arranque', JSON.stringify({ version: 1, terminado: true, paso: 4, nivel: 'lo-importante', voz: false })] as const;
const b = await chromium.launch();
const errores: string[] = [];
let creada: string | null = null;
try {
  const { id, ruta } = await aprobada();
  creada = id;
  const card = (await panel()).paginas.find((x) => x.landing === id);
  anota('la card de la landing aprobada trae su vista de laboratorio', Boolean(card?.vista), card?.vista ?? '');
  const vista = card!.vista!;
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  await ctx.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }, GUIA);
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  await visitante(p, vista, ruta);
  anota('una fórmula en el nombre se guarda como texto', (await envia(vista, completo({ nombre: '=HYPERLINK("http://x.invalid","clic")', correo: 'formula@ejemplo.invalid' }))) === 200);
  anota('sin la casilla, la galería lo rechaza aunque el navegador no lo frene', (await envia(vista, completo({ acepto_aviso: '' }))) === 422);
  const rafaga = [await envia(vista, completo()), await envia(vista, completo()), await envia(vista, completo())];
  anota('el sexto envío de la hora desde la misma IP se corta', rafaga.join(',') === '200,200,429', rafaga.join(','));
  const movil = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await movil.goto(vista);
  await movil.locator('form.formulario').scrollIntoViewIfNeeded();
  anota('en un teléfono el formulario no desborda a lo ancho', !(await movil.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
  await movil.screenshot().then((b) => guardaCaptura(b, join(salida, 'formulario-telefono.webp')));
  await panelDeContactos(p);
} finally {
  await b.close();
  if (!deja && creada) rmSync(join(rutas().landings, 'turno-25', creada), { recursive: true, force: true });
}
anota('sin errores en la consola', errores.length === 0, errores.slice(0, 3).join(' | '));

console.log('| Paso | Resultado | Detalle |\n|---|---|---|');
for (const [paso, ok, detalle] of resultados) console.log(`| ${paso} | ${ok ? 'sí' : '**NO**'} | ${detalle.replaceAll('|', '/')} |`);
const malos = resultados.filter((r) => !r[1]).length;
console.log(`\n${resultados.length - malos} de ${resultados.length} pasos en verde. Capturas en ${salida}.${deja ? '' : ' La landing creada se borró.'}`);
process.exit(malos ? 1 : 0);
