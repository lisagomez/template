/** Ayudas compartidas por las pruebas: el circuito con los Flows del repo cargados. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { creaCircuito, type OpcionesCircuito } from '../dist/laboratorio/index.js';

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
