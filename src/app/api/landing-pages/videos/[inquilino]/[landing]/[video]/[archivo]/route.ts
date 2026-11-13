/** Un archivo de un video (borrador, final, hoja de cuadros, miniatura o voz), tal cual lo guarda la galería. */
import { NextResponse, type NextRequest } from 'next/server';
import { reenviaArchivo } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; landing: string; video: string; archivo: string }> }

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, landing, video, archivo } = await c.params;
  const valido = /^[a-z0-9-]{1,64}$/.test(inquilino) && /^[A-Za-z0-9-]{1,80}$/.test(landing) && /^video-[a-z0-9-]{1,60}$/.test(video) && /^[a-z0-9-]{1,30}\.(mp4|png|wav)$/.test(archivo);
  if (!valido) return NextResponse.json({ error: 'archivo inválido' }, { status: 400 });
  return reenviaArchivo(p, `/api/videos/${inquilino}/${landing}/${video}/${archivo}`);
}
