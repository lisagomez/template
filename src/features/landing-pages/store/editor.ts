/**
 * El estado del editor visual. Cada cambio sale en orden, uno tras otro, con la versión que se tenía delante: si otra
 * pestaña guardó encima, el editor se detiene y pide recargar en vez de pisarla. Un cambio rechazado deja la página
 * como estaba y dice por qué.
 */
import { create } from 'zustand';
import { abreLanding, guardaBloque, guardaCambio, type Accion, type ResultadoGuardado, type VistaEditor } from '../services/editor';

export type Dispositivo = 'escritorio' | 'movil';

export type EstadoGuardado =
  | { readonly estado: 'guardado' }
  | { readonly estado: 'guardando' }
  | { readonly estado: 'rechazado' | 'conflicto' | 'error'; readonly mensaje: string };

export type Carga = { readonly tipo: 'cargando' } | { readonly tipo: 'lista' } | { readonly tipo: 'fallo'; readonly mensaje: string };

interface Editor {
  readonly inquilino: string | null;
  readonly id: string | null;
  readonly carga: Carga;
  readonly vista: VistaEditor | null;
  readonly seleccion: number | null;
  readonly dispositivo: Dispositivo;
  readonly guardado: EstadoGuardado;
  abre(inquilino: string, id: string): Promise<void>;
  /** Manda una acción. `seleccion` es el bloque que queda elegido si sale bien (`null` lo suelta). */
  envia(accion: Accion, seleccion?: number | null): Promise<boolean>;
  /** Guarda la sección `indice` en la biblioteca del negocio. La landing no cambia de versión. */
  guardaEnBiblioteca(indice: number, nombre: string): Promise<boolean>;
  selecciona(indice: number | null): void;
  usaDispositivo(d: Dispositivo): void;
}

let cola: Promise<unknown> = Promise.resolve();

const mensajeDe = (e: unknown) => (e instanceof Error ? e.message : String(e));

type Pide = (inquilino: string, id: string, vista: VistaEditor) => Promise<ResultadoGuardado>;
type Fija = (parcial: Partial<Editor>) => void;

/** Una petición tras otra: cada una sale con la versión que dejó la anterior. Un conflicto detiene todo hasta recargar. */
function enCola(get: () => Editor, set: Fija, pide: Pide, seleccion?: number | null): Promise<boolean> {
  const paso = cola.then(async () => {
    const { inquilino, id, vista, guardado } = get();
    if (!inquilino || !id || !vista || guardado.estado === 'conflicto') return false;
    set({ guardado: { estado: 'guardando' } });
    const r = await pide(inquilino, id, vista);
    if (!r.ok) {
      set({ guardado: { estado: r.tipo === 'rechazo' ? 'rechazado' : r.tipo, mensaje: r.mensaje } });
      return false;
    }
    const elegido = seleccion === undefined ? get().seleccion : seleccion;
    set({ vista: r.vista, guardado: { estado: 'guardado' }, seleccion: elegido !== null && elegido < r.vista.bloques.length ? elegido : null });
    return true;
  });
  cola = paso.catch(() => false);
  return paso;
}

export const useEditor = create<Editor>((set, get) => ({
  inquilino: null, id: null, carga: { tipo: 'cargando' }, vista: null, seleccion: null, dispositivo: 'escritorio', guardado: { estado: 'guardado' },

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

  selecciona(indice) { set({ seleccion: indice }); },
  usaDispositivo(d) { set({ dispositivo: d }); },
}));
