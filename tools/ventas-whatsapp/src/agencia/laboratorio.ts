/**
 * Los casos del laboratorio del modo agencia (RF-122 a RF-127): de dónde salen y dónde viven.
 *  - Un caso de un cliente sale de una conversación (desidentificada y confirmada una por una, RF-122 y RF-123) o lo
 *    escribe una persona, y vive solo en la colección de ese cliente (RF-124).
 *  - Un caso común es sintético, lo escribe una persona y corre en los bots de todos los clientes (RF-125). Antes de
 *    guardarse pasa el filtro de 8 palabras, que contesta sí o no (RF-126).
 * Todo entra por el mismo camino que la revisión (`creaEntrada`): lo ajeno no existe y cada paso queda en la cadena.
 */
import type { Reloj, Resultado } from '../comun/base.js';
import type { Almacen, AlmacenInquilino } from '../almacen/almacen.js';
import type { CasoCliente } from '../modelo.js';
import type { Trazabilidad } from '../trazabilidad/cadena.js';
import { conPlazos } from './guardado.js';
import { creaEntrada, NO_EXISTE, type Personal } from './revision.js';
import { MAX_TURNOS, validaCaso } from './casos.js';
import { desidentifica, resumenQuitados, type Conocidos, type Desidentificado } from './desidentifica.js';
import { pareceConversacion, sinConsultas, textosDe, TOPE_CONSULTAS_DIA, type CasoComun, type CasosComunes } from './huellas.js';

/** RF-126: la única respuesta del filtro. Ni el cliente, ni la conversación, ni el fragmento. */
export const PARECIDO = 'se parece a una conversación guardada: escribe el caso con tus palabras';

export interface OpcionesLaboratorio {
  /** El almacén crudo: el laboratorio lo ve a través de los plazos. */
  almacen: Almacen;
  personal: Personal;
  traza: Trazabilidad | null;
  reloj: Reloj;
  comunes: CasosComunes;
  /** La misma llave con la que el vendedor guarda las huellas: `llaveDeHuellas(secretos.app)`. */
  llaveHuellas: string;
  topeConsultasDia?: number;
}

/** Lo que el cliente ya sabe de quien le escribe: con eso el redactor busca nombres, direcciones y folios. */
async function conocidosDe(datos: AlmacenInquilino): Promise<Conocidos> {
  const [contactos, pedidos, citas] = await Promise.all([datos.lista('contactos'), datos.lista('pedidos'), datos.lista('citas')]);
  return {
    nombres: contactos.map((c) => c.nombre ?? '').filter(Boolean),
    direcciones: pedidos.map((p) => p.entrega?.direccion ?? '').filter(Boolean),
    pedidos: pedidos.map((p) => p.id), citas: citas.map((c) => c.id),
  };
}

const suma = (a: Desidentificado['quitados'], b: Desidentificado['quitados']) => {
  for (const [k, n] of Object.entries(b) as Array<[keyof typeof b, number]>) a[k] = (a[k] ?? 0) + n;
  return a;
};

export function creaLaboratorio(o: OpcionesLaboratorio) {
  const almacen = conPlazos(o.almacen, o.reloj);
  const { entra, registra } = creaEntrada({ almacen, personal: o.personal, traza: o.traza });

  return {
    /** RF-119: los casos de este cliente y los comunes, por título. Para la pantalla del laboratorio. */
    async casos(persona: string, clienteId: string): Promise<Resultado<{ delCliente: Array<{ id: string; titulo: string }>; comunes: Array<{ id: string; titulo: string }> }>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      await registra(a, persona, 'casos', clienteId);
      const titulo = (c: { id: string; titulo: string }) => ({ id: c.id, titulo: c.titulo });
      return { ok: true, valor: { delCliente: (await a.datos.lista('casosBot')).map(titulo), comunes: (await o.comunes.lista()).map(titulo) } };
    },
    /**
     * RF-122: lo que escribió la persona en una conversación, sin nombres, teléfonos, correos, direcciones ni folios, y
     * cuántos quitó de cada tipo. No guarda nada: guardar pide la confirmación (RF-123).
     */
    async desidentifica(persona: string, clienteId: string, conversacionId: string): Promise<Resultado<{ turnos: string[]; quitados: Desidentificado['quitados'] }>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      if (!(await a.datos.lee('conversaciones', conversacionId))) return NO_EXISTE;
      const entrantes = (await a.datos.lista('mensajes')).filter((m) => m.conversacionId === conversacionId && m.direccion === 'entrante' && m.resumen)
        .sort((x, y) => x.instante - y.instante).slice(-MAX_TURNOS);
      if (!entrantes.length) return { ok: false, error: 'esa conversación ya no tiene texto: pasó su plazo de 30 días' };
      const conocidos = await conocidosDe(a.datos);
      const hechos = entrantes.map((m) => desidentifica(m.resumen, conocidos));
      const quitados = hechos.reduce((q, h) => suma(q, h.quitados), {} as Desidentificado['quitados']);
      await registra(a, persona, 'desidentifica', conversacionId);
      return { ok: true, valor: { turnos: hechos.map((h) => h.texto), quitados } };
    },

    /**
     * RF-123 y RF-124: guarda un caso en ESE cliente. Si sale de una conversación, solo con la confirmación de que ya no
     * identifica a nadie, y la conversación tiene que ser de ese cliente. El redactor vuelve a pasar: si todavía
     * encuentra algo, dice qué tipos y no guarda.
     */
    async guardaCaso(persona: string, clienteId: string, caso: unknown, de: { deConversacion?: string; confirmo?: boolean } = {}): Promise<Resultado<CasoCliente>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      const v = validaCaso(caso);
      if (!v.ok) return v;
      if (de.deConversacion !== undefined) {
        if (!(await a.datos.lee('conversaciones', de.deConversacion))) return NO_EXISTE;
        if (de.confirmo !== true) return { ok: false, error: 'sin la confirmación de que el caso ya no identifica a nadie, no se guarda' };
      }
      const conocidos = await conocidosDe(a.datos);
      const quedan = textosDe(v.valor).reduce((q, t) => suma(q, desidentifica(t, conocidos).quitados), {} as Desidentificado['quitados']);
      if (Object.keys(quedan).length) return { ok: false, error: `el caso todavía identifica (${resumenQuitados(quedan)}): quítalo antes de guardarlo` };
      if (await a.datos.lee('casosBot', v.valor.id)) return { ok: false, error: 'ya hay un caso con ese id en este cliente' };
      const guardado: CasoCliente = { ...v.valor, por: persona, en: o.reloj(), ...(de.deConversacion ? { deConversacion: de.deConversacion } : {}) };
      await a.datos.guarda('casosBot', guardado.id, guardado);
      await registra(a, persona, 'guarda_caso', guardado.id, de.deConversacion ? { de: de.deConversacion } : {});
      return { ok: true, valor: guardado };
    },

    /**
     * RF-125 y RF-126: un caso común, sintético y escrito por una persona de la agencia. No acepta que venga de una
     * conversación. Si repite 8 palabras seguidas de lo guardado, se rechaza con una sola respuesta. Cada consulta
     * queda anotada, y hay un tope por persona al día.
     */
    async proponeComun(persona: string, caso: unknown): Promise<Resultado<CasoComun>> {
      if (!(await o.personal.asignados(persona)).length) return NO_EXISTE;
      if (caso && typeof caso === 'object' && 'deConversacion' in caso) return { ok: false, error: 'un caso común es sintético: no sale de una conversación' };
      const v = validaCaso(caso);
      if (!v.ok) return v;
      const ahora = o.reloj();
      if (await sinConsultas(o.comunes, persona, ahora, o.topeConsultasDia ?? TOPE_CONSULTAS_DIA)) return { ok: false, error: 'llegaste al tope de consultas al filtro por hoy' };
      const parece = await pareceConversacion(almacen, o.llaveHuellas, v.valor);
      await o.comunes.anota({ por: persona, en: ahora, aceptado: !parece });
      if (parece) return { ok: false, error: PARECIDO };
      if ((await o.comunes.lista()).some((c) => c.id === v.valor.id)) return { ok: false, error: 'ya hay un caso común con ese id' };
      const comun: CasoComun = { ...v.valor, por: persona, en: ahora };
      await o.comunes.guarda(comun);
      return { ok: true, valor: comun };
    },
  };
}

export type Laboratorio = ReturnType<typeof creaLaboratorio>;
