/** La lista de landings y el alta de un pedido. Lo valida y lo decide la galería local: aquí solo se reenvía. */
import type { NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = (p: NextRequest) => reenvia(p, '/api/panel');
export const POST = (p: NextRequest) => reenvia(p, '/api/pedidos');
