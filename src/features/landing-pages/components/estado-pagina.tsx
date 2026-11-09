import { cn } from '@/shared/utils/cn';

export const ETAPAS: Readonly<Record<string, string>> = { descubre: 'Descubre', compara: 'Compara', decide: 'Decide' };

/** «aprobada» en el trío es del Supervisor: la persona todavía no la ha visto. La que pasó por el clic es `concretada`. */
const ESTADOS: Readonly<Record<string, { texto: string; clase: string }>> = {
  aprobada: { texto: 'Por aprobar', clase: 'bg-marca-suave text-marca-suave-fg' },
  concretada: { texto: 'Aprobada', clase: 'bg-exito-suave text-exito-texto' },
  escalada: { texto: 'Necesita a una persona', clase: 'bg-aviso-suave text-aviso-texto' },
  cancelada: { texto: 'Cancelada', clase: 'bg-muted text-muted-foreground' },
  /** Una landing de plantilla o una copia sin aprobar: está en el editor. */
  borrador: { texto: 'Borrador', clase: 'bg-muted text-muted-foreground' },
};
const EN_PROCESO = { texto: 'En proceso', clase: 'bg-muted text-muted-foreground' };

export function EstadoPagina({ estado }: { estado: string }) {
  const e = ESTADOS[estado] ?? EN_PROCESO;
  return <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', e.clase)} data-estado={estado}>{e.texto}</span>;
}
