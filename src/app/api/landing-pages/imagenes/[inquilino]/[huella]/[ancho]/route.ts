/** Una variante de una foto del negocio, para elegirla en el editor. Solo la ven los miembros del negocio. */
import { NextResponse, type NextRequest } from 'next/server';
import { reenviaArchivo } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; huella: string; ancho: string }> }

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, huella, ancho } = await c.params;
  const valido = /^[a-z0-9-]{1,64}$/.test(inquilino) && /^[0-9a-f]{64}$/.test(huella) && /^\d{2,4}$/.test(ancho);
  if (!valido) return NextResponse.json({ error: 'imagen inválida' }, { status: 400 });
  return reenviaArchivo(p, `/api/imagenes/${inquilino}/${huella}/${ancho}`);
}
