import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Estratega } from '@/features/estratega-360/components/estratega';
import { datosLaboratorio } from '@/features/estratega-360/services/laboratorio';

export const metadata: Metadata = { title: 'Estratega 360 · laboratorio', description: 'Términos equilibrados entre socios, aliados y holding, en tres relojes. Casos ficticios.' };

export default function LaboratorioEstratega360() {
  const datos = datosLaboratorio();
  return (
    <Suspense fallback={null}>
      <Estratega datos={datos} />
    </Suspense>
  );
}
