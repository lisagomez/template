/** El lienzo del editor: la página con marcas de bloque, su hoja y sus fuentes, desde la galería local. */
import { NextResponse, type NextRequest } from 'next/server';
import { reenviaArchivo } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; id: string; archivo: string[] }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PARTE = /^[a-z0-9][a-z0-9._-]{0,80}$/i;

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, id, archivo } = await c.params;
  const valido = /^[a-z0-9-]{1,64}$/.test(inquilino) && UUID.test(id) && archivo.length <= 3 && archivo.every((x) => PARTE.test(x) && !x.includes('..'));
  if (!valido) return NextResponse.json({ error: 'archivo inválido' }, { status: 400 });
  return reenviaArchivo(p, `/api/landings/${inquilino}/${id}/lienzo/${archivo.join('/')}`);
}
