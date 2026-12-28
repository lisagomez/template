/** Ayudas compartidas por las pruebas: el circuito con los Flows del repo cargados. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { creaCircuito, type OpcionesCircuito } from '../dist/laboratorio/index.js';
import { creaAgencia, type FranjaAtencion, type Inquilino } from '../dist/index.js';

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

/** El horario de los clientes de prueba: todos los días de 9:00 a 21:00 en la Ciudad de México. */
export const HORARIO_DIARIO: FranjaAtencion[] = [{ dias: [0, 1, 2, 3, 4, 5, 6], abre: '09:00', cierra: '21:00' }];

/**
 * Un cliente del circuito como cliente de la agencia, con todo registrado (contrato, aviso, coexistencia y horario, que
 * sin él no enciende: RF-157) y encendido por el camino de verdad, que guarda la versión 1 del bot (RF-117).
 */
export async function deLaAgencia(c: Circ['c'], i: Inquilino, o: { metodoPago?: boolean; zona?: string; horario?: FranjaAtencion[]; vocabulario?: string[] } = {}) {
  const constancia = { por: 'Ana, de la agencia', en: c.reloj(), huella: createHash('sha256').update(i.id).digest('hex') };
  await c.almacen.guardaInquilino({
    ...i, zonaHoraria: o.zona ?? 'America/Mexico_City', canal: { ...i.canal, coexistencia: true },
    agencia: { metodoPago: o.metodoPago ?? false, contrato: constancia, avisoPrivacidad: constancia, horario: o.horario ?? HORARIO_DIARIO, ...(o.vocabulario ? { vocabulario: o.vocabulario } : {}) },
  });
  const agencia = creaAgencia({ bsp: {} as never, almacen: c.almacen, reloj: c.reloj, modelo: { simulado: true }, vigilancia: c.vendedor.vigilancia });
  const r = await agencia.enciende(i.id, 'Ana, de la agencia');
  if (!r.ok) throw new Error(`no encendió: ${JSON.stringify(r)}`);
  return agencia;
}
