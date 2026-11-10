/**
 * Lo que hace falta para pedir la publicación de una landing: su última versión aprobada, sus promesas y, por cada
 * dominio del negocio, lo que hoy impediría publicar ahí. No juzga ni publica nada. Lo arma la galería local: aquí solo
 * se reenvía.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; id: string }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, id } = await c.params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino) || !UUID.test(id)) return NextResponse.json({ error: 'landing inválida' }, { status: 400 });
  return reenvia(p, `/api/publicacion/${inquilino}/${id}/previa`);
}
