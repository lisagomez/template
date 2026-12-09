/**
 * Las trazas del análisis de anuncios (PRP-024, fase 5), sobre el trazador de la plataforma. Su lista blanca deja pasar
 * cualquier `t25.*`, también con contenido (Gotchas del PRP), así que aquí va una lista CERRADA de claves encima: lo que
 * no está en ella se tira antes de llegar al trazador, y se cuenta. Una traza lleva ids opacos, nombres de operación y
 * estados; nunca una cifra, un nombre ni un campo del export del cliente.
 *
 * Los nombres de los spans también son fijos: un nombre no pasa por ninguna lista, así que nunca lleva un dato.
 */
import type { Atributo, Obs, SpanVivo } from '../../../plataforma/dist/obs/index.js';

export const CLAVES_ANUNCIOS = [
  'gen_ai.operation.name', 'gen_ai.agent.name', 'gen_ai.tool.name',
  'http.request.method', 'http.response.status_code',
  'db.system.name', 'db.operation.name', 'error.type',
  't25.comando', 't25.tenant', 't25.estado', 't25.entrega', 't25.descartados',
  // PRP-026: de cada llamada a Meta, la versión que dijo y el mayor porcentaje de uso de sus cabeceras. Nunca la URL.
  't25.meta.version', 't25.meta.uso',
] as const;

/**
 * Los nombres de los spans que emite el análisis: el árbol de un pedido y la raíz de cada comando del CLI. Las
 * propuestas (PRP-025, fase 4) leen sus lotes con el mismo `SELECT gn_lotes`, y en lugar de `analiza` llevan la lectura
 * de las órdenes abiertas, `propone` y `supervisa`.
 */
export const SPANS_ANUNCIOS = {
  agente: 'invoke_agent growth-nova',
  tarjeta: 'GET /.well-known/agent-card.json',
  herramienta: (skill: string) => `execute_tool ${skill}`,
  leeLote: 'SELECT gn_lotes',
  analiza: 'analiza',
  leeOrdenes: 'SELECT gn_ordenes',
  propone: 'propone',
  supervisa: 'supervisa',
  anota: 'INSERT gn_entregas',
  comando: (comando: string) => `growth-nova ${comando}`,
  /** PRP-026: una llamada a Meta, por la clase de su ruta; nunca la ruta con sus ids. */
  meta: (clase: 'insights' | 'cells' | 'permissions' | 'adaccounts') => `GET meta ${clase}`,
} as const;

const CERRADA: ReadonlySet<string> = new Set(CLAVES_ANUNCIOS);

export interface ObsAcotado extends Obs { descartados(): number }

/** El trazador con la lista cerrada delante: lo de fuera no llega ni al span, y se cuenta. */
export function acotado(obs: Obs): ObsAcotado {
  let descartados = 0;
  const filtra = (a: Record<string, Atributo | null | undefined>) => {
    const dentro: Record<string, Atributo | null | undefined> = {};
    for (const [k, v] of Object.entries(a)) {
      if (CERRADA.has(k)) dentro[k] = v;
      else if (v !== null && v !== undefined) descartados++;
    }
    return dentro;
  };
  return {
    descartados: () => descartados,
    span: (nombre, atributos, fn, o) => obs.span(nombre, filtra(atributos), (cabeceras, s) => {
      const vivo: SpanVivo = { traceId: s.traceId, spanId: s.spanId, atributos: (a) => s.atributos(filtra(a)), error: (tipo) => s.error(tipo) };
      return fn(cabeceras, vivo);
    }, o),
  };
}

/** Los tipos de span de OTLP que se usan aquí. */
export const TIPO_SPAN = { interno: 1, servidor: 2, cliente: 3 } as const;
