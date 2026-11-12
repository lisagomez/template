/**
 * Las fotos de un negocio (Plano, fase 5): listarlas y subir una. Subir trae la declaración de quien la sube sobre las
 * personas que se reconocen en ella (RF-70); sin ella, no se reenvía. Lo demás lo decide la galería.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { CABECERA_PERSONAS, reenvia, reenviaSubida } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string }> }

const personas = z.enum(['ninguna', 'con-permiso']);

async function ruta(c: Contexto): Promise<string | null> {
  const { inquilino } = await c.params;
  return /^[a-z0-9-]{1,64}$/.test(inquilino) ? `/api/imagenes/${inquilino}` : null;
}

export async function GET(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const r = await ruta(c);
  return r ? reenvia(p, r) : NextResponse.json({ error: 'negocio inválido' }, { status: 400 });
}

export async function POST(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const r = await ruta(c);
  if (!r) return NextResponse.json({ error: 'negocio inválido' }, { status: 400 });
  const d = personas.safeParse(p.headers.get(CABECERA_PERSONAS));
  if (!d.success) {
    return NextResponse.json({ error: 'Antes de subirla, di si en la foto se reconoce a alguien y, si es así, que tienes su permiso para usarla en páginas y videos de este negocio.' }, { status: 422 });
  }
  return reenviaSubida(p, r, d.data);
}
