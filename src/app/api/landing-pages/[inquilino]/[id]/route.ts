/** Un pedido en curso: leer cómo va y contestar lo que el Orquestador pregunta. */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; id: string }> }

async function atiende(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, id } = await c.params;
  if (!/^[a-z0-9-]+$/.test(inquilino) || !/^[0-9a-f-]+$/.test(id)) return NextResponse.json({ error: 'pedido inválido' }, { status: 400 });
  return reenvia(p, `/api/pedidos/${inquilino}/${id}`);
}

export const GET = atiende;
export const POST = atiende;
