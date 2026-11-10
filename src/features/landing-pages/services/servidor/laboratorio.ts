/**
 * La ruta de la app reenvía a la galería local, que es el único proceso con los secretos del trío. En producción
 * cierra con 503 mientras nadie declare `LANDING_LABORATORIO_URL` (fila en docs/REVISION-rutas-publicas.md). Mismo
 * origen: una página ajena no pide landings desde el navegador de quien la abre.
 */
import { NextResponse, type NextRequest } from 'next/server';

const base = () => process.env.LANDING_LABORATORIO_URL ?? (process.env.NODE_ENV === 'production' ? null : 'http://127.0.0.1:4780');

/** Sin galería declarada, o desde otro origen, no se reenvía nada. */
function cerrada(p: NextRequest): NextResponse | null {
  if (!base()) return NextResponse.json({ error: 'Las landing pages solo corren en el laboratorio.' }, { status: 503 });
  const origen = p.headers.get('origin');
  if (origen && new URL(origen).host !== p.headers.get('host')) return NextResponse.json({ error: 'origen no permitido' }, { status: 403 });
  return null;
}

/** `espera` en milisegundos: revisar con el Supervisor mide en un navegador real y tarda más que lo demás. */
export async function reenvia(p: NextRequest, ruta: string, espera = 30_000): Promise<NextResponse> {
  const destino = base();
  const cierre = cerrada(p);
  if (cierre || !destino) return cierre ?? NextResponse.json({ error: 'Las landing pages solo corren en el laboratorio.' }, { status: 503 });
  try {
    const r = await fetch(`${destino}${ruta}`, {
      method: p.method, cache: 'no-store', headers: { 'content-type': 'application/json' },
      ...(p.method === 'POST' ? { body: await p.text() } : {}), signal: AbortSignal.timeout(espera),
    });
    return new NextResponse(await r.text(), { status: r.status, headers: { 'content-type': 'application/json' } });
  } catch {
    return NextResponse.json({ error: 'La galería de landings no está encendida en esta máquina.' }, { status: 503 });
  }
}

/**
 * Una descarga que la galería arma al pedirla (la hoja de contactos): se reenvía tal cual, con su nombre de archivo, y
 * nunca se guarda en caché. Es POST porque deja rastro: cada exportación queda en la bitácora de la galería.
 */
export async function reenviaDescarga(p: NextRequest, ruta: string): Promise<NextResponse> {
  const destino = base();
  const cierre = cerrada(p);
  if (cierre || !destino) return cierre ?? NextResponse.json({ error: 'Las landing pages solo corren en el laboratorio.' }, { status: 503 });
  try {
    const r = await fetch(`${destino}${ruta}`, { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(30_000) });
    const headers: Record<string, string> = { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
    const disposicion = r.headers.get('content-disposition');
    if (disposicion) headers['content-disposition'] = disposicion;
    return new NextResponse(await r.arrayBuffer(), { status: r.status, headers });
  } catch {
    return NextResponse.json({ error: 'La galería de landings no está encendida en esta máquina.' }, { status: 503 });
  }
}

/**
 * Un archivo del lienzo del editor (la página, su hoja y sus fuentes), tal cual lo sirve la galería. Se sirve desde este
 * mismo origen para que la CSP del paquete (`'self'`) deje cargar su estilo: es el render real, no una copia.
 */
export async function reenviaArchivo(p: NextRequest, ruta: string): Promise<NextResponse> {
  const destino = base();
  const cierre = cerrada(p);
  if (cierre || !destino) return cierre ?? NextResponse.json({ error: 'Las landing pages solo corren en el laboratorio.' }, { status: 503 });
  try {
    const r = await fetch(`${destino}${ruta}`, { cache: 'no-store', signal: AbortSignal.timeout(30_000) });
    return new NextResponse(await r.arrayBuffer(), {
      status: r.status,
      headers: { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
    });
  } catch {
    return NextResponse.json({ error: 'La galería de landings no está encendida en esta máquina.' }, { status: 503 });
  }
}
