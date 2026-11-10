/**
 * Publicar una versión aprobada de una landing (`POST`, con el dominio, las promesas confirmadas y si reemplaza lo que
 * hay en esa dirección) o retirar una publicación (`DELETE`, con el id de la publicación). Publicar vuelve a juzgar el
 * paquete exacto con el Supervisor en un navegador real y exige la huella aprobada: tarda. Lo hace la galería local:
 * aquí solo se reenvía.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; id: string }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const valida = (inquilino: string, id: string) => /^[a-z0-9-]{1,64}$/.test(inquilino) && UUID.test(id);

/** `id` es la landing. */
export async function POST(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, id } = await c.params;
  if (!valida(inquilino, id)) return NextResponse.json({ error: 'landing inválida' }, { status: 400 });
  return reenvia(p, `/api/publicacion/${inquilino}/${id}`, 180_000);
}

/** `id` es la publicación. */
export async function DELETE(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, id } = await c.params;
  if (!valida(inquilino, id)) return NextResponse.json({ error: 'publicación inválida' }, { status: 400 });
  return reenvia(p, `/api/publicacion/${inquilino}/${id}`);
}
