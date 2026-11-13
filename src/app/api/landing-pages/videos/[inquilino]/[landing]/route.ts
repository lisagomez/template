/**
 * Los videos de una landing (Plano, fase 7): verlos y pedir uno (o «otra idea»). Lo hace el trío del video en la
 * galería; quién puede y qué se guarda lo decide ella. Aquí solo la forma de la ruta.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; landing: string }> }

async function ruta(c: Contexto): Promise<string | null> {
  const { inquilino, landing } = await c.params;
  return /^[a-z0-9-]{1,64}$/.test(inquilino) && /^[A-Za-z0-9-]{1,80}$/.test(landing) ? `/api/videos/${inquilino}/${landing}` : null;
}

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const r = await ruta(c);
  return r ? reenvia(p, r) : NextResponse.json({ error: 'ruta inválida' }, { status: 400 });
}

export async function POST(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const r = await ruta(c);
  return r ? reenvia(p, r) : NextResponse.json({ error: 'ruta inválida' }, { status: 400 });
}
