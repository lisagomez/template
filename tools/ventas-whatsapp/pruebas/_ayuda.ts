/** Ayudas compartidas por las pruebas: el circuito con los Flows del repo cargados. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { creaCircuito, type OpcionesCircuito } from '../dist/laboratorio/index.js';
import type { FranjaAtencion, Inquilino } from '../dist/index.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');

export const FLOWS = Object.fromEntries(['entrega', 'reserva', 'lead', 'checkout'].map((t) => [t, JSON.parse(readFileSync(join(raiz, 'flows', `${t}.json`), 'utf8')) as Record<string, unknown>]));

export async function circuito(o: OpcionesCircuito = {}) {
  const c = creaCircuito({ flows: FLOWS, ...o });
  const pymes = await c.prepara();
  return { c, ...pymes };
}

type Circ = Awaited<ReturnType<typeof circuito>>;

/** Una compra completa: pide, llena el Flow de entrega y devuelve la liga de pago (`cta`). */
export async function compra(x: Circ, pyme: 'restaurante' | 'tienda', waId: string, items: Array<{ retailerId: string; cantidad: number }>) {
  const { c } = x;
  const i = x[pyme];
  const cl = c.meta.cliente(i.canal.phoneNumberId, waId, 'Compradora');
  cl.pide(items);
  await c.asienta();
  const pantallaEnvio = pyme === 'tienda' ? 'ENVIO' : 'ENTREGA';
  const flujo = await cl.llenaFlow({
    [pantallaEnvio]: { zona: pyme === 'tienda' ? 'Xalapa' : 'Centro', direccion: 'Calle Ficticia 123', horario: 'lo-antes-posible', recoger: false, ...(pyme === 'tienda' ? { rfc: 'XAXX010101000', razon_social: 'Público en general' } : {}) },
    RESUMEN: { confirmar: true },
  });
  await c.asienta();
  const cta = cl.ultimo()!;
  return { cl, flujo, cta };
}

/**
 * Un cliente del circuito como cliente de la agencia, encendido y con todo registrado (contrato, aviso, coexistencia).
 * El alta y el encendido de verdad los prueba `agencia-alta.ts`; aquí se parte de un cliente ya encendido.
 */
export async function deLaAgencia(c: Circ['c'], i: Inquilino, o: { metodoPago?: boolean; zona?: string; horario?: FranjaAtencion[] } = {}) {
  const constancia = { por: 'Ana, de la agencia', en: c.reloj(), huella: createHash('sha256').update(i.id).digest('hex') };
  await c.almacen.guardaInquilino({
    ...i, ...(o.zona ? { zonaHoraria: o.zona } : {}), canal: { ...i.canal, coexistencia: true },
    agencia: { metodoPago: o.metodoPago ?? false, contrato: constancia, avisoPrivacidad: constancia, encendido: { por: 'Ana, de la agencia', en: c.reloj() }, ...(o.horario ? { horario: o.horario } : {}) },
  });
}
