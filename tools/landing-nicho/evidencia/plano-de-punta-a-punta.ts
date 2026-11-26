/**
 * La validación final de Plano (spec 016, PRP-015 fase 10), de punta a punta en un navegador real (Chromium, Playwright)
 * con la app construida, sesiones de verdad (la Supabase LOCAL del laboratorio, `plano-lab`), el trío con plantillas (sin
 * gasto), el Supervisor en Chromium, el trío del video en local y un Caddy real con certificados de prueba:
 *   0. tres personas sintéticas (@example.com) crean su cuenta; la primera se queda como laboratorio y da de alta a las
 *      otras dos: Ana en Nogal y Sal (aprobar y publicar) y Tere en Turno 25 (aprobar). Cada una ve solo su negocio;
 *   1. Nogal y Sal, en la pantalla: brief → borrador revisado por el Supervisor → pedir el video → ajustar un texto →
 *      comparar las versiones → comentar → revisar → aprobar → el laboratorio la prueba en su vista → publicar en un
 *      dominio de prueba, y Caddy sirve por HTTPS byte por byte lo que se probó;
 *   2. Faro Textil, el mismo flujo conducido por un agente: el laboratorio define su marca y le da la credencial en la
 *      pantalla; por MCP el brief y una página, por el CLI otra (revisión, video, ajuste, comparación, comentario);
 *      aprobar, publicar y dejar la prueba con la credencial, 403 y en la bitácora; las personas aprueban y prueban lo del
 *      agente, y no se publica porque lleva formulario y el aviso de privacidad no está vigente. Otro agente, en Nogal y
 *      Sal por el CLI, ajusta una página que las personas aprueban, prueban y publican;
 *   3. Turno 25: del brief sale un borrador revisado y el video 9:16 y 16:9 con la marca de borrador, su idea y su hoja de
 *      cuadros; se ajusta, se compara, se comenta y se revisa, y no se puede publicar mientras diga POR CONFIRMAR o lleve
 *      formulario sin el aviso de privacidad vigente (reglas del laboratorio del 2026-11-10).
 *
 * Pide: la Supabase del laboratorio arriba (`npx -y supabase@2.118.0 start --workdir tools/landing-nicho/laboratorio`),
 * la app construida contra ella, Docker con `caddy:2-alpine`, Chromium y la voz local del video. Las cuentas sintéticas
 * quedan en esa Supabase local (se vacía con `db reset`); con `--deja` se conservan la carpeta de datos y las capturas.
 * Uso: node evidencia/plano-de-punta-a-punta.ts [--deja]
 */
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import {
  cliComoHerramientas, construidaParaElLaboratorio, espera, hasta, HTTPS, levanta, plano, porHttps, puertoAbierto, servidorMcp, supabaseDelLaboratorio, type Entorno, type Llamada,
} from './_entorno-final.ts';
import { guardaCaptura } from '../../../scripts/lib/captura.mjs';

const deja = process.argv.includes('--deja');
let fallas = 0;
const exige = (nombre: string, ok: boolean, detalle = '') => { if (!ok) fallas += 1; console.log(`${ok ? '✓' : '✗'} ${nombre}${detalle ? ` — ${detalle}` : ''}`); };
const seg = (desde: number) => `${Math.round((Date.now() - desde) / 1000)} s`;
const AJUSTE = 'Sin cambios en tu operación.';
interface Persona { readonly nombre: string; readonly ctx: BrowserContext; readonly p: Page; id: string }
interface Vista { version: { numero: number }; revision: { version: number; veredicto: string } | null; aprobacion: { vigente: boolean } | null; porConfirmar: { ranuras: unknown[]; pendientes: string[] } }
interface PanelApi { negocios: { slug: string }[]; paginas: { inquilino: string; landing: string | null; madre: boolean; titulo: string }[] }
const captura = (p: Page, nombre: string) => p.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(e.datos, 'capturas', `${nombre}.webp`))).catch(() => undefined);
const api = async <T>(x: Persona, ruta: string): Promise<T> => (await (await x.ctx.request.get(`${e.app}/api/landing-pages${ruta}`)).json()) as T;
const vista = (x: Persona, inq: string, id: string) => api<Vista>(x, `/editor/${inq}/${id}`);

/** Una cuenta nueva, por la pantalla de Plano: nombre, correo de dominio reservado y una contraseña de esta corrida. */
async function cuenta(nombre: string): Promise<Persona> {
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  const p = await ctx.newPage();
  p.setDefaultTimeout(60_000);
  await p.goto(`${e.app}/signup?siguiente=%2Flanding-pages`);
  await p.fill('input[name="nombre"]', nombre);
  await p.fill('input[name="correo"]', `plano-${nombre.toLowerCase()}-${randomBytes(4).toString('hex')}@example.com`);
  await p.fill('input[name="contrasena"]', randomBytes(18).toString('base64url'));
  await p.click('[data-prueba="enviar-crear"]');
  await p.waitForURL(/\/landing-pages/);
  await pasaLaGuia(p);
  return { nombre, ctx, p, id: '' };
}

/** La guía de bienvenida de la capa la ve cada persona la primera vez: se recorre como lo haría ella, con «Seguir». */
async function pasaLaGuia(p: Page): Promise<void> {
  const velo = p.locator('.capa-velo[data-capa-ranura="primer-arranque"]');
  await velo.waitFor({ timeout: 10_000 }).catch(() => undefined);
  for (let i = 0; i < 10 && (await velo.count()) > 0; i += 1) {
    await p.locator('[data-capa-boton="primer-arranque-sigue"]').click();
    await espera(300);
  }
}

async function identificador(x: Persona): Promise<string> {
  const l = x.p.locator('[data-prueba="mi-identificador"]');
  await hasta(async () => /^[0-9a-f-]{36}$/.test((await l.textContent()) ?? ''), 30_000, 500);
  return ((await l.textContent()) ?? '').trim();
}

/** El laboratorio da de alta a alguien en un negocio y le da permisos, todo en «Personas y permisos». */
async function daDeAlta(lab: Persona, inq: string, x: Persona, permisos: readonly string[]): Promise<boolean> {
  await lab.p.goto(`${e.app}/landing-pages/acceso/${inq}`);
  await lab.p.fill('[data-prueba="agrega"] input', x.id);
  await lab.p.click('[data-prueba="agrega"] button[type="submit"]');
  const fila = lab.p.locator(`[data-prueba="miembro"][data-usuario="${x.id}"]`);
  await fila.waitFor();
  for (const permiso of permisos) {
    await fila.locator(`[data-prueba="permiso-${permiso}"]`).click();
    await fila.locator(`[data-prueba="permiso-${permiso}"][aria-pressed="true"]`).waitFor();
  }
  return true;
}

interface Funnel { readonly origen: string; readonly conversion: string; readonly objeciones: string }

/**
 * Brief por la pantalla, lleno como lo llenaría alguien del negocio: el negocio, lo que trae por omisión (madre y todos
 * sus nichos) y lo que sabe del funnel. Al terminar, cada página dice cómo la dejó el Supervisor del trío.
 */
async function brief(x: Persona, inq: string, f: Funnel): Promise<{ ok: boolean; tiempo: string; paginas: string[] }> {
  const t = Date.now();
  await x.p.goto(`${e.app}/landing-pages/nueva`);
  const form = x.p.locator('[data-prueba="formulario"]');
  await form.locator('select').selectOption(inq);
  await form.getByLabel('¿De dónde llega la gente?').fill(f.origen);
  await form.getByLabel('¿Qué quieres que haga al final?').fill(f.conversion);
  await form.getByLabel(/¿Qué preguntas frenan la decisión\?/).fill(f.objeciones);
  await x.p.click('[data-prueba="generar"]');
  const avance = x.p.locator('[data-prueba="avance"]');
  await avance.waitFor();
  const ok = await hasta(async () => (await avance.getAttribute('data-estado')) !== 'trabajando', 900_000);
  await captura(x.p, `brief-${inq}`);
  const paginas = await avance.locator('li [data-estado]').evaluateAll((l) => l.map((n) => n.getAttribute('data-estado') ?? ''));
  return { ok, tiempo: seg(t), paginas };
}
const porAprobar = (b: { paginas: string[] }) => b.paginas.length > 0 && b.paginas.every((x) => x === 'aprobada');

async function paginaDe(x: Persona, inq: string, titulo: RegExp): Promise<string> {
  const p = await api<PanelApi>(x, '');
  const todas = p.paginas.filter((y) => y.inquilino === inq && y.landing && !y.madre);
  return (todas.find((y) => titulo.test(y.titulo)) ?? todas[0])?.landing ?? '';
}

async function abreEditor(x: Persona, inq: string, id: string): Promise<void> {
  await x.p.goto(`${e.app}/landing-pages/editor/${inq}/${id}`);
  await x.p.locator('[data-prueba="panel-revision"]').waitFor();
}

/** Ajustar: la primera sección, su bajada (o su primer texto) con una frase más; guarda al salir del campo. */
async function ajusta(x: Persona, inq: string, id: string): Promise<{ ok: boolean; version: number }> {
  const antes = (await vista(x, inq, id)).version.numero;
  await x.p.locator('[data-prueba="seccion"]').first().click();
  const campos = x.p.locator('[data-prueba="campo-texto"]');
  await campos.first().waitFor();
  const bajada = x.p.locator('[data-prueba="campo-texto"][data-ruta$="bajada"]');
  const campo = (await bajada.count()) ? bajada.first() : campos.first();
  await campo.fill(`${(await campo.inputValue()).trim()} ${AJUSTE}`.trim());
  await campo.blur();
  const ok = await hasta(async () => (await vista(x, inq, id)).version.numero === antes + 1, 30_000, 500);
  return { ok, version: antes + 1 };
}

async function compara(x: Persona, a: number, b: number): Promise<boolean> {
  await x.p.locator('[data-prueba="panel-historial"] summary').click();
  for (const n of [a, b]) await x.p.locator(`[data-prueba="version"][data-numero="${n}"] input[type="checkbox"]`).check();
  await x.p.click('[data-prueba="comparar"]');
  return hasta(async () => ((await x.p.locator('[data-prueba="textos-cambiados"]').textContent()) ?? '').includes(AJUSTE), 20_000, 500);
}

async function comenta(x: Persona, texto: string): Promise<boolean> {
  await x.p.fill('[data-prueba="texto-comentario"]', texto);
  await x.p.click('[data-prueba="comentar"]');
  return hasta(async () => (await x.p.locator('[data-prueba="comentario"]', { hasText: texto }).count()) > 0, 20_000, 500);
}

/** «Revisar» en la pantalla: el Supervisor real mide la versión actual en Chromium. */
async function revisa(x: Persona, inq: string, id: string): Promise<string> {
  const v = (await vista(x, inq, id)).version.numero;
  await x.p.click('[data-prueba="revisar"]');
  await hasta(async () => (await vista(x, inq, id)).revision?.version === v, 240_000);
  await x.p.reload();
  return (await vista(x, inq, id)).revision?.veredicto ?? 'sin revisión';
}

async function aprueba(x: Persona): Promise<boolean> {
  await x.p.locator('[data-prueba="aprobar"]:not([disabled])').click();
  return hasta(async () => (await x.p.locator('[data-prueba="estado-aprobacion"][data-estado="aprobada"]').count()) > 0, 30_000, 500);
}

async function agregaDominio(x: Persona, inq: string, dominio: string): Promise<boolean> {
  await x.p.goto(`${e.app}/landing-pages/publicacion/${inq}`);
  await x.p.fill('[data-prueba="nuevo-dominio"]', dominio);
  await x.p.click('[data-prueba="agrega-dominio"] button[type="submit"]');
  const fila = x.p.locator(`[data-prueba="dominio"][data-dominio="${dominio}"]`);
  await fila.waitFor();
  await fila.locator('[data-prueba="verifica-dominio"]').click();
  return hasta(async () => (await x.p.locator(`[data-prueba="dominio"][data-dominio="${dominio}"][data-verificado="true"]`).count()) > 0, 20_000, 500);
}

const abrePublicar = async (x: Persona) => { await x.p.click('[data-prueba="publica"]'); await x.p.locator('[data-prueba="prueba-laboratorio"], [data-prueba="probada"]').first().waitFor(); };

/** El laboratorio abre su vista, la recorre y deja la prueba. Devuelve lo que sirvió la vista, byte por byte. */
async function pruebaElLaboratorio(lab: Persona, inq: string, id: string, nombre: string): Promise<{ ok: boolean; cuerpo: string; ruta: string }> {
  await abreEditor(lab, inq, id);
  await abrePublicar(lab);
  const href = (await lab.p.locator('[data-prueba="prueba-laboratorio"] [data-prueba="vista-laboratorio"]').getAttribute('href')) ?? '';
  // La vista de laboratorio sirve el sitio del negocio; la página está en su ruta, la misma que tendrá publicada.
  const { ruta } = await api<{ ruta: string }>(lab, `/publicacion/${inq}/${id}/previa`);
  const v = await lab.ctx.newPage();
  const r = await v.goto(new URL(ruta, href).href);
  const cuerpo = (await r?.text()) ?? '';
  await captura(v, `vista-laboratorio-${nombre}`);
  await v.close();
  await lab.p.click('[data-prueba="la-probe"]');
  const ok = r?.status() === 200 && await hasta(async () => (await lab.p.locator('[data-prueba="probada"]').count()) > 0, 20_000, 500);
  return { ok, cuerpo, ruta };
}

async function publica(x: Persona, inq: string, id: string, dominio: string): Promise<string> {
  await abreEditor(x, inq, id);
  await abrePublicar(x);
  await x.p.selectOption('[data-prueba="dominio-publicar"]', dominio);
  await x.p.check('[data-prueba="confirma-promesas"]');
  await x.p.click('[data-prueba="boton-publicar"]');
  const url = x.p.locator('[data-prueba="publicada-url"]');
  const motivos = x.p.locator('[data-prueba="motivos-publicar"]');
  await x.p.locator('[data-prueba="publicada-url"], [data-prueba="motivos-publicar"]').first().waitFor({ timeout: 240_000 }).catch(() => undefined);
  if (await url.count()) return ((await url.textContent()) ?? '').trim();
  // No se publicó: lo que dice la pantalla, con sus motivos.
  return `no se publicó: ${((await motivos.locator('xpath=..').textContent().catch(() => '')) ?? '').trim().slice(0, 300)}`;
}

/** Lo publicado, por HTTPS con la autoridad de prueba de Caddy, y una captura en Chromium con el dominio apuntado aquí. */
async function servida(dominio: string, ruta: string, nombre: string): Promise<string> {
  await porHttps(dominio, ruta, null);
  const r = await porHttps(dominio, ruta, e.ca());
  const b = await chromium.launch({ args: [`--host-resolver-rules=MAP ${dominio}:443 127.0.0.1:${HTTPS}`] });
  const p = await (await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 } })).newPage();
  await p.goto(`https://${dominio}${ruta}`).catch(() => undefined);
  await captura(p, `publicada-${nombre}`);
  await b.close();
  return r.status === 200 ? r.cuerpo : `HTTP ${r.status} ${r.error ?? ''}`;
}

async function nogalYSal(lab: Persona, ana: Persona): Promise<void> {
  const N = 'nogal-y-sal';
  const t = Date.now();
  const b = await brief(ana, N, { origen: 'Recomendaciones de otras oficinas y búsquedas en Google', conversion: 'Que pidan una cotización para su oficina', objeciones: '¿Cuánto cuesta por persona?\n¿Llega a tiempo para la junta?' });
  exige('Nogal y Sal: Ana llena el brief en la pantalla y el trío genera las páginas', b.ok && b.paginas.length >= 4, `${b.paginas.length} páginas en ${b.tiempo}`);
  exige('cada borrador sale revisado y aprobado por el Supervisor del trío («Por aprobar»)', porAprobar(b), b.paginas.join(', '));
  const id = await paginaDe(ana, N, /comedores/i);
  await abreEditor(ana, N, id);
  const v1 = await vista(ana, N, id);
  exige('la página entra al editor sin textos POR CONFIRMAR', v1.porConfirmar.ranuras.length === 0, `${v1.porConfirmar.ranuras.length} ranura(s)`);
  await ana.p.click('[data-prueba="pide-video"]');
  exige('pide el video en la pantalla', await hasta(async () => (await ana.p.locator('[data-prueba="encargo-video"]').count()) > 0, 30_000, 500));
  const a = await ajusta(ana, N, id);
  exige('ajusta un texto y queda una versión nueva', a.ok, `versión ${a.version}`);
  exige('compara la 1 con la nueva y ve el cambio', await compara(ana, 1, a.version));
  exige('comenta', await comenta(ana, '¿Le ponemos el horario de entrega más arriba?'));
  const ver = await revisa(ana, N, id);
  exige('pide la revisión y el Supervisor aprueba la versión nueva', ver === 'aprobado', ver);
  exige('Ana, con permiso de aprobar, la aprueba', await aprueba(ana));
  await captura(ana.p, 'editor-nogal-y-sal-aprobada');
  exige('Ana da de alta el dominio de prueba y lo marca verificado', await agregaDominio(ana, N, 'nogal-y-sal.test'));
  await abreEditor(ana, N, id);
  await abrePublicar(ana);
  const motivos = (await ana.p.locator('[data-prueba="motivos-dominio"]').textContent().catch(() => '')) ?? '';
  exige('sin la prueba del laboratorio, Ana no puede publicar ni dejar la prueba', /laboratorio la pruebe/.test(motivos)
    && (await ana.p.locator('[data-prueba="la-probe"]').count()) === 0 && (await ana.p.locator('option[value="nogal-y-sal.test"][disabled]').count()) === 1
    && await ana.p.locator('[data-prueba="boton-publicar"]').isDisabled());
  const prueba = await pruebaElLaboratorio(lab, N, id, N);
  exige('el laboratorio abre su vista de laboratorio y deja la prueba', prueba.ok);
  const url = await publica(ana, N, id, 'nogal-y-sal.test');
  exige('Ana publica en el dominio de prueba', url.startsWith('https://nogal-y-sal.test'), url);
  exige('Caddy sirve por HTTPS byte por byte lo que el laboratorio probó', await servida('nogal-y-sal.test', prueba.ruta, N) === prueba.cuerpo);
  console.log(`  (del brief a publicada, a máquina: ${seg(t)})`);
}

const datosDe = (l: Llamada) => l.datos ?? {};
const textos = (d: Record<string, unknown>) => (d.textos as { bloque: number; campo: string; ruta: string; valor: string | null }[] | undefined) ?? [];

/** Lo que hace el agente sobre una página suya, por MCP o por el CLI: la misma lista, la misma app. */
async function trabajaElAgente(como: string, h: (n: string, a: Record<string, unknown>) => Promise<Llamada>, pagina: string): Promise<void> {
  const v1 = datosDe(await h('plano_pagina', { pagina }));
  const r = datosDe(await h('plano_revisa', { pagina }));
  const rev = r.revision as { veredicto: string; hallazgos: string[] } | null;
  exige(`${como}: pide la revisión y el Supervisor la mide`, Boolean(rev), `${rev?.veredicto ?? 'sin revisión'} ${(rev?.hallazgos ?? []).join(' · ').slice(0, 160)}`);
  exige(`${como}: pide el video`, !(await h('plano_pide_video', { pagina })).error);
  const t = textos(v1).find((x) => x.bloque === 0 && x.campo === 'bajada') ?? textos(v1)[0];
  const a = await h('plano_ajusta', { pagina, base: Number(v1.version), ruta: t?.ruta ?? '', texto: `${(t?.valor ?? '').trim()} ${AJUSTE}`.trim() });
  exige(`${como}: ajusta un texto`, !a.error && Number(datosDe(a).version) === Number(v1.version) + 1, a.error ? a.texto : `versión ${String(datosDe(a).version)}`);
  const c = await h('plano_compara', { pagina, a: Number(v1.version), b: Number(datosDe(a).version) });
  exige(`${como}: compara las dos versiones`, !c.error && c.texto.includes(AJUSTE));
  exige(`${como}: comenta`, !(await h('plano_comenta', { pagina, texto: `Desde ${como}: ¿cambiamos el cierre?` })).error);
  const r2 = datosDe(await h('plano_revisa', { pagina }));
  exige(`${como}: la versión ajustada, revisada`, (r2.revision as { version: number } | null)?.version === Number(datosDe(a).version), String((r2.revision as { veredicto: string } | null)?.veredicto));
}

async function esperaPagina(h: (n: string, a: Record<string, unknown>) => Promise<Llamada>, excepto: readonly string[], titulo: RegExp): Promise<string> {
  let pagina = '';
  await hasta(async () => {
    const ps = (datosDe(await h('plano_paginas', {})).paginas as { pagina: string; titulo: string }[] | undefined) ?? [];
    pagina = ps.find((x) => x.pagina && !excepto.includes(x.pagina) && titulo.test(x.titulo))?.pagina ?? '';
    return Boolean(pagina);
  }, 600_000);
  return pagina;
}

/** El laboratorio da una credencial de agente en «Personas y permisos»: el secreto se lee una vez y se da por guardado. */
async function daCredencial(lab: Persona, inq: string, nombre: string): Promise<string> {
  await lab.p.goto(`${e.app}/landing-pages/acceso/${inq}`);
  await lab.p.fill('[data-prueba="emite"] input', nombre);
  await lab.p.click('[data-prueba="emite"] button[type="submit"]');
  const secreto = ((await lab.p.locator('[data-prueba="secreto"]').textContent()) ?? '').trim();
  await lab.p.click('[data-prueba="secreto-guardado"]');
  return secreto;
}

async function faroTextil(lab: Persona): Promise<void> {
  const S = 'faro-textil';
  // Faro Textil no tiene marca, y sin marca no se genera nada: la define una persona en su página «Marca».
  await lab.p.goto(`${e.app}/landing-pages/marca/${S}`);
  const define = lab.p.locator('[data-prueba="define-marca"]');
  await define.locator('input').fill('azul marino y arena');
  await define.getByRole('button', { name: 'Ver cómo quedaría' }).click();
  await lab.p.click('[data-prueba="confirma-marca"]');
  exige('Faro Textil: el laboratorio define su marca en la pantalla («azul marino y arena»)', await hasta(async () => (await lab.p.locator('[data-prueba="define-marca"]').count()) === 0, 20_000, 500));
  const secreto = await daCredencial(lab, S, 'Hermes (validación final)');
  exige('Faro Textil: el laboratorio da la credencial en la pantalla y se ve una vez', /^plano_ag_/.test(secreto) && (await lab.p.locator('[data-prueba="secreto"]').count()) === 0);

  const m = servidorMcp(e.app, secreto);
  await m.pide('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'validacion-final', version: '1' } });
  // El brief trae la madre y todos los nichos: el Supervisor exige que cada página enlace a las de los demás nichos.
  const gm = await m.llama('plano_genera', { nichos: ['restaurantes', 'escuelas-privadas', 'constructoras'], madre: true, etapas: ['descubre'], origen: 'Ferias de proveedores y recomendaciones', conversion: 'Que pidan muestras de uniformes', objeciones: ['¿Aguanta lavadas diarias?'] });
  exige('MCP: entrega el brief', !gm.error, gm.error ? gm.texto.slice(0, 200) : '');
  const pm = await esperaPagina(m.llama, [], /restaurantes/i);
  exige('MCP: el trío genera la página del agente', Boolean(pm));
  if (!pm) { m.cierra(); return; }
  await trabajaElAgente('MCP', m.llama, pm);

  const cli = cliComoHerramientas(e.app, secreto);
  const g = await plano(e.app, secreto, 'pedido', String(datosDe(gm).pedido ?? ''));
  const estados = ((g.datos?.paginas as { estado: string }[] | undefined) ?? []).map((x) => x.estado);
  exige('CLI: sigue el mismo brief, con sus páginas aprobadas por el Supervisor del trío', g.codigo === 0 && estados.length === 4 && estados.every((x) => x === 'aprobada'), g.errores.trim() || estados.join(', '));
  const pc = await esperaPagina(cli, [pm], /escuelas/i);
  exige('CLI: abre otra página de ese brief', Boolean(pc));
  if (!pc) { m.cierra(); return; }
  await trabajaElAgente('CLI', cli, pc);

  const conCredencial = (metodo: string, ruta: string, cuerpo?: unknown) => fetch(`${e.app}/api/landing-pages${ruta}`, { method: metodo, headers: { authorization: `Bearer ${secreto}`, 'content-type': 'application/json' }, ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }) });
  const ap = await conCredencial('POST', `/editor/${S}/${pm}/aprobacion`, { version: 2 });
  const pu = await conCredencial('POST', `/publicacion/${S}/${pm}`, {});
  const pr = await conCredencial('POST', `/publicacion/${S}/${pm}/prueba`, { version: 2 });
  exige('con la credencial, aprobar, publicar y dejar la prueba: 403', [ap.status, pu.status, pr.status].every((s) => s === 403), `${ap.status}, ${pu.status}, ${pr.status}`);
  exige('y el CLI no tiene cómo aprobar', (await plano(e.app, secreto, 'aprueba', pm)).codigo === 2);
  m.cierra();
  await conLoDelAgente(lab, S, [['MCP', pm], ['CLI', pc]]);
}

/** Las personas con lo que hizo el agente en Faro Textil: lo ven a su nombre, lo aprueban y lo prueban; no se publica. */
async function conLoDelAgente(lab: Persona, S: string, paginas: readonly (readonly [string, string])[]): Promise<void> {
  exige('el laboratorio da de alta el dominio de prueba', await agregaDominio(lab, S, 'faro-textil.test'));
  for (const [como, id] of paginas) {
    await abreEditor(lab, S, id);
    await lab.p.locator('[data-prueba="panel-historial"] summary').click();
    const historial = (await lab.p.locator('[data-prueba="panel-historial"]').textContent()) ?? '';
    exige(`la página del agente por ${como}: su versión y su comentario llevan su nombre`, historial.includes('Hermes (validación final) (agente)')
      && (await lab.p.locator('[data-prueba="comentario"]', { hasText: `Desde ${como}` }).count()) > 0);
    const aprobable = await lab.p.locator('[data-prueba="aprobar"]:not([disabled])').count();
    exige(`la del agente por ${como}: el laboratorio la aprueba`, aprobable > 0 && await aprueba(lab));
    const prueba = await pruebaElLaboratorio(lab, S, id, `${S}-${como}`);
    exige(`la del agente por ${como}: el laboratorio la prueba en su vista`, prueba.ok);
    // Faro Textil capta datos con un formulario («Pide tu muestra») y su aviso de privacidad no está vigente.
    await lab.p.reload();
    await abrePublicar(lab);
    await lab.p.locator('[data-prueba="dominio-publicar"]').waitFor();
    const motivos = await lab.p.locator('option[value="faro-textil.test"][disabled]').count()
      ? await lab.p.locator('[data-prueba="motivos-de-dominio"] li').allTextContents() : [];
    exige(`la del agente por ${como}: no se publica, lleva formulario y el aviso no está vigente (regla del 2026-11-10)`, motivos.some((m) => /aviso de privacidad/.test(m)), motivos.join(' · '));
  }
  await lab.p.goto(`${e.app}/landing-pages/acceso/${S}`);
  const bitacora = lab.p.locator('[data-prueba="bitacora-agentes"]');
  await bitacora.waitFor();
  const rechazadas = await Promise.all(['aprueba', 'publica', 'prueba-laboratorio'].map((a) => bitacora.locator(`[data-accion="${a}"]`, { hasText: 'rechazada (403)' }).count()));
  exige('la bitácora de Faro Textil, en la pantalla, muestra lo que hizo el agente y los tres rechazos', rechazadas.every((n) => n > 0)
    && (await bitacora.locator('[data-accion="ajusta"]').count()) >= 2, rechazadas.join(', '));
  await captura(lab.p, 'agentes-faro-textil');
}

/**
 * Lo que hace un agente llega a publicarse: una credencial de Nogal y Sal, por el CLI, ajusta otra página del brief de
 * Ana y pide su revisión; Ana la aprueba, el laboratorio la prueba y Ana la publica.
 */
async function agenteEnNogal(lab: Persona, ana: Persona): Promise<void> {
  const N = 'nogal-y-sal';
  const secreto = await daCredencial(lab, N, 'Claude Code (validación final)');
  const ps = ((await plano(e.app, secreto, 'paginas')).datos?.paginas as { pagina: string; titulo: string }[] | undefined) ?? [];
  const id = ps.find((x) => /capacitaciones/i.test(x.titulo))?.pagina ?? '';
  exige('Nogal y Sal: otro agente, con su credencial, ve las páginas del brief de Ana por el CLI', Boolean(id));
  const v = (await plano(e.app, secreto, 'pagina', id)).datos ?? {};
  const t = textos(v).find((x) => x.bloque === 0 && x.campo === 'bajada') ?? textos(v)[0];
  const a = await plano(e.app, secreto, 'ajusta', id, '--base', String(v.version), '--ruta', t?.ruta ?? '', '--texto', `${(t?.valor ?? '').trim()} ${AJUSTE}`.trim());
  const r = await plano(e.app, secreto, 'revisa', id);
  const rev = r.datos?.revision as { veredicto: string } | null | undefined;
  exige('CLI: la ajusta y pide su revisión, y el Supervisor aprueba la versión del agente', a.codigo === 0 && rev?.veredicto === 'aprobado', a.errores.trim() || rev?.veredicto);
  await abreEditor(ana, N, id);
  exige('Ana aprueba la versión del agente', await aprueba(ana));
  const prueba = await pruebaElLaboratorio(lab, N, id, `${N}-agente`);
  exige('el laboratorio la prueba en su vista', prueba.ok);
  const url = await publica(ana, N, id, 'nogal-y-sal.test');
  exige('Ana publica lo del agente y Caddy sirve por HTTPS lo probado', url.startsWith('https://nogal-y-sal.test') && await servida('nogal-y-sal.test', prueba.ruta, `${N}-agente`) === prueba.cuerpo, url);
}

/** Turno 25: el video del borrador revisado, en 9:16 y 16:9, con su idea, su hoja de cuadros y la marca de borrador. */
async function turno25Video(tere: Persona, id: string): Promise<void> {
  const T = 'turno-25';
  await abreEditor(tere, T, id);
  // El panel del video lee sus encargos aparte, después de abrir el editor.
  if (!await hasta(async () => (await tere.p.locator('[data-prueba="encargo-video"], [data-prueba="video"]').count()) > 0, 20_000, 500)) { exige('Turno 25: hay un encargo de video que esperar', false); return; }
  // El panel vuelve a mirar solo cada pocos segundos mientras el trío del video trabaja: se espera sin recargar.
  const listo = await hasta(async () => (await tere.p.locator('[data-prueba="video"]').count()) > 0
    || (await tere.p.locator('[data-prueba="encargo-video"]', { hasText: /necesita a una persona|se perdió/ }).count()) > 0, 1_500_000, 5000);
  const video = tere.p.locator('[data-prueba="video"]').first();
  const hay = listo && (await video.count()) > 0;
  const motivo = hay ? '' : ((await tere.p.locator('[data-prueba="encargo-video"]').first().textContent({ timeout: 5000 }).catch(() => '')) ?? '').slice(0, 200);
  exige('Turno 25: el trío del video entrega el video del borrador revisado', hay, motivo);
  if (!hay) return;
  const src = (await video.locator('[data-prueba="reproductor-video"]').getAttribute('src')) ?? '';
  const archivo = async (nombre: string) => { const r = await tere.ctx.request.get(new URL(src.replace('borrador-9x16.mp4', nombre), e.app).href); return { ok: r.status() === 200, tipo: r.headers()['content-type'] ?? '', bytes: (await r.body()).length }; };
  const [v916, v169, hoja] = [await archivo('borrador-9x16.mp4'), await archivo('borrador-16x9.mp4'), await archivo('hoja-9x16.png')];
  exige('en 9:16 y en 16:9, como borrador, con su hoja de cuadros', v916.ok && v169.ok && hoja.ok && v916.tipo.startsWith('video/') && hoja.tipo.startsWith('image/'),
    `${Math.round(v916.bytes / 1024)} KB, ${Math.round(v169.bytes / 1024)} KB, hoja ${Math.round(hoja.bytes / 1024)} KB`);
  const texto = (await video.textContent()) ?? '';
  exige('con su idea y la marca de borrador hasta que se apruebe', texto.includes('La idea:') && /marca de borrador/.test(texto));
  await video.locator('summary', { hasText: 'Hoja de cuadros' }).click().catch(() => undefined);
  await captura(tere.p, 'video-turno-25');
}

async function turno25Resto(tere: Persona, lab: Persona, id: string): Promise<void> {
  const T = 'turno-25';
  await abreEditor(tere, T, id);
  const a = await ajusta(tere, T, id);
  exige('Turno 25: Tere ajusta un texto', a.ok, `versión ${a.version}`);
  exige('compara y comenta', await compara(tere, 1, a.version) && await comenta(tere, '¿Quién confirma los datos del aviso de privacidad?'));
  const ver = await revisa(tere, T, id);
  const faltan = (await vista(tere, T, id)).porConfirmar.pendientes;
  console.log(`  (Turno 25, versión ${a.version}: el Supervisor dice «${ver}»; falta confirmar: ${faltan.join(' · ') || 'nada'})`);
  if (await tere.p.locator('[data-prueba="aprobar"]:not([disabled])').count()) {
    exige('Tere, con permiso de aprobar, la aprueba', await aprueba(tere));
  }
  await captura(tere.p, 'editor-turno-25');
  // Lo que firmó el laboratorio el 2026-11-10: nada POR CONFIRMAR y ningún formulario sin el aviso de privacidad vigente.
  exige('el laboratorio da de alta un dominio de prueba de Turno 25', await agregaDominio(lab, T, 'turno-25.test'));
  // El laboratorio la prueba primero: así lo que queda en contra son solo las reglas, no la falta de la prueba.
  const prueba = await pruebaElLaboratorio(lab, T, id, T);
  exige('el laboratorio abre la vista de laboratorio de Turno 25 y deja la prueba', prueba.ok);
  await lab.p.reload();
  await abrePublicar(lab);
  const motivos = await lab.p.locator('[data-prueba="motivos-de-dominio"] li').allTextContents();
  const usable = (await lab.p.locator('option[value="turno-25.test"]:not([disabled])').count()) > 0;
  exige('aprobada y probada, Turno 25 no se publica: lo frenan las reglas del 2026-11-10', !usable && motivos.some((m) => /POR CONFIRMAR|aviso de privacidad/.test(m)));
  for (const m of motivos) console.log(`    · ${m}`);
  await captura(lab.p, 'publicar-turno-25');
}

const supa = supabaseDelLaboratorio();
if (!construidaParaElLaboratorio(supa.url)) { console.log('✗ la app construida no apunta a la Supabase del laboratorio: construirla con la de plano-lab'); process.exit(1); }
const e: Entorno = await levanta(supa);
mkdirSync(join(e.datos, 'capturas'), { recursive: true });
const nav: Browser = await chromium.launch();
const inicio = Date.now();
try {
  console.log(`Validación final de Plano · app ${e.app} · galería ${e.galeria}\n`);
  exige('la galería, la app y Caddy arrancan', await hasta(async () => (await fetch(`${e.galeria}/api/panel`)).status === 401, 90_000)
    && await hasta(async () => (await fetch(`${e.app}/login`)).status === 200, 90_000) && await puertoAbierto(HTTPS));

  const lab = await cuenta('Laboratorio');
  await lab.p.click('[data-prueba="reclama"]');
  exige('la primera cuenta se queda como laboratorio', await hasta(async () => (await api<PanelApi>(lab, '')).negocios.length >= 3, 30_000, 1000));
  const ana = await cuenta('Ana');
  const tere = await cuenta('Tere');
  ana.id = await identificador(ana);
  tere.id = await identificador(tere);
  exige('Ana y Tere entran y ven su identificador para el laboratorio', Boolean(ana.id && tere.id && ana.id !== tere.id));
  await daDeAlta(lab, 'nogal-y-sal', ana, ['aprueba', 'publica']);
  await daDeAlta(lab, 'turno-25', tere, ['aprueba']);
  const deAna = (await api<PanelApi>(ana, '')).negocios.map((n) => n.slug);
  const deTere = (await api<PanelApi>(tere, '')).negocios.map((n) => n.slug);
  exige('el laboratorio las da de alta con sus permisos; cada una ve solo su negocio', deAna.join() === 'nogal-y-sal' && deTere.join() === 'turno-25', `${deAna.join()} · ${deTere.join()}`);

  // Turno 25 primero: su video tarda, y corre mientras sigue lo demás.
  const t = await brief(tere, 'turno-25', { origen: 'Contadores que nos recomiendan y LinkedIn', conversion: 'Que agenden un diagnóstico', objeciones: '¿Mis documentos salen de mi servidor?\n¿Cuánto tarda en estar listo?' });
  exige('Turno 25: Tere llena el brief y el trío genera las páginas', t.ok && t.paginas.length > 0, `${t.paginas.length} páginas en ${t.tiempo}`);
  exige('cada borrador de Turno 25 sale aprobado por el Supervisor del trío («Por aprobar»)', porAprobar(t), t.paginas.join(', '));
  const t25 = await paginaDe(tere, 'turno-25', /./);
  await abreEditor(tere, 'turno-25', t25);
  await tere.p.click('[data-prueba="pide-video"]');
  const panelVideo = tere.p.locator('[data-prueba="panel-video"]');
  await hasta(async () => (await panelVideo.locator('[data-prueba="encargo-video"], [role="alert"]').count()) > 0, 30_000, 500);
  const avisoVideo = (await panelVideo.locator('[role="alert"]').textContent().catch(() => '')) ?? '';
  exige('Tere pide el video de Turno 25 en la pantalla', (await panelVideo.locator('[data-prueba="encargo-video"]').count()) > 0, avisoVideo.slice(0, 240));

  // Cada parte sigue aunque otra caiga: son negocios distintos.
  const parte = async (nombre: string, x: Persona, f: () => Promise<void>) => {
    try { await f(); } catch (err) { exige(`${nombre}: se detuvo`, false, String((err as Error).message ?? err).split('\n')[0]!.slice(0, 240)); await captura(x.p, `fallo-${nombre}`); }
  };
  await parte('nogal-y-sal', ana, () => nogalYSal(lab, ana));
  await parte('faro-textil', lab, () => faroTextil(lab));
  await parte('agente-en-nogal-y-sal', lab, () => agenteEnNogal(lab, ana));
  await parte('turno-25-video', tere, () => turno25Video(tere, t25));
  await parte('turno-25', tere, () => turno25Resto(tere, lab, t25));

  // El video de Nogal y Sal: su marca no trae archivos de fuente, y el video solo usa las que trae la marca.
  await abreEditor(ana, 'nogal-y-sal', await paginaDe(ana, 'nogal-y-sal', /comedores/i));
  const encargo = ((await ana.p.locator('[data-prueba="encargo-video"]').first().textContent().catch(() => '')) ?? '').trim();
  console.log(`  (video de Nogal y Sal: ${encargo.slice(0, 220) || 'sin encargo a la vista'})`);
} finally {
  await nav.close().catch(() => undefined);
  await espera(300);
  await e.cierra(deja);
}

console.log(`\n${fallas === 0 ? 'Todo en verde' : `${fallas} falla(s)`} en ${seg(inicio)}. Caddy apagado.${deja ? ` Datos y capturas: ${e.datos}` : ''}`);
process.exit(fallas === 0 ? 0 : 1);
