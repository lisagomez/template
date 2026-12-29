import type { Metadata } from 'next';
import { PanelAgencia } from '@/features/ventas-whatsapp/components/panel-agencia';

export const metadata: Metadata = {
  title: 'Panel de la agencia',
  description: 'Los bots de los clientes asignados: conversaciones, correcciones, aprobación, informe del mes y salida.',
};

export default function PaginaAgenciaVentas() {
  return <PanelAgencia />;
}
