import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AccesoNegocio } from '@/features/landing-pages/components/acceso-negocio';

export const metadata: Metadata = {
  title: 'Personas y permisos',
  description: 'Quién es de un negocio en Plano y qué puede: aprobar, publicar y ver los contactos, con la bitácora de cada cambio.',
};

interface Props { params: Promise<{ inquilino: string }> }

export default async function PaginaAcceso({ params }: Props) {
  const { inquilino } = await params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino)) notFound();
  return <AccesoNegocio inquilino={inquilino} />;
}
