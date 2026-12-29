/**
 * Revisar y corregir, cliente por cliente (RF-112 a RF-118). Lo que hace una persona de la agencia con el bot de un
 * cliente que tiene asignado: ver sus conversaciones, abrir una, marcar una respuesta mala, proponer una corrección y
 * ver sus cifras por versión.
 *  - RF-112 y RF-113: la asignación viene de UNA fuente (`Personal`; en producción, la de la plataforma t25). Lo ajeno
 *    y lo inexistente responden lo mismo y por el mismo camino: las dos lecturas se hacen siempre.
 *  - RF-114: cada acceso va a la cadena del cliente con quién y cuándo, sin texto. Sin cadena no se abre nada.
 *  - Lo que ve la persona pasa por los plazos (`conPlazos`) y no lleva el teléfono de quien escribe.
 */
import type { GeneradorIds, Reloj, Resultado } from '../comun/base.js';
import type { Almacen, AlmacenInquilino } from '../almacen/almacen.js';
import type { Caso, Inquilino, Marca, Mensaje, MotivoMarca, MotivoTraspaso, VersionBot } from '../modelo.js';
import type { Trazabilidad } from '../trazabilidad/cadena.js';
import { conPlazos } from './guardado.js';
import { aplicaCorrecciones, creaVersion, type Correccion } from './versiones.js';
import type { InformeMes } from './informe.js';

/** Quién de la agencia tiene asignado qué cliente. Una sola fuente: dos listas de quién ve a quién divergen. */
export interface Personal {
  asignados(persona: string): Promise<string[]>;
  /** Quiénes tienen asignado a un cliente: RF-154 pregunta si hay alguien más que quien escribió el cambio. */
  asignadasA(clienteId: string): Promise<string[]>;
}

export function personalEnMemoria(asignaciones: Record<string, string[]>): Personal {
  return {
    async asignados(persona) { return [...(asignaciones[persona] ?? [])]; },
    async asignadasA(clienteId) { return Object.keys(asignaciones).filter((p) => asignaciones[p]!.includes(clienteId)).sort(); },
  };
}

export const MOTIVOS_MARCA: readonly MotivoMarca[] = ['dato_incorrecto', 'invento', 'debio_traspasar', 'no_entendio', 'tono', 'fuera_de_tema'];

/** RF-113: la única respuesta para un cliente ajeno, inexistente o fuera del modo agencia. */
export const NO_EXISTE = Object.freeze({ ok: false as const, error: 'no existe' });

export type Acceso = { i: Inquilino; datos: AlmacenInquilino; traza: Trazabilidad };

/**
 * El único camino de entrada a un cliente para una persona de la agencia, y su registro en la cadena (RF-113 y
 * RF-114). Lo usan la revisión y el laboratorio. `almacen` ya va con los plazos.
 */
export function creaEntrada(o: { almacen: Almacen; personal: Personal; traza: Trazabilidad | null }) {
  /** Las dos lecturas van siempre, asignado o no, para que el tiempo tampoco distinga. */
  async function entra(persona: string, clienteId: string): Promise<Acceso | typeof NO_EXISTE> {
    const [asignados, i] = await Promise.all([o.personal.asignados(persona), o.almacen.inquilino(clienteId)]);
    if (!asignados.includes(clienteId) || !i?.agencia) return NO_EXISTE;
    if (!o.traza) return NO_EXISTE;
    return { i, datos: o.almacen.de(clienteId), traza: o.traza };
  }
  /** RF-114: quién y cuándo, en la cadena del cliente. Sin texto: la acción y los ids. */
  const registra = (a: Acceso, persona: string, accion: string, ref: string, datos: Record<string, string | number> = {}) =>
    a.traza.registra(a.i.id, 'ACCESO_AGENCIA', ref, { accion, ref, ...datos }, { accion, ...datos }, `agencia:${persona}`);
  return { entra, registra };
}

export interface CifrasVersion {
  version: string;
  conversaciones: number;
  traspasadas: number;
  /** Conversaciones sin traspaso entre las que atendió; `null` si no atendió ninguna. */
  tasaResolucion: number | null;
  traspasosPorMotivo: Partial<Record<MotivoTraspaso, number>>;
  /** Minutos entre el traspaso y que el cliente lo tomó. */
  minutosParaContestar: { casos: number; mediana: number | null };
}

/** RF-118: las cifras de cada versión, sin texto. Las usa también el archivo de salida (RF-142). */
export function cifrasPorVersion(mensajes: Mensaje[], casos: Caso[]): CifrasVersion[] {
  const porVersion = new Map<string, Set<string>>();
  for (const m of mensajes) if (m.autor === 'agente' && m.version) porVersion.set(m.version, (porVersion.get(m.version) ?? new Set()).add(m.conversacionId));
  return [...porVersion].sort(([x], [y]) => x.localeCompare(y)).map(([version, convs]) => {
    const suyos = casos.filter((c) => c.version === version);
    const traspasadas = new Set(suyos.map((c) => c.conversacionId)).size;
    const minutos = suyos.filter((c) => c.tomadoEn !== undefined).map((c) => (c.tomadoEn! - c.abiertoEn) / 60_000).sort((x, y) => x - y);
    const motivos: Partial<Record<MotivoTraspaso, number>> = {};
    for (const c of suyos) motivos[c.motivo] = (motivos[c.motivo] ?? 0) + 1;
    return {
      version, conversaciones: convs.size, traspasadas, tasaResolucion: convs.size ? (convs.size - traspasadas) / convs.size : null, traspasosPorMotivo: motivos,
      minutosParaContestar: { casos: minutos.length, mediana: minutos.length ? minutos[Math.floor((minutos.length - 1) / 2)]! : null },
    };
  });
}

export interface OpcionesRevision {
  /** El almacén crudo: la revisión lo ve a través de los plazos. */
  almacen: Almacen;
  personal: Personal;
  traza: Trazabilidad | null;
  reloj: Reloj;
  ids: GeneradorIds;
}

export function creaRevision(o: OpcionesRevision) {
  const almacen = conPlazos(o.almacen, o.reloj);
  const { entra, registra } = creaEntrada({ almacen, personal: o.personal, traza: o.traza });

  return {
    /** RF-112: las conversaciones del cliente, sin texto ni teléfono. */
    async conversaciones(persona: string, clienteId: string) {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      await registra(a, persona, 'lista', clienteId);
      const lista = (await a.datos.lista('conversaciones')).map((c) => ({ id: c.id, estado: c.estado, abiertaEn: c.abiertaEn, ultimoMensajeEn: c.ultimoMensajeEn, ...(c.version ? { version: c.version } : {}) }));
      return { ok: true as const, valor: lista.sort((x, y) => y.ultimoMensajeEn - x.ultimoMensajeEn) };
    },
    /** RF-112 y RF-114: abrir una conversación queda en la cadena. La persona ve el texto vigente, no el teléfono. */
    async abre(persona: string, clienteId: string, conversacionId: string) {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      const c = await a.datos.lee('conversaciones', conversacionId);
      if (!c) return NO_EXISTE;
      await registra(a, persona, 'abre', conversacionId);
      const mensajes = (await a.datos.lista('mensajes')).filter((m) => m.conversacionId === conversacionId).sort((x, y) => x.instante - y.instante)
        .map((m) => ({ wamid: m.wamid, direccion: m.direccion, autor: m.autor, resumen: m.resumen, instante: m.instante, ...(m.version ? { version: m.version } : {}) }));
      return { ok: true as const, valor: { id: c.id, estado: c.estado, mensajes } };
    },
    /** RF-115: una respuesta del bot marcada como mala, con su motivo de la lista. Sin nota: el texto no sale de su plazo. */
    async marca(persona: string, clienteId: string, wamid: string, motivo: MotivoMarca): Promise<Resultado<Marca>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      if (!MOTIVOS_MARCA.includes(motivo)) return { ok: false, error: `motivo fuera de la lista: ${MOTIVOS_MARCA.join(', ')}` };
      const m = await a.datos.lee('mensajes', wamid);
      if (!m || m.autor !== 'agente' || m.direccion !== 'saliente') return NO_EXISTE;
      const marca: Marca = { id: o.ids('marca'), wamid, conversacionId: m.conversacionId, motivo, por: persona, en: o.reloj(), ...(m.version ? { version: m.version } : {}) };
      await a.datos.guarda('marcas', marca.id, marca);
      await registra(a, persona, 'marca', marca.id, { motivo });
      return { ok: true, valor: marca };
    },
    /**
     * RF-116: la corrección crea una versión candidata en ESE cliente, sobre la activa. Puede llevar varias correcciones;
     * qué tipo de cambio es lo calcula `aprobacion.ts` (RF-144): la persona no lo declara.
     */
    async corrige(persona: string, clienteId: string, correccion: Correccion | Correccion[]): Promise<Resultado<VersionBot>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      const base = a.i.agencia?.version ? await a.datos.lee('versiones', a.i.agencia.version) : undefined;
      if (!base) return { ok: false, error: 'el bot de este cliente no tiene versión activa: primero se enciende' };
      const lista = Array.isArray(correccion) ? correccion : [correccion];
      for (const c of lista) if (c.tipo === 'respuesta' && !(await a.datos.lee('marcas', c.marcaId))) return NO_EXISTE;
      const nuevo = aplicaCorrecciones(base.contenido, lista);
      if (!nuevo.ok) return nuevo;
      const v = await creaVersion(a.datos, nuevo.valor, persona, o.reloj(), base.id);
      await registra(a, persona, 'corrige', v.id, { tipo: lista.map((c) => c.tipo).join(','), desde: base.id });
      return { ok: true, valor: v };
    },
    /** RF-140: los informes del mes del cliente, del más reciente al más viejo. */
    async informes(persona: string, clienteId: string): Promise<Resultado<InformeMes[]>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      await registra(a, persona, 'informes', clienteId);
      return { ok: true, valor: (await a.datos.lista('informes')).sort((x, y) => y.mes.localeCompare(x.mes)) };
    },
    /** RF-118: por versión y sin texto, resolución, traspasos por motivo y lo que tarda el cliente en contestarlos. */
    async cifras(persona: string, clienteId: string): Promise<Resultado<CifrasVersion[]>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      await registra(a, persona, 'cifras', clienteId);
      const [mensajes, casos] = await Promise.all([a.datos.lista('mensajes'), a.datos.lista('casos')]);
      return { ok: true, valor: cifrasPorVersion(mensajes, casos) };
    },
  };
}

export type Revision = ReturnType<typeof creaRevision>;
