import type { Metadata } from 'next';
import { ListaLandings } from '@/features/landing-pages/components/lista-landings';

export const metadata: Metadata = {
  title: 'Landing pages',
  description: 'Las páginas de nicho de cada negocio y en qué estado va cada una.',
};

export default function PaginaLandings() {
  return <ListaLandings />;
}
