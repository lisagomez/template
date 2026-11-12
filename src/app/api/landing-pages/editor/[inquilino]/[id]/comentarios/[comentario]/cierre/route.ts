/** Cerrar un comentario: solo una persona (Plano, RF-28). Lo decide la galería: aquí se reenvía con la sesión. */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; id: string; comentario: string }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function POST(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, id, comentario } = await c.params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino) || !UUID.test(id) || !UUID.test(comentario)) return NextResponse.json({ error: 'comentario inválido' }, { status: 400 });
  return reenvia(p, `/api/landings/${inquilino}/${id}/comentarios/${comentario}/cierre`);
}
