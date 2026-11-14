/**
 * La publicación de punta a punta con un Caddy real y certificados de prueba (PRP-014, fase 9): una plantilla de Nogal y
 * Sal (marca ficticia) escrita, juzgada por el Supervisor real y aprobada → su dominio de prueba dado de alta: sin
 * verificar no hay certificado; verificado, sí → publicar la juzga otra vez y arma la foto del dominio → por HTTPS se
 * sirve byte por byte el paquete aprobado → un dominio ajeno no obtiene certificado y un Host distinto del SNI se rechaza
 * → una versión 2 reemplaza a la 1, y volver a la 1 la sirve otra vez → despublicar la retira. Turno 25 no se publica.
 *
 * Pide Docker con la imagen `caddy:2-alpine`, Chromium y la galería encendida y recién arrancada. Caddy corre en un
 * contenedor con `--network host`, escucha solo en 127.0.0.1:8443 y monta las fotos solo para leer; al final se apaga.
 * Nada sale a internet. Con `--deja` conserva la landing y lo publicado.
 *
 * Uso: node evidencia/publicacion-caddy.ts [--deja]
 *
 * **Ya no corre tal cual** (visto el 2026-11-14): desde Plano (spec 016, fase 1) la galería pide la firma de la persona,
 * y desde la fase 9 publicar pide la prueba del laboratorio. La de Plano es `evidencia/prueba-laboratorio-caddy.ts`.
 */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, rmSync } from 'node:fs';
import { request } from 'node:https';
import { connect } from 'node:net';
import { join, resolve } from 'node:path';
import { leeRecursos, renderiza } from '../dist/index.js';
import type { VistaEditor } from '../dist/editor/index.js';
import { rutas } from '../servicios/comun.ts';

const GALERIA = 'http://127.0.0.1:4780';
const HTTPS = 8443;
const CONTENEDOR = 'lp-caddy-laboratorio';
const REPO = resolve(import.meta.dirname, '../../..');
const DOMINIO = 'nogal-y-sal.test';
const deja = process.argv.includes('--deja');
const sitios = join(rutas().salida, '..', 'sitios-publicados');
const resultados: [string, boolean, string][] = [];
const anota = (paso: string, ok: boolean, detalle = '') => { resultados.push([paso, ok, detalle]); };

async function gal<T>(ruta: string, metodo = 'GET', cuerpo?: unknown): Promise<{ status: number; datos: T }> {
  const r = await fetch(`${GALERIA}${ruta}`, { method: metodo, headers: { 'content-type': 'application/json' }, ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }) });
  return { status: r.status, datos: (await r.json().catch(() => ({}))) as T };
}
const vista = async (id: string) => (await gal<VistaEditor>(`/api/landings/nogal-y-sal/${id}`)).datos;

/** Una plantilla con los textos de su página hermana del trío, juzgada y aprobada. */
async function aprobada(): Promise<{ id: string; original: VistaEditor }> {
  const panel = (await gal<{ paginas: { inquilino: string; origen: string | null; etapa: string; madre: boolean; landing: string | null }[] }>('/api/panel')).datos;
  const trio = panel.paginas.find((p) => p.inquilino === 'nogal-y-sal' && p.origen === 'trio' && p.etapa === 'compara' && !p.madre && p.landing);
  if (!trio?.landing) throw new Error('no hay una página de Nogal y Sal en Compara hecha por el trío');
  const original = await vista(trio.landing);
  const { datos } = await gal<{ id: string }>('/api/landings/plantilla', 'POST', { inquilino: 'nogal-y-sal', nicho: original.especificacion.nicho, etapa: 'compara', diseno: 'mosaico', pedido: randomUUID() });
  let v = await vista(datos.id);
  for (const r of v.porConfirmar.ranuras) {
    const valor = original.ranuras.find((x) => x.ruta === r.ruta)?.valor ?? '';
    v = (await gal<VistaEditor>(`/api/landings/nogal-y-sal/${datos.id}`, 'POST', { base: v.version.numero, accion: { tipo: 'parche', parche: { op: 'texto', ruta: r.ruta, texto: valor } } })).datos;
  }
  await apruebaActual(datos.id);
  return { id: datos.id, original };
}

async function apruebaActual(id: string): Promise<number> {
  const r = (await gal<VistaEditor>(`/api/landings/nogal-y-sal/${id}/revision`, 'POST', {})).datos;
  if (r.revision?.veredicto !== 'aprobado') throw new Error(`el Supervisor no la aprobó: ${JSON.stringify(r.revision?.hallazgos ?? []).slice(0, 300)}`);
  await gal(`/api/landings/nogal-y-sal/${id}/aprobacion`, 'POST', { version: r.version.numero });
  return r.version.numero;
}

interface Https { status: number; cuerpo: string; error: string | null }
function https(host: string, ruta: string, ca: string | null, cabeceraHost = host): Promise<Https> {
  return new Promise((ok) => {
    const r = request({ host: '127.0.0.1', port: HTTPS, path: ruta, servername: host, headers: { host: cabeceraHost }, ...(ca ? { ca } : { rejectUnauthorized: false }) }, (res) => {
      const partes: Buffer[] = [];
      res.on('data', (p: Buffer) => partes.push(p));
      res.on('end', () => ok({ status: res.statusCode ?? 0, cuerpo: Buffer.concat(partes).toString('utf8'), error: null }));
    });
    r.on('error', (e) => ok({ status: 0, cuerpo: '', error: e.message }));
    r.end();
  });
}

const espera = (ms: number) => new Promise((ok) => { setTimeout(ok, ms); });
async function abierto(puerto: number): Promise<boolean> {
  for (let i = 0; i < 60; i += 1) {
    const listo = await new Promise<boolean>((ok) => { const s = connect(puerto, '127.0.0.1', () => { s.end(); ok(true); }); s.on('error', () => ok(false)); });
    if (listo) return true;
    await espera(500);
  }
  return false;
}

function levantaCaddy(): void {
  mkdirSync(sitios, { recursive: true });
  execFileSync('docker', ['rm', '-f', CONTENEDOR], { stdio: 'ignore' });
  execFileSync('docker', ['run', '-d', '--rm', '--name', CONTENEDOR, '--network', 'host',
    '-v', `${resolve(import.meta.dirname, '../caddy/Caddyfile.laboratorio')}:/etc/caddy/Caddyfile:ro`, '-v', `${sitios}:/srv/sitios:ro`, 'caddy:2-alpine'], { stdio: 'ignore' });
}

const publica = (id: string, version: number, promesas: string[], reemplaza = false) => gal<{ publicacion?: { id: string }; motivos?: string[] }>(`/api/publicacion/nogal-y-sal/${id}`, 'POST', { dominio: DOMINIO, version, promesas, reemplaza });

let creada: string | null = null;
try {
  anota('la galería responde a Caddy: un dominio que no conoce, sin certificado', (await fetch(`${GALERIA}/caddy/permitido?domain=nadie.test`)).status === 404);
  const { id } = await aprobada();
  creada = id;
  await gal('/api/publicacion/nogal-y-sal/dominios', 'POST', { hostname: DOMINIO });
  await gal('/api/publicacion/nogal-y-sal/dominios', 'POST', { hostname: 'pendiente.nogal-y-sal.test' });
  levantaCaddy();
  anota('Caddy del laboratorio arriba, solo en 127.0.0.1', await abierto(HTTPS));
  const sinVerificar = await https('pendiente.nogal-y-sal.test', '/', null);
  anota('un dominio dado de alta pero sin verificar no obtiene certificado', sinVerificar.error !== null, sinVerificar.error ?? `HTTP ${sinVerificar.status}`);
  await gal(`/api/publicacion/nogal-y-sal/dominios/${DOMINIO}/verifica`, 'POST');
  const previa = (await gal<{ promesas: string[]; ruta: string; version: number; dominios: { dominio: string; motivos: string[] }[] }>(`/api/publicacion/nogal-y-sal/${id}/previa`)).datos;
  anota('antes de publicar, la galería muestra las promesas y ningún motivo en contra', previa.promesas.length > 0 && previa.dominios.find((d) => d.dominio === DOMINIO)?.motivos.length === 0, `${previa.promesas.length} promesa(s)`);
  const p1 = await publica(id, previa.version, previa.promesas);
  anota('publicar la juzga otra vez con el Supervisor real y la publica', p1.status === 201, JSON.stringify(p1.datos.motivos ?? []));
  await https(DOMINIO, previa.ruta, null);
  const ca = execFileSync('docker', ['exec', CONTENEDOR, 'cat', '/data/caddy/pki/authorities/local/root.crt'], { encoding: 'utf8' });
  const spec = (await vista(id)).especificacion;
  const esperado = String(renderiza(spec, leeRecursos(spec, REPO)).get('sitio/index.html'));
  const servida = await https(DOMINIO, previa.ruta, ca);
  anota('por HTTPS, con certificado de la autoridad de prueba, se sirve byte por byte el paquete aprobado', servida.status === 200 && servida.cuerpo === esperado, `HTTP ${servida.status} ${servida.error ?? ''}`);
  const css = await https(DOMINIO, `${previa.ruta}estilos.css`, ca);
  anota('su hoja de estilo también, desde el mismo dominio', css.status === 200 && css.cuerpo.length > 1000);
  const ajeno = await https('ajeno.test', '/', null);
  anota('un dominio no registrado no obtiene certificado', ajeno.error !== null, ajeno.error ?? `HTTP ${ajeno.status}`);
  const cruzado = await https(DOMINIO, previa.ruta, ca, 'otro.test');
  anota('un Host distinto del dominio del certificado se rechaza', cruzado.status >= 400, `HTTP ${cruzado.status}`);
  const mapa = await https(DOMINIO, '/sitemap.xml', ca);
  anota('el dominio lleva su sitemap con la dirección de la página', mapa.status === 200 && mapa.cuerpo.includes(spec.url.canonica));
  const v1 = previa.version;
  const v = await vista(id);
  const ranura = v.ranuras.find((r) => r.clase === 'libre' || r.ruta.includes('bajada')) ?? v.ranuras[0]!;
  await gal(`/api/landings/nogal-y-sal/${id}`, 'POST', { base: v.version.numero, accion: { tipo: 'parche', parche: { op: 'texto', ruta: ranura.ruta, texto: `${ranura.valor} Sin cambios en tu operación.` } } });
  const v2 = await apruebaActual(id);
  anota('sin decir que la reemplaza, la versión 2 no pisa la 1', (await publica(id, v2, previa.promesas)).status === 422);
  anota('la versión 2 reemplaza a la 1', (await publica(id, v2, previa.promesas, true)).status === 201);
  anota('se sirve la versión 2', (await https(DOMINIO, previa.ruta, ca)).cuerpo.includes('Sin cambios en tu operación.'));
  anota('volver a la versión 1 es publicarla otra vez, con los mismos controles', (await publica(id, v1, previa.promesas, true)).status === 201);
  anota('se sirve otra vez la versión 1, byte por byte', (await https(DOMINIO, previa.ruta, ca)).cuerpo === esperado);
  const historia = (await gal<{ publicaciones: { id: string; version: number; retiro: { motivo: string } | null }[] }>('/api/publicacion/nogal-y-sal')).datos.publicaciones.filter((x) => x.version === v1 || x.version === v2);
  const activa = historia.find((x) => !x.retiro)!;
  await gal(`/api/publicacion/nogal-y-sal/${activa.id}`, 'DELETE');
  const retirada = await https(DOMINIO, previa.ruta, ca);
  anota('despublicar la retira al momento', retirada.status === 404, `HTTP ${retirada.status}`);
  anota('la historia guarda las tres publicaciones y cómo se retiró cada una', historia.length >= 3, historia.slice(0, 3).map((x) => `v${x.version}:${x.retiro?.motivo ?? 'activa'}`).join(' '));
} finally {
  execFileSync('docker', ['rm', '-f', CONTENEDOR], { stdio: 'ignore' });
  if (!deja && creada) {
    rmSync(join(rutas().landings, 'nogal-y-sal', creada), { recursive: true, force: true });
  }
}

console.log('| Paso | Resultado | Detalle |\n|---|---|---|');
for (const [paso, ok, detalle] of resultados) console.log(`| ${paso} | ${ok ? 'sí' : '**NO**'} | ${detalle.replaceAll('|', '/')} |`);
const malos = resultados.filter((r) => !r[1]).length;
console.log(`\n${resultados.length - malos} de ${resultados.length} pasos en verde. Caddy apagado.${deja ? '' : ' La landing creada se borró.'}`);
process.exit(malos ? 1 : 0);
