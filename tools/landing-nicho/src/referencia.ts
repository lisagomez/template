/**
 * La referencia del Supervisor y el gate de giro. El Supervisor la arma de su lado: corpus, expediente
 * del Orquestador y medidor. Nada de esto viaja en el paquete.
 *
 * Giro regulado: el veredicto lo da siempre el motor determinista del grafo. Sin regla, en conflicto
 * o en duda no hay veredicto, y una certeza inventada daña a terceros: no es firmable.
 */
import { evaluaSeguro, seleccionaDominios, validaConocimiento } from '../../grafo-conocimiento/dist/index.js';
import conocimiento from '../../conocimiento/dist/index.js';
import type { ConsultaGiro, Medir, ReferenciaLanding, ResultadoGiro } from './chequeos/lector.js';
import type { Inquilino } from './contratos.js';
import { ajenosDe } from './corpus.js';
import type { Expediente } from './departamento.js';

/** Dominios sembrados por giro. Un giro que no está aquí no tiene regla, y eso no es un sí. */
const DOMINIOS_DE_GIRO: Readonly<Record<string, readonly string[]>> = {
  finanzas: ['mx-servicios-financieros'],
  seguros: ['mx-agentes-de-seguros'],
};

const FAVORABLES = new Set(['permitido', 'procedente', 'deducible']);

export const sinVeredicto = (detalle: string): ResultadoGiro => ({ estado: 'sin_veredicto', detalle });

/** Consulta el grafo. Solo pasa lo que el motor resuelve con regla, y favorable, en todas las promesas. */
export const consultaGrafo: ConsultaGiro = (giro, textos) => {
  const dominios = DOMINIOS_DE_GIRO[giro];
  if (!dominios) return sinVeredicto(`no hay dominio sembrado para el giro «${giro}»`);
  const v = validaConocimiento(conocimiento);
  if (!v.ok || !v.conocimiento) return sinVeredicto('el conocimiento no valida');
  const mio = seleccionaDominios(v.conocimiento, dominios);
  const r = evaluaSeguro(mio, { contexto: { jurisdiccion: 'MX', dimension: 'regulatorio', regimen: 'GENERAL', fecha: new Date().toISOString().slice(0, 10) }, conceptos: textos.map((descripcion) => ({ descripcion })) });
  if (!('conceptos' in r)) return sinVeredicto(`el motor no respondió: ${r.tipo}`);
  const dudosos = r.conceptos.filter((c) => c.motivo !== 'regla' || !FAVORABLES.has(String(c.veredicto)));
  return dudosos.length ? sinVeredicto(`${dudosos.length} de ${textos.length} promesas sin regla favorable`) : { estado: 'ok', detalle: `${textos.length} promesas con regla favorable` };
};

export interface OpcionesReferencia {
  readonly inquilinos: ReadonlyMap<string, Inquilino>;
  readonly expediente: Expediente;
  readonly medir: Medir;
  readonly consultaGiro?: ConsultaGiro;
}

export function creaReferencia(o: OpcionesReferencia) {
  return (inquilino: string | null): ReferenciaLanding | null => {
    const i = inquilino ? o.inquilinos.get(inquilino) : undefined;
    if (!i) return null;
    return {
      inquilino: i, marca: o.expediente.leeMarca(i.slug), ajenos: ajenosDe(o.inquilinos, i.slug),
      pedido: (taskId) => o.expediente.leePedido(i.slug, taskId), medir: o.medir, consultaGiro: o.consultaGiro ?? consultaGrafo,
    };
  };
}
