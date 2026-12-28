/**
 * Los traspasos del modo agencia los contesta el cliente, en su app de WhatsApp Business (RF-108 a RF-111):
 *  - RF-109: el aviso le llega por fuera del chat (`Avisos`), con el motivo y una referencia al contacto: su nombre y
 *    los 4 últimos dígitos. Nunca texto de la conversación ni el número entero (C3, «Aviso fuera del chat»): el canal
 *    no está decidido y un correo, por ejemplo, también lo lee su proveedor;
 *  - RF-111: si en 15 minutos dentro de su horario nadie lo tomó, se le recuerda una sola vez. Lo revisa `tic`, que en
 *    producción llama un cron: el núcleo no tiene temporizadores.
 * Que el dueño contestó lo dice su eco desde la app, que marca el caso como tomado (`vendedor.ts`).
 */
import type { Reloj } from '../comun/base.js';
import type { Almacen } from '../almacen/almacen.js';
import type { Caso, Inquilino, MotivoTraspaso } from '../modelo.js';
import { minutosDentro } from './horario.js';
import type { Aviso, Avisos } from './vigilancia.js';

export const RECORDATORIO_TRASPASO_MIN = 15;

const MOTIVO: Record<MotivoTraspaso, string> = {
  queja: 'tiene una queja',
  monto: 'tiene un pedido que necesita tu confirmación',
  comprension: 'el asistente no le entendió',
  presupuesto: 'la conversación ya es larga para el asistente',
  inquilino_sin_presupuesto: 'se agotó el presupuesto de IA del mes',
  solicitud: 'pidió hablar con una persona',
  modelo_no_disponible: 'el asistente no pudo responder',
  tema_frenado: 'preguntó por un tema que frenaste en el asistente',
};

/** La referencia al contacto en un aviso fuera del chat: el nombre y los 4 últimos dígitos, nada más. */
export const referenciaDe = (waId: string, nombre?: string) => `${nombre?.trim() || 'Un cliente'} (…${waId.slice(-4)})`;

/** RF-109: el aviso de un traspaso nuevo. */
export const avisoDeTraspaso = (caso: Caso, nombre?: string): Aviso => ({
  tipo: 'traspaso',
  texto: `${referenciaDe(caso.waId, nombre)} ${MOTIVO[caso.motivo]}. Contéstale desde tu app de WhatsApp Business: el asistente ya no responde en ese chat.`,
});

export function creaTraspasos(o: { almacen: Almacen; reloj: Reloj; avisos?: Avisos }) {
  /** Minutos de horario que lleva esperando el caso. Sin horario el bot no enciende (RF-157): el otro camino es defensa. */
  const espera = (i: Inquilino, c: Caso, ahora: number) =>
    (i.agencia?.horario ? minutosDentro(i.zonaHoraria, i.agencia.horario, c.abiertoEn, ahora) : (ahora - c.abiertoEn) / 60_000);

  return {
    /** RF-111: un recordatorio por caso abierto que lleva 15 minutos de horario sin que nadie lo tome. Devuelve cuántos. */
    async tic(): Promise<number> {
      const ahora = o.reloj();
      let n = 0;
      for (const i of await o.almacen.inquilinos()) {
        if (!i.agencia) continue;
        const datos = o.almacen.de(i.id);
        for (const c of await datos.lista('casos')) {
          if (c.estado !== 'abierto' || c.recordadoEn !== undefined || espera(i, c, ahora) < RECORDATORIO_TRASPASO_MIN) continue;
          await datos.guarda('casos', c.id, { ...c, recordadoEn: ahora });
          const nombre = (await datos.lee('contactos', c.waId))?.nombre;
          await o.avisos?.alCliente(i.id, { tipo: 'recordatorio_traspaso', texto: `Sigue esperando: ${referenciaDe(c.waId, nombre)} ${MOTIVO[c.motivo]}. Contéstale desde tu app de WhatsApp Business.` });
          n++;
        }
      }
      return n;
    },
  };
}
