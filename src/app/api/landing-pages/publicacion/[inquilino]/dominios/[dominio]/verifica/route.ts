/**
 * Verificar un dominio del negocio. Uno de prueba (`.test`, `.localhost`) lo marca una persona en el laboratorio; uno
 * real exige el registro TXT en su DNS. Lo hace la galería local: aquí solo se reenvía.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; dominio: string }> }

const HOSTNAME = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}$/;

export async function POST(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, dominio } = await c.params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino) || !HOSTNAME.test(dominio)) return NextResponse.json({ error: 'dominio inválido' }, { status: 400 });
  return reenvia(p, `/api/publicacion/${inquilino}/dominios/${dominio}/verifica`);
}
