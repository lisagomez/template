/**
 * La ruta de la app reenvía a la galería local, que es el único proceso con los secretos del trío. En producción
 * cierra con 503 mientras nadie declare `LANDING_LABORATORIO_URL` (fila en docs/REVISION-rutas-publicas.md). Mismo
 * origen: una página ajena no pide landings desde el navegador de quien la abre.
 *
 * Plano (spec 016, RF-1): nada se reenvía sin la sesión de la persona. La app la comprueba con Supabase y firma para la
 * galería quién es, para ese método y esa ruta (`x-plano-persona`, un minuto). La galería decide qué puede.
 */
import { join } from 'node:path';
import { NextResponse, type NextRequest } from 'next/server';
import { conSesion } from '@/lib/supabase/sesion';
import { CABECERA_PERSONA, firmaPersona, llaveDeGaleria } from '../../../../../tools/landing-nicho/dist/sesion/index.js';

const base = () => process.env.LANDING_LABORATORIO_URL ?? (process.env.NODE_ENV === 'production' ? null : 'http://127.0.0.1:4780');

/** En el laboratorio, sin la variable, la llave que la galería creó al arrancar; en producción, solo la variable. */
const llave = () => llaveDeGaleria(process.env, process.env.NODE_ENV === 'production' ? null
  : join(process.env.LANDING_DATOS ?? join(process.cwd(), 'tools/landing-nicho/.datos'), 'llave-galeria'), false);

const apagada = () => NextResponse.json({ error: 'La galería de landings no está encendida en esta máquina.' }, { status: 503 });

/** Sin galería declarada, desde otro origen o sin sesión, no se reenvía nada. Si pasa, la firma de la persona. */
async function abre(p: NextRequest, ruta: string, metodo = p.method): Promise<{ destino: string; firma: string } | NextResponse> {
  const destino = base();
  if (!destino) return NextResponse.json({ error: 'Las landing pages solo corren en el laboratorio.' }, { status: 503 });
  const origen = p.headers.get('origin');
  if (origen && new URL(origen).host !== p.headers.get('host')) return NextResponse.json({ error: 'origen no permitido' }, { status: 403 });
  const sesion = await conSesion(p, metodo !== 'GET' && metodo !== 'HEAD');
  if (sesion instanceof Response) return sesion as NextResponse;
  const k = llave();
  if (!k) return apagada();
  return { destino, firma: firmaPersona(k, sesion.usuario.id, metodo, ruta) };
}

/** `espera` en milisegundos: revisar con el Supervisor mide en un navegador real y tarda más que lo demás. */
export async function reenvia(p: NextRequest, ruta: string, espera = 30_000): Promise<NextResponse> {
  const a = await abre(p, ruta);
  if (a instanceof NextResponse) return a;
  try {
    const r = await fetch(`${a.destino}${ruta}`, {
      method: p.method, cache: 'no-store', headers: { 'content-type': 'application/json', [CABECERA_PERSONA]: a.firma },
      ...(p.method === 'POST' ? { body: await p.text() } : {}), signal: AbortSignal.timeout(espera),
    });
    return new NextResponse(await r.text(), { status: r.status, headers: { 'content-type': 'application/json' } });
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
      method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json', [CABECERA_PERSONA]: a.firma }, body: '{}', signal: AbortSignal.timeout(30_000),
    });
    const headers: Record<string, string> = { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
    const disposicion = r.headers.get('content-disposition');
    if (disposicion) headers['content-disposition'] = disposicion;
    return new NextResponse(await r.arrayBuffer(), { status: r.status, headers });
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
    const r = await fetch(`${a.destino}${ruta}`, { cache: 'no-store', headers: { [CABECERA_PERSONA]: a.firma }, signal: AbortSignal.timeout(30_000) });
    return new NextResponse(await r.arrayBuffer(), {
      status: r.status,
      headers: { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
    });
  } catch {
    return apagada();
  }
}
