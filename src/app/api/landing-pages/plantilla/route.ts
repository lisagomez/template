/** Crear una landing desde una plantilla (etapa + diseño). Lo valida y lo crea la galería local: aquí solo se reenvía. */
import type { NextRequest } from 'next/server';
import { reenvia } from '@/features/landing-pages/services/servidor/laboratorio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const POST = (p: NextRequest) => reenvia(p, '/api/landings/plantilla');
