/**
 * La validación de la fase 9 de Plano (spec 016, PRP-015; RF-5, RF-23, RF-68 y RF-69), de punta a punta con el trío
 * (plantillas, sin gasto), el Supervisor real en Chromium, la galería en una carpeta de datos nueva y un Caddy real con
 * certificados de prueba:
 *   1. el trío genera las páginas de Nogal y Sal (marca ficticia) desde un brief; el Supervisor revisa una y una persona
 *      del laboratorio con el permiso la aprueba;
 *   2. sin la prueba del laboratorio de esa huella, ningún dominio se puede usar y publicar responde 422 con el motivo;
 *   3. alguien del cliente no puede dejar la prueba; la persona del laboratorio abre la vista de laboratorio y la deja;
 *   4. con la prueba, se publica, y Caddy sirve por HTTPS **byte por byte lo que se probó** en la vista de laboratorio;
 *   5. alguien del cliente sin el permiso de publicar no publica (RF-5);
 *   6. una versión nueva, aprobada, no se publica con la prueba de la anterior: hay que probarla otra vez.
 *
 * Las personas hablan con la galería con la firma de la app (la llave de esta corrida): desde un guion no hay sesión de
 * Supabase. Pide Docker con `caddy:2-alpine` y Chromium. Caddy corre con `--network host`, solo en 127.0.0.1, y monta
 * las fotos solo para leer; al final se apaga y la carpeta se borra (con `--deja` se conserva).
 *
 * Uso: node evidencia/prueba-laboratorio-caddy.ts [--deja]
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { request as http } from 'node:http';
import { request as https } from 'node:https';
import { createServer, connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { VistaEditor } from '../dist/editor/index.js';
import { CABECERA_PERSONA, firmaPersona } from '../dist/sesion/index.js';

const REPO = resolve(import.meta.dirname, '../../..');
const N = 'nogal-y-sal';
const DOMINIO = 'nogal-y-sal.test';
const CONTENEDOR = 'lp-caddy-prueba-laboratorio';
const HTTPS = 8443;
const LAB = '50000000-0000-4000-8000-00000000000a';
const ANA = '50000000-0000-4000-8000-0000000000a1';
const deja = process.argv.includes('--deja');
let fallas = 0;
const exige = (nombre: string, ok: boolean, detalle = '') => { if (!ok) fallas += 1; console.log(`${ok ? '✓' : '✗'} ${nombre}${detalle ? ` — ${detalle}` : ''}`); };
const espera = (ms: number) => new Promise((ok) => { setTimeout(ok, ms); });
const puertoLibre = () => new Promise<number>((ok, mal) => { const s = createServer(); s.once('error', mal); s.listen(0, '127.0.0.1', () => { const p = (s.address() as { port: number }).port; s.close(() => { ok(p); }); }); });

const datos = mkdtempSync(join(tmpdir(), 'plano-prueba-'));
mkdirSync(join(datos, 'salida'), { recursive: true });
writeFileSync(join(datos, 'salida', 'matriz.json'), JSON.stringify({ filas: [], solicitudes: [], gasto: { usd: 0, llamadas: 0 } }));
const sitios = join(datos, 'sitios-publicados');
mkdirSync(sitios, { recursive: true });
const llave = randomBytes(32).toString('base64url');
const puerto = await puertoLibre();
const galeria = `http://127.0.0.1:${puerto}`;
let lab: ChildProcess | null = null;

async function como<T>(usuario: string, metodo: string, ruta: string, cuerpo?: unknown): Promise<{ status: number; datos: T }> {
  const r = await fetch(`${galeria}${ruta}`, {
    method: metodo, headers: { 'content-type': 'application/json', [CABECERA_PERSONA]: firmaPersona(llave, usuario, metodo, ruta) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
  });
  return { status: r.status, datos: (await r.json().catch(() => ({}))) as T };
}

/** Lo que sirve la vista de laboratorio: su propio origen local, por `Host`. */
function vistaDeLaboratorio(landing: string, ruta: string): Promise<{ status: number; cuerpo: string }> {
  return new Promise((ok) => {
    const r = http({ host: '127.0.0.1', port: puerto, path: ruta, headers: { host: `${N}--${landing}.localhost:${puerto}` } }, (res) => {
      const partes: Buffer[] = [];
      res.on('data', (p: Buffer) => partes.push(p));
      res.on('end', () => { ok({ status: res.statusCode ?? 0, cuerpo: Buffer.concat(partes).toString('utf8') }); });
    });
    r.on('error', () => { ok({ status: 0, cuerpo: '' }); });
    r.end();
  });
}

function porHttps(ruta: string, ca: string | null): Promise<{ status: number; cuerpo: string; error: string | null }> {
  return new Promise((ok) => {
    const r = https({ host: '127.0.0.1', port: HTTPS, path: ruta, servername: DOMINIO, headers: { host: DOMINIO }, ...(ca ? { ca } : { rejectUnauthorized: false }) }, (res) => {
      const partes: Buffer[] = [];
      res.on('data', (p: Buffer) => partes.push(p));
      res.on('end', () => { ok({ status: res.statusCode ?? 0, cuerpo: Buffer.concat(partes).toString('utf8'), error: null }); });
    });
    r.on('error', (e) => { ok({ status: 0, cuerpo: '', error: e.message }); });
    r.end();
  });
}

async function abierto(p: number): Promise<boolean> {
  for (let i = 0; i < 60; i += 1) {
    if (await new Promise<boolean>((ok) => { const s = connect(p, '127.0.0.1', () => { s.end(); ok(true); }); s.on('error', () => { ok(false); }); })) return true;
    await espera(500);
  }
  return false;
}

interface Previa { version: number; ruta: string; promesas: string[]; dominios: { dominio: string; motivos: string[] }[]; laboratorio: { probada: { por: string } | null; vista: string | null; puedeProbar: boolean } }
const previaDe = async (quien: string, id: string) => (await como<Previa>(quien, 'GET', `/api/publicacion/${N}/${id}/previa`)).datos;
const motivosDe = (p: Previa) => p.dominios.find((d) => d.dominio === DOMINIO)?.motivos ?? ['sin dominio'];

async function revisaYAprueba(id: string): Promise<{ version: number; veredicto: string; hallazgos: string }> {
  const r = (await como<VistaEditor>(LAB, 'POST', `/api/landings/${N}/${id}/revision`, {})).datos;
  const hallazgos = (r.revision?.hallazgos ?? []).map((h) => `${h.regla}: ${h.evidencia}`).join(' · ');
  if (r.revision?.veredicto === 'aprobado') await como(LAB, 'POST', `/api/landings/${N}/${id}/aprobacion`, { version: r.version.numero });
  return { version: r.version.numero, veredicto: r.revision?.veredicto ?? 'sin revisión', hallazgos };
}

try {
  console.log(`Evidencia de la fase 9 · galería ${galeria} · datos ${datos}\n`);
  lab = spawn(process.execPath, [join(REPO, 'tools/landing-nicho/servicios/laboratorio.ts'), String(puerto)], {
    cwd: join(REPO, 'tools/landing-nicho'), stdio: 'ignore',
    env: { NODE_ENV: 'development', PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', LANDING_DATOS: datos, LANDING_GALERIA_LLAVE: llave } as NodeJS.ProcessEnv,
  });
  let arriba = false;
  for (let i = 0; i < 90 && !arriba; i += 1) { arriba = await fetch(`${galeria}/api/panel`).then((r) => r.status === 401, () => false); if (!arriba) await espera(1000); }
  exige('la galería del laboratorio arranca', arriba);
  exige('el laboratorio se reclama', (await como(LAB, 'POST', '/api/acceso/reclama')).status === 200);
  await como(LAB, 'POST', `/api/acceso/${N}`, { accion: 'agrega', usuario: ANA, rol: 'dueno' });

  // 1. El trío genera desde un brief (los tres nichos y la madre: así cada página enlaza a las demás).
  const brief = { inquilino: N, madre: true, nichos: ['comedores-de-oficina', 'capacitaciones-y-juntas', 'eventos-de-empresa'], etapas: ['descubre'], contexto: { origen: '', conversion: '', objeciones: [] } };
  exige('el brief entra al trío', (await como(LAB, 'POST', '/api/pedidos', brief)).status === 201);
  let id = '';
  const inicio = Date.now();
  for (let i = 0; i < 100 && !id; i += 1) {
    const p = (await como<{ paginas: { landing: string | null; titulo: string; madre: boolean; estado: string }[] }>(LAB, 'GET', '/api/panel')).datos;
    const todas = p.paginas.filter((x) => x.landing);
    if (todas.length >= 4) id = todas.find((x) => !x.madre && /comedores/i.test(x.titulo))?.landing ?? todas.find((x) => !x.madre)?.landing ?? '';
    if (!id) await espera(3000);
  }
  exige('el trío genera las cuatro páginas y entran como editables', Boolean(id), `${Math.round((Date.now() - inicio) / 1000)} s`);
  const v = (await como<VistaEditor>(LAB, 'GET', `/api/landings/${N}/${id}`)).datos;
  exige('la página no tiene nada POR CONFIRMAR', v.porConfirmar.ranuras.length === 0, `${v.porConfirmar.ranuras.length} ranura(s)`);
  const a1 = await revisaYAprueba(id);
  exige('el Supervisor real la aprueba y el laboratorio la aprueba', a1.veredicto === 'aprobado', a1.hallazgos);

  await como(LAB, 'POST', `/api/publicacion/${N}/dominios`, { hostname: DOMINIO });
  await como(LAB, 'POST', `/api/publicacion/${N}/dominios/${DOMINIO}/verifica`);

  // 2. Sin la prueba del laboratorio no se publica.
  const antes = await previaDe(LAB, id);
  exige('sin la prueba, el dominio no se puede usar y lo dice (RF-68)', motivosDe(antes).some((m) => /laboratorio la pruebe/.test(m)), motivosDe(antes).join(' · '));
  exige('la previa trae la vista de laboratorio y que quien mira la puede probar', Boolean(antes.laboratorio.vista) && antes.laboratorio.puedeProbar && antes.laboratorio.probada === null);
  const sinProbar = await como<{ motivos?: string[] }>(LAB, 'POST', `/api/publicacion/${N}/${id}`, { dominio: DOMINIO, version: a1.version, promesas: antes.promesas });
  exige('publicar sin la prueba: 422 con el motivo', sinProbar.status === 422 && (sinProbar.datos.motivos ?? []).some((m) => /laboratorio la pruebe/.test(m)));

  // 3. La prueba: no la deja alguien del cliente; la persona del laboratorio abre la vista y la deja.
  exige('alguien del cliente no ve el botón ni deja la prueba', !(await previaDe(ANA, id)).laboratorio.puedeProbar
    && (await como(ANA, 'POST', `/api/publicacion/${N}/${id}/prueba`, { version: a1.version })).status === 403);
  const vista = await vistaDeLaboratorio(id, antes.ruta);
  exige('la vista de laboratorio sirve la versión aprobada', vista.status === 200 && vista.cuerpo.includes('<html'), `HTTP ${vista.status}`);
  const probada = await como<{ prueba?: { por: string; huella: string } }>(LAB, 'POST', `/api/publicacion/${N}/${id}/prueba`, { version: a1.version });
  exige('la persona del laboratorio deja la prueba, con la huella aprobada', probada.status === 201 && probada.datos.prueba?.por === LAB, probada.datos.prueba?.huella.slice(0, 12));
  const tras = await previaDe(ANA, id);
  exige('con la prueba, ningún motivo en contra, y el cliente ve que se probó', motivosDe(tras).length === 0 && tras.laboratorio.probada?.por === LAB, motivosDe(tras).join(' · '));

  // 5 (antes de publicar). Sin el permiso de publicar, alguien del cliente no publica.
  exige('alguien del cliente sin el permiso de publicar no publica (RF-5)', (await como(ANA, 'POST', `/api/publicacion/${N}/${id}`, { dominio: DOMINIO, version: a1.version, promesas: tras.promesas })).status === 403);

  // 4. Publicar y servirlo por HTTPS: lo mismo que se probó.
  execFileSync('docker', ['rm', '-f', CONTENEDOR], { stdio: 'ignore' });
  execFileSync('docker', ['run', '-d', '--rm', '--name', CONTENEDOR, '--network', 'host', '-e', `LP_CADDY_ASK=${galeria}/caddy/permitido`,
    '-v', `${resolve(import.meta.dirname, '../caddy/Caddyfile.laboratorio')}:/etc/caddy/Caddyfile:ro`, '-v', `${sitios}:/srv/sitios:ro`, 'caddy:2-alpine'], { stdio: 'ignore' });
  exige('Caddy del laboratorio arriba, solo en 127.0.0.1', await abierto(HTTPS));
  const pub = await como<{ motivos?: string[]; url?: string }>(LAB, 'POST', `/api/publicacion/${N}/${id}`, { dominio: DOMINIO, version: a1.version, promesas: tras.promesas });
  exige('con la prueba, el Supervisor la juzga otra vez y se publica', pub.status === 201, JSON.stringify(pub.datos.motivos ?? pub.datos).slice(0, 200));
  await porHttps(antes.ruta, null);
  const ca = execFileSync('docker', ['exec', CONTENEDOR, 'cat', '/data/caddy/pki/authorities/local/root.crt'], { encoding: 'utf8' });
  const servida = await porHttps(antes.ruta, ca);
  exige('por HTTPS se sirve byte por byte lo que se probó en la vista de laboratorio (RF-69)', servida.status === 200 && servida.cuerpo === vista.cuerpo, `HTTP ${servida.status} ${servida.error ?? ''}`);

  // 6. Una versión nueva no se publica con la prueba de la anterior.
  const actual = (await como<VistaEditor>(LAB, 'GET', `/api/landings/${N}/${id}`)).datos;
  const ranura = actual.ranuras.find((r) => r.bloque === 0 && r.campo === 'bajada') ?? actual.ranuras.find((r) => r.clase === 'libre') ?? actual.ranuras[0]!;
  await como(LAB, 'POST', `/api/landings/${N}/${id}`, { base: actual.version.numero, accion: { tipo: 'parche', parche: { op: 'texto', ruta: ranura.ruta, texto: `${ranura.valor ?? ''} Sin cambios en tu operación.`.trim() } } });
  const a2 = await revisaYAprueba(id);
  exige('la versión nueva se revisa y se aprueba', a2.veredicto === 'aprobado' && a2.version === a1.version + 1, a2.hallazgos);
  const nueva = await previaDe(LAB, id);
  exige('la prueba de la anterior no vale para la nueva', nueva.version === a2.version && nueva.laboratorio.probada === null && motivosDe(nueva).some((m) => /laboratorio la pruebe/.test(m)));
  exige('y no se publica sin probarla', (await como(LAB, 'POST', `/api/publicacion/${N}/${id}`, { dominio: DOMINIO, version: a2.version, promesas: nueva.promesas, reemplaza: true })).status === 422);
  exige('sigue servida la versión probada', (await porHttps(antes.ruta, ca)).cuerpo === vista.cuerpo);
} finally {
  try { execFileSync('docker', ['rm', '-f', CONTENEDOR], { stdio: 'ignore' }); } catch { /* ya no estaba */ }
  lab?.kill('SIGTERM');
  await espera(500);
  if (!deja) rmSync(datos, { recursive: true, force: true });
}

console.log(`\n${fallas === 0 ? 'Todo en verde' : `${fallas} falla(s)`}. Caddy apagado.`);
process.exit(fallas === 0 ? 0 : 1);
