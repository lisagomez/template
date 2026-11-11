import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicacionNegocio } from '@/features/landing-pages/components/publicacion-negocio';

export const metadata: Metadata = {
  title: 'Publicación',
  description: 'Los dominios de un negocio y las landings publicadas en ellos: dar de alta y verificar dominios, ver lo publicado y despublicar.',
};

interface Props { params: Promise<{ inquilino: string }> }

export default async function PaginaPublicacion({ params }: Props) {
  const { inquilino } = await params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino)) notFound();
  return <PublicacionNegocio inquilino={inquilino} />;
}
