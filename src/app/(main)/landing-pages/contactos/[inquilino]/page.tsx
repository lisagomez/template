import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContactosNegocio } from '@/features/landing-pages/components/contactos-negocio';

export const metadata: Metadata = {
  title: 'Contactos',
  description: 'Quienes llenaron el formulario de las landings de un negocio: verlos, exportar la hoja y borrarlos a petición.',
};

interface Props { params: Promise<{ inquilino: string }> }

export default async function PaginaContactos({ params }: Props) {
  const { inquilino } = await params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino)) notFound();
  return <ContactosNegocio inquilino={inquilino} />;
}
