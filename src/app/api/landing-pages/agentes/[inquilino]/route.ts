/**
 * Las credenciales de los agentes de un negocio y su bitácora (Plano, fase 8): verlas, dar una (el laboratorio) y
 * revocarla (el laboratorio o alguien del negocio con permiso de aprobar). Lo decide la galería; aquí solo se reenvía.
 * Un agente no llega: la galería cierra esta ruta a cualquier credencial.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string }> }

async function atiende(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino } = await c.params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino)) return NextResponse.json({ error: 'negocio inválido' }, { status: 400 });
  return reenvia(p, `/api/agentes/${inquilino}`);
}

export const GET = atiende;
export const POST = atiende;
