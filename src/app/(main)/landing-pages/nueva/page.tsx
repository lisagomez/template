import type { Metadata } from 'next';
import { NuevaLanding } from '@/features/landing-pages/components/nueva-landing';

export const metadata: Metadata = {
  title: 'Nueva landing page',
  description: 'Pide páginas de nicho: el negocio, la etapa y lo que sabes del funnel. Revisas el mapa antes de generar.',
};

export default function PaginaNuevaLanding() {
  return <NuevaLanding />;
}
