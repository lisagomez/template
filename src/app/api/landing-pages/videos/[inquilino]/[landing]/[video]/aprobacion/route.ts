/**
 * Aprobar un video (Plano, fase 7): lo hace una persona con el permiso de aprobar. La galería rinde el final sin marca y
 * lo compara con el borrador revisado antes de guardarlo: tarda, por eso se espera hasta tres minutos.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; landing: string; video: string }> }

export async function POST(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, landing, video } = await c.params;
  const valido = /^[a-z0-9-]{1,64}$/.test(inquilino) && /^[A-Za-z0-9-]{1,80}$/.test(landing) && /^video-[a-z0-9-]{1,60}$/.test(video);
  if (!valido) return NextResponse.json({ error: 'ruta inválida' }, { status: 400 });
  return reenvia(p, `/api/videos/${inquilino}/${landing}/${video}/aprobacion`, 180_000);
}
