/**
 * La prueba del laboratorio (Plano, fase 9, RF-68): una persona del laboratorio deja constancia de que probó la versión
 * aprobada en su vista de laboratorio, atada a su huella. Sin ella no se publica en ningún dominio. Quién puede y sobre
 * qué lo decide la galería local (y la base): aquí solo se reenvía.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; id: string }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function POST(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, id } = await c.params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino) || !UUID.test(id)) return NextResponse.json({ error: 'landing inválida' }, { status: 400 });
  return reenvia(p, `/api/publicacion/${inquilino}/${id}/prueba`);
}
