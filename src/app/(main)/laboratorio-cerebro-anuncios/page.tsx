import type { Metadata } from 'next';
import { z } from 'zod';
import { CLINICA_DEL_PROTOTIPO } from '../../../../tools/growth-nova/dist/laboratorio/vista-cerebro.js';
import { VistaCerebro } from '@/features/cerebro-anuncios/components/vista';
import { mundo } from '@/features/cerebro-anuncios/services/servidor';

export const metadata: Metadata = {
  title: 'Laboratorio del cerebro de anuncios',
  description: 'Las propuestas del cerebro de anuncios para una clínica dental sintética: se deciden una por una, y lo aprobado vuelve como orden y como seguimiento.',
};

/** Corre en cada visita: la entrega es la de ahora, no una foto vieja. */
export const dynamic = 'force-dynamic';

/** La consulta de la página, validada: lo que no encaja cae a la clínica del prototipo y a la semana a la que llegó. */
const consulta = z.object({
  clinica: z.coerce.number().int().min(1).max(99_999).catch(CLINICA_DEL_PROTOTIPO),
  semana: z.coerce.number().int().optional().catch(undefined),
});

export default async function PaginaLaboratorioCerebro({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = consulta.parse(await searchParams);
  const v = await mundo();
  const s = await v.semana(q.clinica, q.semana ?? v.presente(q.clinica));
  if (!s.ok) {
    return (
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-6" data-prueba="rechazo">
        <h1 className="text-2xl font-bold">Laboratorio del cerebro de anuncios</h1>
        <p className="mt-3 rounded-md bg-peligro-suave p-3 text-sm text-peligro-texto">
          No se abre (<span data-origen="id" className="font-mono">{s.codigo}</span>): <span data-origen="entrega">{s.texto}</span>
        </p>
      </main>
    );
  }
  return <VistaCerebro s={s} />;
}
