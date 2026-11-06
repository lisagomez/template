/**
 * La ruta de la app reenvía a la galería local, que es el único proceso con los secretos del trío. En producción
 * cierra con 503 mientras nadie declare `LANDING_LABORATORIO_URL` (fila en docs/REVISION-rutas-publicas.md). Mismo
 * origen: una página ajena no pide landings desde el navegador de quien la abre.
 */
import { NextResponse, type NextRequest } from 'next/server';

const base = () => process.env.LANDING_LABORATORIO_URL ?? (process.env.NODE_ENV === 'production' ? null : 'http://127.0.0.1:4780');

export async function reenvia(p: NextRequest, ruta: string): Promise<NextResponse> {
  const destino = base();
  if (!destino) return NextResponse.json({ error: 'Las landing pages solo corren en el laboratorio.' }, { status: 503 });
  const origen = p.headers.get('origin');
  if (origen && new URL(origen).host !== p.headers.get('host')) return NextResponse.json({ error: 'origen no permitido' }, { status: 403 });
  try {
    const r = await fetch(`${destino}${ruta}`, {
      method: p.method, cache: 'no-store', headers: { 'content-type': 'application/json' },
      ...(p.method === 'POST' ? { body: await p.text() } : {}), signal: AbortSignal.timeout(30_000),
    });
    return new NextResponse(await r.text(), { status: r.status, headers: { 'content-type': 'application/json' } });
  } catch {
    return NextResponse.json({ error: 'La galería de landings no está encendida en esta máquina.' }, { status: 503 });
  }
}
