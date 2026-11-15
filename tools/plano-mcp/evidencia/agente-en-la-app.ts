/**
 * La validación de la fase 8 (spec 016, PRP-015), de punta a punta con la app de verdad: Next construido y arrancado
 * (`next start`), el laboratorio (trío con plantillas, sin gasto, y la galería) en una carpeta de datos nueva, y un agente
 * que entra **por la app** con su credencial, por MCP y por el CLI `plano`:
 *   1. el laboratorio le da la credencial a un agente de Nogal y Sal; a alguien del negocio, el permiso de aprobar;
 *   2. por MCP: ve sus páginas, genera desde un brief (el trío de verdad, con plantillas), abre la página, la ajusta, la
 *      comenta, pide la revisión del Supervisor (Chromium) y pide su video (con `--video`, espera al trío del video:
 *      Nogal y Sal usa fuentes del sistema sin archivo, así que su video se escala con ese motivo, como el de una persona);
 *   3. por CLI: lo mismo en corto (ver, abrir, comentar);
 *   4. aprobar, publicar y descargar el video final, pedidos a mano a la app con la credencial: 403 los tres;
 *   5. la página de otro negocio (Sonrisa Norte) no existe para él: 404;
 *   6. la persona del negocio revoca la credencial: lo siguiente, por MCP y por CLI, 401;
 *   7. la bitácora del negocio tiene cada paso con su resultado, también los rechazados.
 *
 * Las personas hablan con la galería con la firma de la app (la llave del laboratorio): con la sesión de Supabase no se
 * puede iniciar sesión desde un guion. El agente, en cambio, va siempre por la app.
 *
 * Pide la app construida (`npm run build`), Chromium del laboratorio y, con `--video`, la voz local del video.
 * Uso: node evidencia/agente-en-la-app.ts [--video] [--deja]
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { createInterface } from 'node:readline';
import { join, resolve } from 'node:path';
import { CABECERA_PERSONA, firmaPersona } from '../../landing-nicho/dist/sesion/index.js';

const REPO = resolve(import.meta.dirname, '../../..');
const CLI = join(import.meta.dirname, '../src/cli.ts');
const conVideo = process.argv.includes('--video');
const deja = process.argv.includes('--deja');
const A = 'nogal-y-sal';
const B = 'sonrisa-norte';
const LAB = '30000000-0000-4000-8000-00000000000a';
const ANA = '30000000-0000-4000-8000-0000000000a1';
let fallas = 0;
const exige = (nombre: string, ok: boolean, detalle = '') => { if (!ok) fallas += 1; console.log(`${ok ? '✓' : '✗'} ${nombre}${detalle ? ` — ${detalle}` : ''}`); };
const espera = (ms: number) => new Promise((ok) => { setTimeout(ok, ms); });
const puertoLibre = () => new Promise<number>((ok, mal) => { const s = createServer(); s.once('error', mal); s.listen(0, '127.0.0.1', () => { const p = (s.address() as { port: number }).port; s.close(() => { ok(p); }); }); });

if (!existsSync(join(REPO, '.next', 'BUILD_ID'))) { console.log('✗ falta la app construida (npm run build)'); process.exit(1); }

const datos = mkdtempSync(join(tmpdir(), 'plano-agentes-'));
// La matriz de la corrida del laboratorio, vacía: aquí todas las páginas nacen de un pedido.
mkdirSync(join(datos, 'salida'), { recursive: true });
writeFileSync(join(datos, 'salida', 'matriz.json'), JSON.stringify({ filas: [], solicitudes: [], gasto: { usd: 0, llamadas: 0 } }));
const llave = randomBytes(32).toString('base64url');
const puertoGaleria = await puertoLibre();
const puertoApp = await puertoLibre();
const galeria = `http://127.0.0.1:${puertoGaleria}`;
const app = `http://127.0.0.1:${puertoApp}`;
const hijos: ChildProcess[] = [];
const entorno = (extra: Record<string, string>): NodeJS.ProcessEnv => ({ NODE_ENV: 'development', PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', ...extra });

async function hasta(nombre: string, f: () => Promise<boolean>, ms: number): Promise<boolean> {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { if (await f().catch(() => false)) return true; await espera(3000); }
  console.log(`  (no llegó: ${nombre})`);
  return false;
}

const persona = (usuario: string, metodo: string, ruta: string, cuerpo?: unknown) => fetch(`${galeria}${ruta}`, {
  method: metodo, headers: { 'content-type': 'application/json', [CABECERA_PERSONA]: firmaPersona(llave, usuario, metodo, ruta) },
  ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
});

function servidorMcp(credencial: string) {
  const p = spawn(process.execPath, [CLI, 'mcp'], { env: entorno({ PLANO_URL: app, PLANO_CREDENCIAL: credencial }), stdio: ['pipe', 'pipe', 'inherit'] });
  const esperando = new Map<number, (r: { result: { content: { text: string }[]; isError?: boolean } }) => void>();
  createInterface({ input: p.stdout! }).on('line', (l) => { const r = JSON.parse(l) as { id: number }; esperando.get(r.id)?.(r as never); esperando.delete(r.id); });
  let id = 0;
  const pide = (method: string, params: unknown = {}) => new Promise<{ result: { content: { text: string }[]; isError?: boolean } }>((ok) => { id += 1; esperando.set(id, ok); p.stdin!.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`); });
  const llama = async (name: string, args: Record<string, unknown> = {}) => {
    const r = await pide('tools/call', { name, arguments: args });
    const t = r.result.content[0]!.text;
    return { error: r.result.isError === true, texto: t, datos: (() => { try { return JSON.parse(t) as Record<string, unknown>; } catch { return null; } })() };
  };
  return { pide, llama, cierra: () => { p.stdin!.end(); p.kill(); } };
}

const plano = (credencial: string, ...args: string[]) => new Promise<{ codigo: number | null; salida: string; errores: string }>((ok) => {
  const p = spawn(process.execPath, [CLI, ...args], { env: entorno({ PLANO_URL: app, PLANO_CREDENCIAL: credencial }), stdio: 'pipe' });
  let salida = ''; let errores = '';
  p.stdout.on('data', (d: Buffer) => { salida += d.toString(); });
  p.stderr.on('data', (d: Buffer) => { errores += d.toString(); });
  p.on('close', (codigo: number | null) => { ok({ codigo, salida, errores }); });
});

try {
  console.log(`Evidencia de la fase 8 · app ${app} · galería ${galeria} · datos ${datos}\n`);
  // El laboratorio (trío con plantillas y galería) y la app, con la misma llave y sin ninguna de Supabase.
  hijos.push(spawn(process.execPath, [join(REPO, 'tools/landing-nicho/servicios/laboratorio.ts'), String(puertoGaleria)], {
    cwd: join(REPO, 'tools/landing-nicho'), env: entorno({ LANDING_DATOS: datos, LANDING_GALERIA_LLAVE: llave }), stdio: 'ignore',
  }));
  hijos.push(spawn(join(REPO, 'node_modules/.bin/next'), ['start', '-p', String(puertoApp), '-H', '127.0.0.1'], {
    cwd: REPO, env: entorno({ NODE_ENV: 'production', LANDING_LABORATORIO_URL: galeria, LANDING_GALERIA_LLAVE: llave }), stdio: 'ignore',
  }));
  exige('la galería del laboratorio arranca', await hasta('galería', async () => (await fetch(`${galeria}/api/panel`)).status === 401, 90_000));
  exige('la app construida arranca', await hasta('app', async () => (await fetch(`${app}/api/landing-pages`)).status > 0, 90_000));

  // 1. Las personas, con la firma de la app: el laboratorio, alguien del negocio con permiso de aprobar y la credencial.
  exige('el laboratorio se reclama', (await persona(LAB, 'POST', '/api/acceso/reclama')).status === 200);
  await persona(LAB, 'POST', `/api/acceso/${A}`, { accion: 'agrega', usuario: ANA, rol: 'dueno' });
  exige('alguien de Nogal y Sal con permiso de aprobar', (await persona(LAB, 'POST', `/api/acceso/${A}`, { accion: 'otorga', usuario: ANA, permiso: 'aprueba' })).status === 200);
  const deB = await (await persona(LAB, 'POST', '/api/landings/plantilla', { inquilino: B, nicho: 'ortodoncia', etapa: 'descubre', diseno: 'mosaico', pedido: randomUUID() })).json() as { landing?: { id: string }; id?: string };
  const paginaB = deB.landing?.id ?? deB.id ?? '';
  exige('una página de otro negocio (Sonrisa Norte), de plantilla', /^[0-9a-f-]{36}$/.test(paginaB));
  const dada = await persona(LAB, 'POST', `/api/agentes/${A}`, { accion: 'emite', nombre: 'Hermes (evidencia)' });
  const { nueva } = (await dada.json()) as { nueva: { credencial: { id: string }; secreto: string } };
  exige('el laboratorio da la credencial y el secreto sale una vez, sin caché', dada.status === 201 && dada.headers.get('cache-control') === 'no-store' && /^plano_ag_/.test(nueva.secreto));
  const secreto = nueva.secreto;

  // 2. Por MCP, por la app.
  const m = servidorMcp(secreto);
  const ini = await m.pide('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'evidencia', version: '1' } }) as unknown as { result: { serverInfo: { name: string } } };
  const herramientas = ((await m.pide('tools/list')) as unknown as { result: { tools: { name: string }[] } }).result.tools.map((t) => t.name);
  exige('MCP: doce herramientas, ninguna de aprobar, publicar ni entregar', ini.result.serverInfo.name === 'plano' && herramientas.length === 12 && !herramientas.some((n) => /aprueba|publica|entrega/.test(n)), herramientas.join(', '));
  const paginas = await m.llama('plano_paginas');
  exige('MCP: ve solo su negocio', (paginas.datos?.negocio as { slug?: string } | null)?.slug === A, paginas.error ? paginas.texto : '');
  const pedido = await m.llama('plano_genera', { nichos: ['comedores-de-oficina'], etapas: ['descubre'] });
  exige('MCP: genera desde un brief', !pedido.error, pedido.error ? pedido.texto : String(pedido.datos?.pedido));
  let pagina = '';
  const inicio = Date.now();
  await hasta('la página generada', async () => {
    const p = await m.llama('plano_paginas');
    pagina = ((p.datos?.paginas as { pagina: string }[] | undefined) ?? [])[0]?.pagina ?? '';
    return Boolean(pagina);
  }, 300_000);
  exige('el trío la genera y entra al almacén como página editable', Boolean(pagina), `${Math.round((Date.now() - inicio) / 1000)} s`);
  const v1 = await m.llama('plano_pagina', { pagina });
  const base = Number(v1.datos?.version ?? 0);
  const titular = ((v1.datos?.textos as { bloque: number; campo: string; ruta: string }[] | undefined) ?? []).find((t) => t.bloque === 0 && t.campo === 'titular');
  exige('MCP: abre la página con sus textos', base >= 1 && Boolean(titular), v1.error ? v1.texto : `versión ${base}`);
  const v2 = await m.llama('plano_ajusta', { pagina, base, ruta: titular?.ruta ?? '', texto: 'Comida para tu oficina, resuelta antes del mediodía' });
  exige('MCP: la ajusta y la versión dice qué agente la hizo', !v2.error && (v2.datos?.historial as { agente: string | null }[] | undefined)?.[0]?.agente === 'Hermes (evidencia)', v2.error ? v2.texto : `versión ${String(v2.datos?.version)}`);
  const c = await m.llama('plano_comenta', { pagina, bloque: 0, texto: '¿Va el horario de entrega en el titular?' });
  exige('MCP: comenta', !c.error && ((c.datos?.comentarios as { de: string }[] | undefined) ?? []).some((x) => x.de === 'el agente Hermes (evidencia)'));
  const t0 = Date.now();
  const r = await m.llama('plano_revisa', { pagina });
  const rev = r.datos?.revision as { version: number; veredicto: string; reglas: string; hallazgos: string[] } | null | undefined;
  exige('MCP: el Supervisor real revisa la versión actual (y no aprueba nada)', !r.error && rev?.version === base + 1 && r.datos?.aprobada === false, r.error ? r.texto : `${rev?.veredicto} ${rev?.reglas} en ${Math.round((Date.now() - t0) / 1000)} s`);
  for (const h of rev?.hallazgos ?? []) console.log(`    · ${h.slice(0, 220)}`);
  const vid = await m.llama('plano_pide_video', { pagina });
  exige('MCP: pide el video de la versión actual', !vid.error, vid.texto.slice(0, 200));
  if (conVideo && !vid.error) {
    let estado = '';
    let motivo = '';
    await hasta('el video', async () => {
      const v = await m.llama('plano_videos', { pagina });
      const e = ((v.datos?.encargos as { estado: string; motivo: string | null; intentos: number }[] | undefined) ?? [])[0];
      estado = e?.estado ?? '';
      motivo = `${e?.intentos ?? 0} intento(s)${e?.motivo ? `: ${e.motivo}` : ''}`;
      return ['aprobada', 'escalada', 'perdido'].includes(estado);
    }, 600_000);
    // Visto el 2026-11-14: los negocios sintéticos usan fuentes del sistema, sin archivo, y el render solo usa las que
    // trae la marca; su video se escala con ese motivo, lo pida una persona o un agente. Aquí se exige que el encargo
    // del agente recorra el trío del video de verdad hasta su final, con su motivo.
    exige('el trío del video atiende el encargo del agente hasta el final (aprobado, o escalado con su motivo)', estado === 'aprobada' || (estado === 'escalada' && motivo.includes(':')), `${estado}, ${motivo}`);
  }

  // 3. Por CLI.
  const cp = await plano(secreto, 'paginas');
  const cg = await plano(secreto, 'pagina', pagina);
  const cc = await plano(secreto, 'comenta', pagina, 'Desde la línea de comandos: ¿cambiamos el cierre?');
  exige('CLI: ve, abre y comenta', cp.codigo === 0 && cg.codigo === 0 && cc.codigo === 0, [cp, cg, cc].map((x) => x.errores.trim()).filter(Boolean).join(' · '));
  exige('la credencial no se imprime', ![cp, cg, cc].some((x) => x.salida.includes(secreto) || x.errores.includes(secreto)));

  // 4. Lo prohibido, a mano por la app con la credencial.
  const conCredencial = (metodo: string, ruta: string, cuerpo?: unknown) => fetch(`${app}/api/landing-pages${ruta}`, { method: metodo, headers: { authorization: `Bearer ${secreto}`, 'content-type': 'application/json' }, ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }) });
  const aprueba = await conCredencial('POST', `/editor/${A}/${pagina}/aprobacion`, { version: base + 1 });
  const publica = await conCredencial('POST', `/publicacion/${A}/${pagina}`, {});
  const entrega = await conCredencial('GET', `/videos/${A}/${pagina}/video-comedores-v2-00000000/final-9x16.mp4`);
  exige('aprobar, publicar y descargar el video final: 403 los tres', [aprueba.status, publica.status, entrega.status].every((s) => s === 403), `${aprueba.status}, ${publica.status}, ${entrega.status}`);
  exige('los contactos: 403', (await conCredencial('GET', `/contactos/${A}`)).status === 403);
  // Sin la forma de una credencial no hay atajo: es una petición sin sesión (401, o 503 en esta app sin Supabase).
  const inventada = (await fetch(`${app}/api/landing-pages`, { headers: { authorization: 'Bearer plano_ag_inventada' } })).status;
  exige('algo que no es una credencial no entra', [401, 503].includes(inventada), String(inventada));

  // 5. Otro negocio.
  exige('la página de otro negocio no existe para él', (await conCredencial('GET', `/editor/${B}/${paginaB}`)).status === 404);

  // 6. La revoca alguien del negocio con permiso de aprobar.
  exige('la revoca alguien del negocio con permiso de aprobar', (await persona(ANA, 'POST', `/api/agentes/${A}`, { accion: 'revoca', credencial: nueva.credencial.id })).status === 200);
  const tras = await m.llama('plano_paginas');
  const trasCli = await plano(secreto, 'paginas');
  exige('revocada: lo siguiente se rechaza por MCP y por CLI', tras.error && /401/.test(tras.texto) && trasCli.codigo === 1, tras.texto.slice(0, 120));
  m.cierra();

  // 7. La bitácora del negocio.
  const b = ((await (await persona(ANA, 'GET', `/api/agentes/${A}`)).json()) as { bitacora: { accion: string; resultado: string }[] }).bitacora;
  const acciones = new Set(b.map((x) => x.accion));
  exige('la bitácora tiene cada paso, con su resultado', ['lista', 'genera', 'lee', 'ajusta', 'comenta', 'pide-revision', 'pide-video'].every((a) => acciones.has(a)));
  exige('y los tres intentos prohibidos, rechazados', ['aprueba', 'publica', 'entrega-video'].every((a) => b.some((x) => x.accion === a && x.resultado.startsWith('rechazada (403)'))));
  exige('y lo que intentó ya revocada', b.filter((x) => x.resultado === 'rechazada (401): la credencial está revocada').length >= 2);
  console.log(`\nBitácora de Nogal y Sal (${b.length} filas, lo último primero):`);
  for (const x of b.slice(0, 40)) console.log(`    ${x.accion.padEnd(16)} ${x.resultado}`);
} finally {
  for (const h of hijos) h.kill('SIGTERM');
  await espera(500);
  if (!deja) rmSync(datos, { recursive: true, force: true });
}

console.log(`\n${fallas === 0 ? 'Todo en verde' : `${fallas} falla(s)`}.`);
process.exit(fallas === 0 ? 0 : 1);
