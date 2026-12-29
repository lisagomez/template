/**
 * El modo agencia armado de una vez, para la app y para el recorrido de punta a punta: el encendido, la revisión, el
 * laboratorio, la aprobación y la salida, sobre el mismo almacén, la misma asignación (`Personal`), la misma cadena y
 * el mismo reloj. No añade nada: cada pieza sigue siendo la suya, y quien la necesite sola la arma sola.
 */
import type { GeneradorIds, Reloj } from '../comun/base.js';
import type { Almacen } from '../almacen/almacen.js';
import type { ModeloLenguaje } from '../agente/modelos.js';
import type { Bsp } from '../bsp/alta.js';
import type { Constancia } from '../modelo.js';
import type { TarjetaDeTarifas } from '../meta/tarifas.js';
import type { Trazabilidad } from '../trazabilidad/cadena.js';
import { creaAprobacion } from './aprobacion.js';
import { creaAgencia } from './encendido.js';
import type { CasosComunes } from './huellas.js';
import { creaLaboratorio } from './laboratorio.js';
import { creaRevision, type Personal } from './revision.js';
import { creaSalida, type AlmacenConstancias, type ConstanciaBorrado } from './salida.js';
import type { Avisos, Vigilancia } from './vigilancia.js';

export interface OpcionesModoAgencia {
  /** El almacén crudo del vendedor: cada pieza lo ve a través de los plazos. */
  almacen: Almacen;
  personal: Personal;
  traza: Trazabilidad | null;
  reloj: Reloj;
  ids: GeneradorIds;
  comunes: CasosComunes;
  /** La llave de las huellas del vendedor: `llaveDeHuellas(secretos.app)`. */
  llaveHuellas: string;
  /** El modelo del vendedor, el mismo objeto (RF-103), y la corrida de los casos. */
  modelo: ModeloLenguaje;
  vigilancia: Vigilancia;
  bsp: Bsp;
  constancias: AlmacenConstancias;
  /** La firma de la plataforma para la constancia de borrado. Sin ella no hay constancia, y la salida no borra. */
  firmar: ((c: Omit<ConstanciaBorrado, 'firma'>) => string) | null;
  avisos?: Avisos;
  compromisoNoEntrenar?: Constancia;
  tarjeta?: TarjetaDeTarifas;
  topeConsultasDia?: number;
}

const SIN_FIRMA = 'sin llave de firma de la plataforma no hay constancia, y sin constancia no se borra';

export function creaModoAgencia(o: OpcionesModoAgencia) {
  const base = { almacen: o.almacen, personal: o.personal, traza: o.traza, reloj: o.reloj };
  const avisos = o.avisos ? { avisos: o.avisos } : {};
  const salida = creaSalida({
    ...base, constancias: o.constancias, bsp: o.bsp, ...avisos, ...(o.tarjeta ? { tarjeta: o.tarjeta } : {}),
    firmar: o.firmar ?? (() => { throw new Error(SIN_FIRMA); }),
  });
  return {
    agencia: creaAgencia({
      bsp: o.bsp, almacen: o.almacen, reloj: o.reloj, modelo: o.modelo, vigilancia: o.vigilancia,
      ...(o.compromisoNoEntrenar ? { compromisoNoEntrenar: o.compromisoNoEntrenar } : {}),
    }),
    revision: creaRevision({ ...base, ids: o.ids }),
    lab: creaLaboratorio({ ...base, comunes: o.comunes, llaveHuellas: o.llaveHuellas, ...(o.topeConsultasDia ? { topeConsultasDia: o.topeConsultasDia } : {}) }),
    aprobacion: creaAprobacion({ ...base, comunes: o.comunes, modelo: o.modelo, ...avisos }),
    salida: {
      ...salida,
      /** Sin llave de firma la entrega se niega ANTES de borrar: un borrado sin constancia no se puede probar. */
      confirmaEntrega: (persona: string, clienteId: string, huella: string) =>
        o.firmar ? salida.confirmaEntrega(persona, clienteId, huella) : Promise.resolve({ ok: false as const, error: SIN_FIRMA }),
    },
  };
}

export type ModoAgencia = ReturnType<typeof creaModoAgencia>;
