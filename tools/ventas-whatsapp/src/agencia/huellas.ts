/**
 * El filtro de 8 palabras (RF-125 y RF-126) y la frontera del afinado (RF-127).
 *  - Al guardar un mensaje de un cliente de la agencia se guardan los HMAC de sus 8-gramas normalizados, no el texto
 *    (`conHuellas`). Viven lo que vive el texto (RF-129: los vacía el barrido de `guardado.ts`) y se van con el olvido.
 *  - Un caso común se compara por huellas contra las de todos los clientes y contra sus casos, y la respuesta es sí o
 *    no: ni el cliente, ni la conversación, ni el fragmento (O10 en el C3). Cada consulta queda anotada con quién la
 *    hizo, y hay un tope por persona al día: sondear con el filtro es lento y deja rastro.
 *  - El afinado solo recibe el almacén de casos comunes: el de los clientes no cabe en su firma.
 * El patrón de n-gramas tiene un primer uso en `tools/sistema-integrado/src/catalogo/index.ts`; este es el segundo, y
 * empaquetarlo pide tres (`docs/CREAR-UNA-HERRAMIENTA.md`).
 */
import { createHmac } from 'node:crypto';
import { DIA, pliega } from '../comun/base.js';
import type { Almacen } from '../almacen/almacen.js';
import type { Asercion, CasoDatos, Colecciones, NombreColeccion } from '../modelo.js';

/** El umbral de RF-126. Es un parámetro: la duda de la spec sigue abierta. */
export const PALABRAS_HUELLA = 8;
/** Consultas al filtro por persona en 24 horas. */
export const TOPE_CONSULTAS_DIA = 20;

/** Una sola llave para todos los clientes: el filtro compara entre ellos. Sale del secreto de la app, nunca se guarda. */
export const llaveDeHuellas = (secretoApp: string) => createHmac('sha256', secretoApp).update('ventas-whatsapp:huellas-8-gramas').digest('hex');

/** Los HMAC de los n-gramas de palabras del texto, plegado (sin acentos ni mayúsculas ni puntuación). */
export function huellasDe(texto: string, llave: string, n = PALABRAS_HUELLA): string[] {
  const palabras = pliega(texto).split(/[^a-z0-9ñ]+/).filter(Boolean);
  const hs = new Set<string>();
  for (let k = 0; k + n <= palabras.length; k++) hs.add(createHmac('sha256', llave).update(palabras.slice(k, k + n).join(' ')).digest('hex').slice(0, 32));
  return [...hs];
}

/** El almacén que anota las huellas de cada mensaje que se guarda de un cliente de la agencia. */
export function conHuellas(almacen: Almacen, llave: string): Almacen {
  const esAgencia = async (id: string) => (await almacen.inquilino(id))?.agencia !== undefined;
  return {
    ...almacen,
    de(inquilinoId) {
      const d = almacen.de(inquilinoId);
      const anota = async (id: string, waId: string, instante: number, texto: string) => {
        const hs = huellasDe(texto, llave);
        if (hs.length) await d.guarda('huellas', id, { id, waId, instante, hs });
        else await d.borra('huellas', id);
      };
      return {
        ...d,
        async guarda<K extends NombreColeccion>(col: K, id: string, valor: Colecciones[K]) {
          await d.guarda(col, id, valor);
          if ((col !== 'mensajes' && col !== 'historial') || !(await esAgencia(inquilinoId))) return;
          if (col === 'mensajes') { const m = valor as Colecciones['mensajes']; await anota(m.wamid, m.waId, m.instante, m.resumen); return; }
          const h = valor as Colecciones['historial'];
          for (const m of h.mensajes) await anota(m.wamid, h.waId, m.instante, m.texto ?? '');
        },
      };
    },
  };
}

/** Los textos de un caso: título, turnos y lo que esperan sus aserciones. Cada uno por separado. */
export const textosDe = (c: Pick<CasoDatos, 'titulo' | 'turnos' | 'espera'>) =>
  [c.titulo, ...c.turnos, ...c.espera.flatMap((a) => ('texto' in a ? [a.texto] : []))];

/**
 * RF-126: ¿repite el caso 8 palabras seguidas de alguna conversación guardada, o de un caso de un cliente? Recibe el
 * almacén con los plazos: las huellas vencidas no cuentan aunque el barrido no haya corrido.
 */
export async function pareceConversacion(almacen: Almacen, llave: string, caso: Pick<CasoDatos, 'titulo' | 'turnos' | 'espera'>): Promise<boolean> {
  const buscadas = new Set(textosDe(caso).flatMap((t) => huellasDe(t, llave)));
  if (!buscadas.size) return false;
  let parecido = false;
  for (const i of await almacen.inquilinos()) {
    if (!i.agencia) continue;
    const d = almacen.de(i.id);
    for (const h of await d.lista('huellas')) if (h.hs.some((x) => buscadas.has(x))) parecido = true;
    for (const c of await d.lista('casosBot')) if (textosDe(c).some((t) => huellasDe(t, llave).some((x) => buscadas.has(x)))) parecido = true;
  }
  return parecido;
}

/** RF-125: un caso común. Sintético, escrito por una persona; no es de ningún cliente y se queda si uno se va (RF-143). */
export interface CasoComun extends CasoDatos { por: string; en: number }
export interface ConsultaFiltro { por: string; en: number; aceptado: boolean }

/** El almacén de los casos comunes, aparte del de los clientes. */
export interface CasosComunes {
  lista(): Promise<CasoComun[]>;
  guarda(c: CasoComun): Promise<void>;
  /** Cada consulta al filtro: quién, cuándo y si pasó. Sin texto. */
  consultas(): Promise<ConsultaFiltro[]>;
  anota(c: ConsultaFiltro): Promise<void>;
}

export function comunesEnMemoria(): CasosComunes {
  const casos = new Map<string, CasoComun>();
  const consultas: ConsultaFiltro[] = [];
  return {
    async lista() { return [...casos.values()].map((c) => structuredClone(c)); },
    async guarda(c) { casos.set(c.id, structuredClone(c)); },
    async consultas() { return [...consultas]; },
    async anota(c) { consultas.push({ ...c }); },
  };
}

/** ¿Ya llegó la persona a su tope de consultas en las últimas 24 horas? */
export async function sinConsultas(comunes: CasosComunes, persona: string, ahora: number, tope = TOPE_CONSULTAS_DIA): Promise<boolean> {
  return (await comunes.consultas()).filter((c) => c.por === persona && c.en > ahora - DIA).length >= tope;
}

/**
 * RF-127: lo único que lee un afinado, si un día se construye. Recibe los casos comunes y nada más: no hay parámetro
 * por donde le llegue el almacén de los clientes. Sale lo que el caso escribe y espera; ni quién lo escribió.
 */
export async function conjuntoDeAfinado(comunes: Pick<CasosComunes, 'lista'>): Promise<Array<{ turnos: string[]; espera: Asercion[] }>> {
  return (await comunes.lista()).map((c) => ({ turnos: [...c.turnos], espera: c.espera.map((a) => ({ ...a })) }));
}
