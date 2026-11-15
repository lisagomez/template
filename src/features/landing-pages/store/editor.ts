/**
 * El estado del editor visual. Cada cambio sale en orden, uno tras otro, con la versión que se tenía delante: si otra
 * pestaña guardó encima, el editor se detiene y pide recargar en vez de pisarla. Un cambio rechazado deja la página
 * como estaba y dice por qué.
 */
import { create } from 'zustand';
import {
  abreLanding, apruebaLanding, cierraComentario, comentaSeccion, descartaReescritura, guardaBloque, guardaCambio, reescribeSeccion, revisaLanding,
  type Accion, type Comparacion, type ResultadoGuardado, type VistaEditor,
} from '../services/editor';

export type Dispositivo = 'escritorio' | 'movil';

export type EstadoGuardado =
  | { readonly estado: 'guardado' }
  | { readonly estado: 'guardando' }
  | { readonly estado: 'rechazado' | 'conflicto' | 'error'; readonly mensaje: string; readonly cambios?: Comparacion | null };

export type Carga = { readonly tipo: 'cargando' } | { readonly tipo: 'lista' } | { readonly tipo: 'fallo'; readonly mensaje: string };

interface Editor {
  readonly inquilino: string | null;
  readonly id: string | null;
  readonly carga: Carga;
  readonly vista: VistaEditor | null;
  readonly seleccion: number | null;
  readonly dispositivo: Dispositivo;
  readonly guardado: EstadoGuardado;
  /** Lo que tarda y no es guardar: revisar con el Supervisor o aprobar. */
  readonly tarea: 'revisando' | 'aprobando' | null;
  abre(inquilino: string, id: string): Promise<void>;
  /** Manda una acción. `seleccion` es el bloque que queda elegido si sale bien (`null` lo suelta). */
  envia(accion: Accion, seleccion?: number | null): Promise<boolean>;
  /** Guarda la sección `indice` en la biblioteca del negocio. La landing no cambia de versión. */
  guardaEnBiblioteca(indice: number, nombre: string): Promise<boolean>;
  /** El Supervisor juzga la versión actual (navegador real). */
  revisa(): Promise<boolean>;
  /** Aprueba la huella de la versión actual, ya revisada y aprobada por el Supervisor. */
  aprueba(): Promise<boolean>;
  /** Le pide al trío los textos de una sección. La propuesta llega después: `refresca` la trae. */
  reescribe(indice: number): Promise<boolean>;
  descartaReescritura(): Promise<boolean>;
  /** Un comentario en la sección `bloque` de la versión actual, o en la página (`null`). */
  comenta(bloque: number | null, texto: string): Promise<boolean>;
  cierraComentario(id: string): Promise<boolean>;
  /** Vuelve a leer la vista sin tocar lo elegido, si la versión no cambió mientras tanto. */
  refresca(): Promise<void>;
  selecciona(indice: number | null): void;
  usaDispositivo(d: Dispositivo): void;
}

let cola: Promise<unknown> = Promise.resolve();

const mensajeDe = (e: unknown) => (e instanceof Error ? e.message : String(e));

type Pide = (inquilino: string, id: string, vista: VistaEditor) => Promise<ResultadoGuardado>;
type Fija = (parcial: Partial<Editor>) => void;

/** Una petición tras otra: cada una sale con la versión que dejó la anterior. Un conflicto detiene todo hasta recargar. */
function enCola(get: () => Editor, set: Fija, pide: Pide, seleccion?: number | null, tarea: Editor['tarea'] = null): Promise<boolean> {
  const paso = cola.then(async () => {
    const { inquilino, id, vista, guardado } = get();
    if (!inquilino || !id || !vista || guardado.estado === 'conflicto') return false;
    set(tarea ? { tarea } : { guardado: { estado: 'guardando' } });
    const r = await pide(inquilino, id, vista);
    if (!r.ok) {
      set({ tarea: null, guardado: { estado: r.tipo === 'rechazo' ? 'rechazado' : r.tipo, mensaje: r.mensaje, cambios: r.cambios ?? null } });
      return false;
    }
    const elegido = seleccion === undefined ? get().seleccion : seleccion;
    set({ tarea: null, vista: r.vista, guardado: { estado: 'guardado' }, seleccion: elegido !== null && elegido < r.vista.bloques.length ? elegido : null });
    return true;
  });
  cola = paso.catch(() => false);
  return paso;
}

export const useEditor = create<Editor>((set, get) => ({
  inquilino: null, id: null, carga: { tipo: 'cargando' }, vista: null, seleccion: null, dispositivo: 'escritorio', guardado: { estado: 'guardado' }, tarea: null,

  async abre(inquilino, id) {
    const misma = get().inquilino === inquilino && get().id === id;
    set({ inquilino, id, carga: { tipo: 'cargando' }, guardado: { estado: 'guardado' }, ...(misma ? {} : { seleccion: null, vista: null }) });
    try {
      const vista = await abreLanding(inquilino, id);
      const s = get().seleccion;
      set({ vista, carga: { tipo: 'lista' }, seleccion: s !== null && s < vista.bloques.length ? s : null });
    } catch (e) {
      set({ carga: { tipo: 'fallo', mensaje: mensajeDe(e) } });
    }
  },

  envia(accion, seleccion) {
    return enCola(get, set, (inquilino, id, vista) => guardaCambio(inquilino, id, vista.version.numero, accion), seleccion);
  },

  guardaEnBiblioteca(indice, nombre) {
    return enCola(get, set, (inquilino, id) => guardaBloque(inquilino, id, indice, nombre));
  },

  revisa() {
    return enCola(get, set, (inquilino, id) => revisaLanding(inquilino, id), undefined, 'revisando');
  },

  aprueba() {
    return enCola(get, set, (inquilino, id, vista) => apruebaLanding(inquilino, id, vista.version.numero), undefined, 'aprobando');
  },

  reescribe(indice) {
    return enCola(get, set, (inquilino, id) => reescribeSeccion(inquilino, id, indice));
  },

  descartaReescritura() {
    return enCola(get, set, (inquilino, id) => descartaReescritura(inquilino, id));
  },

  comenta(bloque, texto) {
    return enCola(get, set, (inquilino, id) => comentaSeccion(inquilino, id, bloque, texto));
  },

  cierraComentario(comentario) {
    return enCola(get, set, (inquilino, id) => cierraComentario(inquilino, id, comentario));
  },

  async refresca() {
    const { inquilino, id, vista } = get();
    if (!inquilino || !id || !vista) return;
    const nueva = await abreLanding(inquilino, id).catch(() => null);
    if (nueva && get().vista?.version.numero === nueva.version.numero) set({ vista: nueva });
  },

  selecciona(indice) { set({ seleccion: indice }); },
  usaDispositivo(d) { set({ dispositivo: d }); },
}));
