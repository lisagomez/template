/** Solo en el laboratorio vacío: la primera persona con sesión se queda como laboratorio. La galería decide si se puede. */
import type { NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const POST = (p: NextRequest) => reenvia(p, '/api/acceso/reclama');
