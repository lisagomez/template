/**
 * Los contactos de un negocio, que dejaron quienes llenaron el formulario de sus landings (PRP-014, fase 8). En el
 * laboratorio son contactos de prueba y los guarda la galería local: aquí solo se reenvía. En producción, 503.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string }> }

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino } = await c.params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino)) return NextResponse.json({ error: 'negocio inválido' }, { status: 400 });
  return reenvia(p, `/api/contactos/${inquilino}`);
}
