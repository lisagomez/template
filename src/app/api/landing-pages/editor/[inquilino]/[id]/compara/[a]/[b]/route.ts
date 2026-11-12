/** Qué cambió entre dos versiones de una landing (Plano, RF-25). Lo calcula la galería: aquí se reenvía con la sesión. */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; id: string; a: string; b: string }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const NUMERO = /^[1-9]\d{0,5}$/;

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, id, a, b } = await c.params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino) || !UUID.test(id) || !NUMERO.test(a) || !NUMERO.test(b)) return NextResponse.json({ error: 'versiones inválidas' }, { status: 400 });
  return reenvia(p, `/api/landings/${inquilino}/${id}/compara/${a}/${b}`);
}
