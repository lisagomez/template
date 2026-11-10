/**
 * Borrar un contacto a petición de la persona: se van el contacto, sus envíos y sus consentimientos, y queda una
 * constancia sin datos personales y la entrada en la bitácora. No se deshace. Lo hace la galería: aquí solo se reenvía.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; id: string }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function DELETE(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, id } = await c.params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino) || !UUID.test(id)) return NextResponse.json({ error: 'contacto inválido' }, { status: 400 });
  return reenvia(p, `/api/contactos/${inquilino}/${id}`);
}
