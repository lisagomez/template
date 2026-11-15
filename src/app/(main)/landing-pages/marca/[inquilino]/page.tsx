import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MarcaNegocio } from '@/features/landing-pages/components/marca-negocio';

export const metadata: Metadata = {
  title: 'Marca',
  description: 'Los colores de un negocio con los fondos que dejan leer el texto, su escala de espacios y las palabras que su marca no usa.',
};

interface Props { params: Promise<{ inquilino: string }> }

export default async function PaginaMarca({ params }: Props) {
  const { inquilino } = await params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino)) notFound();
  return <MarcaNegocio inquilino={inquilino} />;
}
