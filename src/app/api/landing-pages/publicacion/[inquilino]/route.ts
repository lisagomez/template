/**
 * Los dominios y las publicaciones de un negocio (PRP-014, fase 9, tras la revisión 2 del C3 y la AISIA de la
 * publicación): qué dominios tiene, cuáles están verificados y qué está publicado en cada uno. Lo lleva la galería
 * local: aquí solo se reenvía.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string }> }

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino } = await c.params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino)) return NextResponse.json({ error: 'negocio inválido' }, { status: 400 });
  return reenvia(p, `/api/publicacion/${inquilino}`);
}
