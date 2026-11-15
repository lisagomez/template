/** La marca de un negocio y lo que no usa: verla y editar su ficha (Plano, fase 3). Lo decide la galería: aquí se reenvía. */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string }> }

async function ruta(c: Contexto): Promise<string | null> {
  const { inquilino } = await c.params;
  return /^[a-z0-9-]{1,64}$/.test(inquilino) ? `/api/marca/${inquilino}` : null;
}

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const r = await ruta(c);
  return r ? reenvia(p, r) : NextResponse.json({ error: 'negocio inválido' }, { status: 400 });
}

export async function POST(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const r = await ruta(c);
  return r ? reenvia(p, r) : NextResponse.json({ error: 'negocio inválido' }, { status: 400 });
}
