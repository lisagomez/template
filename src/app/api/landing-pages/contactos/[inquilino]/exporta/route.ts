/**
 * Exportar la hoja (CSV) de los contactos de un negocio. Cada exportación queda en la bitácora de la galería (quién,
 * cuándo y cuántos), y la hoja neutraliza las celdas que una hoja de cálculo ejecutaría como fórmula. Solo se reenvía.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenviaDescarga } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string }> }

export async function POST(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino } = await c.params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino)) return NextResponse.json({ error: 'negocio inválido' }, { status: 400 });
  return reenviaDescarga(p, `/api/contactos/${inquilino}/exporta`);
}
