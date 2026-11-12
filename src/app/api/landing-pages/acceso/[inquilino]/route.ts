/** Las personas de un negocio y sus permisos: verlas, dar y quitar un permiso, dar de alta a alguien. Lo decide la galería. */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string }> }

async function ruta(c: Contexto): Promise<string | null> {
  const { inquilino } = await c.params;
  return /^[a-z0-9-]{1,64}$/.test(inquilino) && inquilino !== 'reclama' ? `/api/acceso/${inquilino}` : null;
}

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const r = await ruta(c);
  return r ? reenvia(p, r) : NextResponse.json({ error: 'negocio inválido' }, { status: 400 });
}

export async function POST(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const r = await ruta(c);
  return r ? reenvia(p, r) : NextResponse.json({ error: 'negocio inválido' }, { status: 400 });
}
