/**
 * La ruta de la app reenvía a la galería local, que es el único proceso con los secretos del trío. En producción
 * cierra con 503 mientras nadie declare `LANDING_LABORATORIO_URL` (fila en docs/REVISION-rutas-publicas.md). Mismo
 * origen: una página ajena no pide landings desde el navegador de quien la abre.
 *
 * Plano (spec 016, RF-1): nada se reenvía sin la sesión de la persona. La app la comprueba con Supabase y firma para la
 * galería quién es, para ese método y esa ruta (`x-plano-persona`, un minuto). La galería decide qué puede.
 *
 * Fase 8 (RF-58 a RF-63): un agente por MCP o por CLI llama a estas mismas rutas con su credencial
 * (`Authorization: Bearer plano_ag_…`), sin sesión. La app no la guarda ni la reenvía: firma su huella para la galería
 * (`x-plano-agente`), que busca la credencial, la limita a su negocio y a la lista cerrada, y anota cada acción.
 * Algo en `Authorization` que no es una credencial se rechaza: no se prueba como sesión.
 */
import { join } from 'node:path';
import { NextResponse, type NextRequest } from 'next/server';
import { conSesion } from '@/lib/supabase/sesion';
import {
  CABECERA_AGENTE, CABECERA_PERSONA, credencialDe, firmaAgente, firmaPersona, huellaDeCredencial, llaveDeGaleria,
} from '../../../../../tools/landing-nicho/dist/sesion/index.js';

const base = () => process.env.LANDING_LABORATORIO_URL ?? (process.env.NODE_ENV === 'production' ? null : 'http://127.0.0.1:4780');

/** En el laboratorio, sin la variable, la llave que la galería creó al arrancar; en producción, solo la variable. */
const llave = () => llaveDeGaleria(process.env, process.env.NODE_ENV === 'production' ? null
  : join(process.env.LANDING_DATOS ?? join(process.cwd(), 'tools/landing-nicho/.datos'), 'llave-galeria'), false);

const apagada = () => NextResponse.json({ error: 'La galería de landings no está encendida en esta máquina.' }, { status: 503 });

interface Abierta { readonly destino: string; readonly cabecera: string; readonly firma: string }

/**
 * Sin galería declarada, desde otro origen o sin sesión, no se reenvía nada. Si pasa, la firma de la persona; con una
 * credencial de agente, la de su huella. Una credencial no viaja en cookies, así que no hace falta el candado de `Origin`
 * de la sesión, pero una página de otro origen tampoco llega: el navegador no manda `Authorization` sin CORS.
 */
async function abre(p: NextRequest, ruta: string, metodo = p.method): Promise<Abierta | NextResponse> {
  const destino = base();
  if (!destino) return NextResponse.json({ error: 'Las landing pages solo corren en el laboratorio.' }, { status: 503 });
  const credencial = credencialDe(p.headers.get('authorization'));
  if (credencial === null) return NextResponse.json({ error: 'Esa credencial no tiene la forma de una de Plano.' }, { status: 401 });
  if (credencial) {
    const k = llave();
    return k ? { destino, cabecera: CABECERA_AGENTE, firma: firmaAgente(k, huellaDeCredencial(credencial), metodo, ruta) } : apagada();
  }
  const origen = p.headers.get('origin');
  if (origen && new URL(origen).host !== p.headers.get('host')) return NextResponse.json({ error: 'origen no permitido' }, { status: 403 });
  const sesion = await conSesion(p, metodo !== 'GET' && metodo !== 'HEAD');
  if (sesion instanceof Response) return sesion as NextResponse;
  const k = llave();
  if (!k) return apagada();
  return { destino, cabecera: CABECERA_PERSONA, firma: firmaPersona(k, sesion.usuario.id, metodo, ruta) };
}

/** `espera` en milisegundos: revisar con el Supervisor mide en un navegador real y tarda más que lo demás. */
export async function reenvia(p: NextRequest, ruta: string, espera = 30_000): Promise<NextResponse> {
  const a = await abre(p, ruta);
  if (a instanceof NextResponse) return a;
  try {
    const r = await fetch(`${a.destino}${ruta}`, {
      method: p.method, cache: 'no-store', headers: { 'content-type': 'application/json', [a.cabecera]: a.firma },
      ...(p.method === 'POST' ? { body: await p.text() } : {}), signal: AbortSignal.timeout(espera),
    });
    // `no-store` de la galería (el secreto de una credencial nueva) pasa tal cual.
    const cache = r.headers.get('cache-control');
    return new NextResponse(await r.text(), { status: r.status, headers: { 'content-type': 'application/json', ...(cache ? { 'cache-control': cache } : {}) } });
  } catch {
    return apagada();
  }
}

/**
 * Una descarga que la galería arma al pedirla (la hoja de contactos): se reenvía tal cual, con su nombre de archivo, y
 * nunca se guarda en caché. Es POST porque deja rastro: cada exportación queda en la bitácora de la galería.
 */
export async function reenviaDescarga(p: NextRequest, ruta: string): Promise<NextResponse> {
  const a = await abre(p, ruta, 'POST');
  if (a instanceof NextResponse) return a;
  try {
    const r = await fetch(`${a.destino}${ruta}`, {
      method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json', [a.cabecera]: a.firma }, body: '{}', signal: AbortSignal.timeout(30_000),
    });
    const headers: Record<string, string> = { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
    const disposicion = r.headers.get('content-disposition');
    if (disposicion) headers['content-disposition'] = disposicion;
    return new NextResponse(await r.arrayBuffer(), { status: r.status, headers });
  } catch {
    return apagada();
  }
}

/** Lo más que se sube: lo mismo que acepta la galería. */
export const TOPE_FOTO = 15 * 1024 * 1024;
export const CABECERA_PERSONAS = 'x-plano-personas';

/**
 * Una foto que sube una persona (Plano, fase 5): los bytes tal cual y su declaración sobre quien sale en ella (RF-70).
 * Lo que es la foto, si tiene metadatos y si cabe lo decide la galería; aquí solo el tope y la forma de la declaración.
 */
export async function reenviaSubida(p: NextRequest, ruta: string, personas: 'ninguna' | 'con-permiso'): Promise<NextResponse> {
  const largo = Number(p.headers.get('content-length') ?? '0');
  if (largo > TOPE_FOTO) return NextResponse.json({ error: 'La foto pesa más de 15 MB.' }, { status: 413 });
  const a = await abre(p, ruta, 'POST');
  if (a instanceof NextResponse) return a;
  const cuerpo = await p.arrayBuffer();
  if (cuerpo.byteLength > TOPE_FOTO) return NextResponse.json({ error: 'La foto pesa más de 15 MB.' }, { status: 413 });
  try {
    const r = await fetch(`${a.destino}${ruta}`, {
      method: 'POST', cache: 'no-store', body: cuerpo, signal: AbortSignal.timeout(60_000),
      headers: { 'content-type': 'application/octet-stream', [a.cabecera]: a.firma, [CABECERA_PERSONAS]: personas },
    });
    return new NextResponse(await r.text(), { status: r.status, headers: { 'content-type': 'application/json' } });
  } catch {
    return apagada();
  }
}

/**
 * Un archivo del lienzo del editor (la página, su hoja y sus fuentes), tal cual lo sirve la galería. Se sirve desde este
 * mismo origen para que la CSP del paquete (`'self'`) deje cargar su estilo: es el render real, no una copia.
 */
export async function reenviaArchivo(p: NextRequest, ruta: string): Promise<NextResponse> {
  const a = await abre(p, ruta, 'GET');
  if (a instanceof NextResponse) return a;
  try {
    const r = await fetch(`${a.destino}${ruta}`, { cache: 'no-store', headers: { [a.cabecera]: a.firma }, signal: AbortSignal.timeout(30_000) });
    return new NextResponse(await r.arrayBuffer(), {
      status: r.status,
      headers: { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
    });
  } catch {
    return apagada();
  }
}
