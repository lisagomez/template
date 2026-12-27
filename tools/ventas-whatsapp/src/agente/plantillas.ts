/**
 * Lo que el negocio puede iniciar desde el bot (RF-141): solo plantillas de utilidad atadas a un pedido o a una cita de
 * ESA conversación. Hasta la fase 1 del modo agencia, una plantilla que no estaba en la lista se cobraba como utilidad
 * (`?? 'utility'`) y salía: nada impedía mandar marketing desde el bot. Ahora se rechaza, y una de utilidad sin pedido
 * ni cita que la respalde tampoco sale.
 */
import type { AlmacenInquilino } from '../almacen/almacen.js';
import type { CategoriaPlantilla } from '../meta/mensajes.js';
import type { Conversacion } from '../modelo.js';

/** Las plantillas registradas en Meta, con su categoría. Una nueva entra aquí con la suya, o no sale. */
export const PLANTILLAS: Record<string, CategoriaPlantilla> = { estado_pedido: 'utility', recordatorio_reserva: 'utility' };

/** El pedido o la cita que justifica una plantilla. */
export type RespaldoPlantilla = { pedidoId: string } | { citaId: string };

/** `null` si la plantilla puede salir; si no, el motivo, para la bitácora. */
export async function revisaPlantilla(nombre: string, respaldo: RespaldoPlantilla | undefined, conv: Conversacion, datos: AlmacenInquilino): Promise<string | null> {
  const categoria = PLANTILLAS[nombre];
  if (!categoria) return `plantilla desconocida: ${nombre}`;
  if (categoria !== 'utility') return `el bot solo envía plantillas de utilidad, y ${nombre} es ${categoria}`;
  if (!respaldo) return `${nombre} sin pedido ni cita que la respalde`;
  const r = 'pedidoId' in respaldo ? await datos.lee('pedidos', respaldo.pedidoId) : await datos.lee('citas', respaldo.citaId);
  if (r?.conversacionId !== conv.id) return `${nombre}: el pedido o la cita no es de esta conversación`;
  return null;
}
