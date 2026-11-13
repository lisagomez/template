/**
 * Los servicios externos del video de un negocio (Plano, fase 7b): cuáles hay, qué sale y a quién, quién los encendió,
 * el gasto del mes y la bitácora. Quién puede qué lo decide la galería (y la base); aquí solo la forma de la ruta.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string }> }

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino } = await c.params;
  return /^[a-z0-9-]{1,64}$/.test(inquilino) ? reenvia(p, `/api/externos/${inquilino}`) : NextResponse.json({ error: 'ruta inválida' }, { status: 400 });
}
