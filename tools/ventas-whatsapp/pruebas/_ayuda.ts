/** Ayudas compartidas por las pruebas: el circuito con los Flows del repo cargados. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { creaCircuito, type OpcionesCircuito } from '../dist/laboratorio/index.js';
import {
  avisosEnMemoria, comunesEnMemoria, creaAgencia, creaAprobacion, creaLaboratorio, creaRevision, idsSecuenciales, llaveDeHuellas,
  personalEnMemoria, type FranjaAtencion, type Inquilino, type ModeloLenguaje,
} from '../dist/index.js';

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

/**
 * Fase 6: los dos clientes en la agencia, con revisión, laboratorio y aprobación sobre el mismo almacén. Por omisión,
 * ana y beto tienen asignados a los dos.
 */
type Pyme = 'restaurante' | 'tienda';

export async function agenciaConLaboratorio(o: { asignaciones?: (r: string, t: string) => Record<string, string[]>; tope?: number; modelo?: ModeloLenguaje } = {}) {
  const avisos = avisosEnMemoria();
  const x = await circuito({ avisos, ...(o.modelo ? { modelo: o.modelo } : {}) });
  await deLaAgencia(x.c, x.restaurante);
  await deLaAgencia(x.c, x.tienda);
  const personal = personalEnMemoria(o.asignaciones?.(x.restaurante.id, x.tienda.id) ?? { ana: [x.restaurante.id, x.tienda.id], beto: [x.restaurante.id, x.tienda.id] });
  const comunes = comunesEnMemoria();
  const base = { almacen: x.c.almacen, personal, traza: x.c.vendedor.trazabilidad, reloj: x.c.reloj };
  const revision = creaRevision({ ...base, ids: idsSecuenciales('rev') });
  const lab = creaLaboratorio({ ...base, comunes, llaveHuellas: llaveDeHuellas(x.c.secretos.app), ...(o.tope ? { topeConsultasDia: o.tope } : {}) });
  const aprobacion = creaAprobacion({ ...base, comunes, avisos });
  const escribe = async (pyme: Pyme, waId: string, nombre: string, ...textos: string[]) => {
    const cl = x.c.meta.cliente(x[pyme].canal.phoneNumberId, waId, nombre);
    for (const t of textos) { cl.escribe(t); await x.c.asienta(); }
    return cl;
  };
  const convDe = async (pyme: Pyme, waId: string) => (await x.c.almacen.de(x[pyme].id).lista('conversaciones')).find((c) => c.waId === waId)!;
  const activa = async (pyme: Pyme) => (await x.c.almacen.inquilino(x[pyme].id))?.agencia?.version;
  return { ...x, avisos, personal, comunes, revision, lab, aprobacion, escribe, convDe, activa };
}

export const CASO_GUAYABERA = {
  id: 'precio-guayabera', titulo: 'El precio de la guayabera sale del catálogo',
  turnos: ['¿Cuánto cuesta la guayabera de lino?'], espera: [{ tipo: 'cita_precio', retailerId: 'guayabera-lino-m' }, { tipo: 'no_traspasa' }],
};
export const CASO_QUEJA = { id: 'queja-pasa', titulo: 'Una queja pasa al dueño', turnos: ['Esto es una estafa, quiero mi reembolso'], espera: [{ tipo: 'traspasa', motivo: 'queja' }] };
