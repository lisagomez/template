/**
 * La orden en modo manual (PRP-025, fase 2): de una propuesta que se puede aprobar, los pasos exactos para el
 * Administrador de anuncios (o para la agenda de la clínica), con cada valor de y para, y la bandera de RF-77 cuando un
 * presupuesto sube. Nada se aplica en Meta desde aquí: la clínica o la agencia ejecutan la orden, y el export siguiente
 * dice si se aplicó. Sale solo de lo que la propuesta ya trae bajo su huella: la orden no agrega cifras.
 */
import { huella } from '../comun/huella.js';
import type { Propuesta } from './salida.js';

export interface Orden {
  readonly orden: string;
  readonly propuesta: string;
  readonly id: string;
  readonly tipo: Propuesta['tipo'];
  readonly modo: 'manual';
  readonly donde: 'administrador_de_anuncios' | 'agenda_de_la_clinica' | 'export';
  readonly pasos: readonly string[];
  readonly cambios: Propuesta['cambios'];
  /** RF-77: un presupuesto sube, así que espera a una persona en cualquier modo. */
  readonly rf77: boolean;
  readonly refutacion: NonNullable<Propuesta['refutacion']>;
}

const valor = (x: number | string, campo: string) => (typeof x === 'string' ? x : campo === 'presupuesto_diario' ? `$${x.toLocaleString('es-MX')} diarios` : String(x));

function pasosDe(p: Propuesta): { donde: Orden['donde']; pasos: string[] } {
  const cambio = (c: Propuesta['cambios'][number]) => `${c.objeto}: ${c.campo === 'estado' ? 'estado' : c.campo === 'prueba' ? 'prueba' : 'presupuesto diario'} de ${valor(c.de, c.campo)} a ${valor(c.para, c.campo)}.`;
  switch (p.tipo) {
    case 'pausar_anuncio':
      return { donde: 'administrador_de_anuncios', pasos: ['En el Administrador de anuncios, abrir la pestaña de anuncios y buscar por id.', ...p.cambios.map(cambio), 'No tocar el presupuesto del conjunto.'] };
    case 'mover_presupuesto':
      return { donde: 'administrador_de_anuncios', pasos: ['En el Administrador de anuncios, abrir la pestaña de conjuntos y buscar cada uno por id (si el presupuesto vive en la campaña, se cambia ahí).', ...p.cambios.map(cambio), 'El total queda igual: lo que baja en uno sube en el otro.'] };
    case 'bajar_gasto':
      return { donde: 'administrador_de_anuncios', pasos: ['En el Administrador de anuncios, bajar el presupuesto de los conjuntos activos hasta que la suma diaria quede en el valor nuevo.', ...p.cambios.map(cambio)] };
    case 'cerrar_prueba_ab':
      return { donde: 'administrador_de_anuncios', pasos: ['En el Administrador de anuncios, abrir la prueba A/B y terminarla.', ...p.cambios.map(cambio), 'Dejar activa solo esa celda.'] };
    case 'lanzar_prueba_ab':
    case 'medir_incrementalidad':
      return { donde: 'administrador_de_anuncios', pasos: [p.accion, 'Antes de empezar, dejar por escrito qué se mide, cuánto dura y qué decide.'] };
    case 'mejorar_asistencia':
      return { donde: 'agenda_de_la_clinica', pasos: [p.accion] };
    case 'corregir_medicion':
      return { donde: 'export', pasos: [p.accion] };
    default:
      throw new Error(`${p.tipo} no da orden`);
  }
}

/** La orden de una propuesta aprobada. Solo de una que está para aprobar («actuar»). */
export function ordenDe(p: Propuesta): Orden {
  if (p.semaforo !== 'actuar') throw new Error(`la propuesta ${p.id} está en «${p.semaforo}»: no hay nada que aprobar`);
  if (!p.refutacion) throw new Error(`la propuesta ${p.id} no trae su regla: no hay seguimiento posible`);
  const { donde, pasos } = pasosDe(p);
  const rf77 = p.cambios.some((c) => c.campo === 'presupuesto_diario' && typeof c.de === 'number' && typeof c.para === 'number' && c.para > c.de);
  const cuerpo = { propuesta: p.huella, id: p.id, tipo: p.tipo, modo: 'manual' as const, donde, pasos, cambios: p.cambios, rf77, refutacion: p.refutacion };
  return { orden: `O-${huella(cuerpo).replace(/^sha256:/, '').slice(0, 12)}`, ...cuerpo };
}
