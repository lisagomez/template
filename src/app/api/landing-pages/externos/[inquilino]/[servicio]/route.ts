/**
 * Encender, apagar o fijar el tope de un servicio externo del video (Plano, fase 7b, RF-86 a RF-89). Lo enciende una
 * persona del cliente con permiso de aprobar; lo apaga ella o el laboratorio; el tope, el laboratorio. Lo decide la
 * galería (y la base); aquí solo la forma de la ruta.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface Contexto { params: Promise<{ inquilino: string; servicio: string }> }

export async function POST(p: NextRequest, c: Contexto): Promise<NextResponse> {
  const { inquilino, servicio } = await c.params;
  return /^[a-z0-9-]{1,64}$/.test(inquilino) && /^(elevenlabs|openai-imagenes|heygen)$/.test(servicio)
    ? reenvia(p, `/api/externos/${inquilino}/${servicio}`)
    : NextResponse.json({ error: 'ruta inválida' }, { status: 400 });
}
