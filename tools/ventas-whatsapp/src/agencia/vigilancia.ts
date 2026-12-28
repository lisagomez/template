/**
 * Lo que el vendedor vigila de un cliente del modo agencia mientras su bot atiende (RF-105 a RF-107):
 *  - RF-105: sin método de pago en WhatsApp Manager, Meta le entrega el cupo de servicio del mes y nada más. Al 80 %
 *    se avisa al cliente y a la agencia, una vez por mes;
 *  - RF-106: si Meta deja de entregar por falta de pago, el bot se pausa y no sale nada más: ni el reintento ni el
 *    mensaje siguiente. Se enciende otra vez a mano (`agencia/encendido.ts`), que revisa los requisitos;
 *  - RF-107: cada pausa le dice al cliente que conteste desde su teléfono.
 * Para un inquilino sin `agencia` nada de esto cambia lo que ya hacía el vendedor.
 */
import type { Reloj } from '../comun/base.js';
import type { Almacen } from '../almacen/almacen.js';
import { mesDeFacturacion, type TarjetaDeTarifas } from '../meta/tarifas.js';
import type { DatosAgencia, Inquilino } from '../modelo.js';

/**
 * «There was an error related to your payment method.» (página de códigos de error de Meta, leída el 2026-12-27). La
 * página no dice si llega en la respuesta del envío o en el webhook de estado: se atienden los dos.
 */
export const CODIGO_FALTA_DE_PAGO = 131042;
export const UMBRAL_AVISO_CUPO = 0.8;

export interface Aviso {
  tipo: 'cupo_80' | 'pausa' | 'traspaso' | 'recordatorio_traspaso' | 'olvido' | 'catalogo_rechazado' | 'informe_mes' | 'baja';
  texto: string;
}

/**
 * Los avisos fuera del chat. Se inyectan porque el canal no está decidido (duda de RF-109: cada opción cambia quién más
 * lo lee). Nunca llevan texto de una conversación ni el teléfono de quien escribe.
 */
export interface Avisos {
  alCliente(inquilinoId: string, aviso: Aviso): Promise<void>;
  aLaAgencia(inquilinoId: string, aviso: Aviso): Promise<void>;
}

/** Los avisos del laboratorio: se guardan en una lista. */
export function avisosEnMemoria(): Avisos & { enviados: Array<Aviso & { para: 'cliente' | 'agencia'; inquilinoId: string }> } {
  const enviados: Array<Aviso & { para: 'cliente' | 'agencia'; inquilinoId: string }> = [];
  return {
    enviados,
    async alCliente(inquilinoId, aviso) { enviados.push({ ...aviso, para: 'cliente', inquilinoId }); },
    async aLaAgencia(inquilinoId, aviso) { enviados.push({ ...aviso, para: 'agencia', inquilinoId }); },
  };
}

export interface OpcionesVigilancia {
  almacen: Almacen;
  reloj: Reloj;
  tarjeta: TarjetaDeTarifas;
  avisos?: Avisos;
}

export function creaVigilancia(o: OpcionesVigilancia) {
  const avisa = async (id: string, aviso: Aviso) => { await o.avisos?.alCliente(id, aviso); await o.avisos?.aLaAgencia(id, aviso); };

  /** Pausa el bot de un cliente y le dice que conteste desde su teléfono (RF-107). */
  async function pausa(i: Inquilino, p: NonNullable<DatosAgencia['pausa']>): Promise<void> {
    if (!i.agencia) return;
    const agencia: DatosAgencia = { ...i.agencia, pausa: p };
    delete agencia.encendido;
    await o.almacen.guardaInquilino({ ...i, estado: 'pausado', motivoPausa: p.detalle, agencia });
    await avisa(i.id, { tipo: 'pausa', texto: `El asistente de ${i.nombre} quedó en pausa: ${p.detalle}. Mientras tanto, contesta a tus clientes desde la app de WhatsApp Business de tu teléfono.` });
  }

  return {
    pausa,
    /** RF-106: con la pausa por falta de pago no sale nada, ni el reintento ni el mensaje siguiente. */
    async bloqueado(inquilinoId: string): Promise<boolean> {
      return (await o.almacen.inquilino(inquilinoId))?.agencia?.pausa?.motivo === 'falta_de_pago';
    },
    /** Un envío que Meta rechazó, en la respuesta o en el webhook de estado. */
    async trasFallar(inquilinoId: string, codigo: number, detalle: string): Promise<void> {
      if (codigo !== CODIGO_FALTA_DE_PAGO) return;
      const i = await o.almacen.inquilino(inquilinoId);
      if (!i?.agencia || i.agencia.pausa?.motivo === 'falta_de_pago') return;
      await pausa(i, { motivo: 'falta_de_pago', detalle: `Meta dejó de entregar sus mensajes por falta de pago (${codigo}: ${detalle})`, en: o.reloj() });
    },
    /** RF-105: tras un mensaje de servicio que Meta aceptó; `servicioEnElMes` ya lo cuenta. */
    async trasEnviar(inquilinoId: string, servicioEnElMes: number): Promise<void> {
      const i = await o.almacen.inquilino(inquilinoId);
      if (!i?.agencia || i.agencia.metodoPago) return;
      const cupo = o.tarjeta.cupoServicioMensual.cantidad;
      const mes = mesDeFacturacion(o.reloj(), o.tarjeta);
      if (servicioEnElMes < Math.ceil(cupo * UMBRAL_AVISO_CUPO) || i.agencia.avisoCupo === mes) return;
      await o.almacen.guardaInquilino({ ...i, agencia: { ...i.agencia, avisoCupo: mes } });
      await avisa(i.id, {
        tipo: 'cupo_80',
        texto: `${i.nombre} lleva ${servicioEnElMes} de ${cupo} mensajes de servicio gratis este mes y no tiene método de pago en WhatsApp Manager. Al llegar a ${cupo}, Meta deja de entregar y el asistente se pausa; con el método de pago, no.`,
      });
    },
  };
}

export type Vigilancia = ReturnType<typeof creaVigilancia>;
