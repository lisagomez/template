/** Quién soy y qué negocios veo en Plano (spec 016). Lo decide la galería local: aquí solo se reenvía, con la sesión. */
import type { NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = (p: NextRequest) => reenvia(p, '/api/acceso');
