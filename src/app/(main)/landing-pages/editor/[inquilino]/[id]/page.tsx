import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EditorLanding } from '@/features/landing-pages/components/editor/editor-landing';

export const metadata: Metadata = {
  title: 'Editor de landing',
  description: 'Ajusta una landing sobre la página real: textos, promesas de la lista, secciones y diseño. Cada cambio es una versión.',
};

interface Props { params: Promise<{ inquilino: string; id: string }> }

export default async function PaginaEditor({ params }: Props) {
  const { inquilino, id } = await params;
  if (!/^[a-z0-9-]{1,64}$/.test(inquilino) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  return <EditorLanding inquilino={inquilino} id={id} />;
}
