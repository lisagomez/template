/**
 * La skill de propuestas (PRP-025, fase 4), de solo lectura y sin modelo. El workspace sale del token y su agencia del
 * registro, como en el análisis. La entrada son solo referencias a lotes; el catálogo es el del repo, cargado al
 * arrancar, y la semilla y las muestras son las del contrato. El agente lee los lotes y las órdenes abiertas, propone,
 * y el supervisor re-ejecuta y juzga la entrega antes de que salga: una entrega que no pasa no se responde. Cada
 * respuesta queda en el registro de entregas, con la huella del catálogo, antes de salir.
 *
 * Solo un workspace ficticio. Una clínica real espera la revisión de la AISIA para el vertical dental (PRP-025,
 * Gobernanza), y el catálogo vale solo con sintéticos hasta que el laboratorio firme su CDC.
 */
import type { PeticionA2A, RespuestaA2A } from '../../../trio/dist/a2a/index.js';
import { ENTRADA_PROPUESTAS } from '../contrato.js';
import { ambitoDe, type InquilinoGrowth, type RegistroDeInquilinos } from '../marca/inquilinos.js';
import type { RegistroDeEntregas } from '../anuncios/entrega.js';
import { anotacionDePropuestas, lotesPorTipo, previasDe, propuestasDeLotes, SKILL_PROPUESTAS, type LectorDePropuestas } from '../anuncios/propuestas.js';
import { SPANS_ANUNCIOS, TIPO_SPAN } from '../anuncios/trazas.js';
import { cargaCatalogo, type Catalogo } from '../cerebro/catalogo.js';
import { supervisaPropuestas } from '../cerebro/supervisa.js';
import { sinObs, type Obs } from '../../../plataforma/dist/obs/index.js';
import { esReal } from './anuncios.js';

export { SKILL_PROPUESTAS } from '../anuncios/propuestas.js';

const NO_EXISTE: RespuestaA2A = { estado: 'rechazada', motivo: 'no existe para este inquilino' };
const MOTIVO = {
  entrada: 'entrada inválida: la skill recibe solo { lotes }, un lote por tipo',
  repetido: 'entrada inválida: un lote por tipo',
  semanas: 'falta el lote semanal por anuncio: sin él no hay propuestas',
} as const;

export interface OpcionesDePropuestas {
  /** El catálogo del repo por omisión. Se inyecta solo para que una prueba proponga con otro. */
  readonly catalogo?: Catalogo;
  /** El reloj con que se decide qué orden sigue vigente. */
  readonly ahora?: () => Date;
  /** El supervisor. Se inyecta solo para que una prueba demuestre que el manejador no responde lo que no pasa. */
  readonly supervisa?: typeof supervisaPropuestas;
}

/**
 * Atiende `growth-nova.anuncios_propuestas`. Un lote ajeno, borrado o que no es del cerebro responde igual que uno que
 * no existe. Con `obs`, cada pedido deja `execute_tool` y debajo la lectura de los lotes, la de las órdenes, `propone`,
 * `supervisa` y la anotación, con la lista cerrada de claves.
 */
export function manejadorPropuestas(almacen: LectorDePropuestas & RegistroDeEntregas, inquilinos: RegistroDeInquilinos, obs: Obs = sinObs, o: OpcionesDePropuestas = {}): (p: PeticionA2A) => Promise<RespuestaA2A> {
  const cat = o.catalogo ?? cargaCatalogo();
  const ahora = o.ahora ?? (() => new Date());
  const supervisa = o.supervisa ?? supervisaPropuestas;
  const db = (operacion: string) => ({ 'db.system.name': 'postgresql', 'db.operation.name': operacion });
  return (p) => obs.span(SPANS_ANUNCIOS.herramienta(p.skill), { 'gen_ai.operation.name': 'execute_tool', 'gen_ai.tool.name': p.skill, 't25.tenant': p.inquilino }, async (_c, s) => {
    const responde = (r: RespuestaA2A): RespuestaA2A => { s.atributos({ 't25.estado': r.estado }); return r; };
    if (p.skill !== SKILL_PROPUESTAS) return responde(NO_EXISTE);
    const entrada = ENTRADA_PROPUESTAS.safeParse(p.datos);
    if (!entrada.success) return responde({ estado: 'rechazada', motivo: MOTIVO.entrada });
    try {
      let inquilino: InquilinoGrowth;
      try { inquilino = inquilinos.de(p.inquilino); } catch { return responde(NO_EXISTE); }
      if (esReal(inquilino)) return responde(NO_EXISTE);
      const ambito = ambitoDe(inquilino);
      const ids = entrada.data.lotes;
      const vivos = await obs.span(SPANS_ANUNCIOS.leeLote, db('SELECT'), () => almacen.leeVarios(ambito, ids), { tipo: TIPO_SPAN.cliente });
      if (vivos.length !== ids.length) return responde(NO_EXISTE);
      const lotes = lotesPorTipo(vivos);
      if (lotes === 'no-existe') return responde(NO_EXISTE);
      if (lotes === 'repetido') return responde({ estado: 'rechazada', motivo: MOTIVO.repetido });
      if (lotes === 'sin-semanas') return responde({ estado: 'rechazada', motivo: MOTIVO.semanas });
      const ordenes = await obs.span(SPANS_ANUNCIOS.leeOrdenes, db('SELECT'), () => almacen.ordenesAbiertas(ambito, ahora()), { tipo: TIPO_SPAN.cliente });
      const previas = previasDe(ordenes);
      const r = await obs.span(SPANS_ANUNCIOS.propone, {}, async () => propuestasDeLotes(lotes, previas, cat));
      const juicio = await obs.span(SPANS_ANUNCIOS.supervisa, {}, async () => supervisa(r.entrega, r.lecturas, cat, previas));
      if (!juicio.ok) return responde({ estado: 'fallida', motivo: 'la entrega no pasa al supervisor: no sale' });
      const e = anotacionDePropuestas(lotes, ordenes.map((x) => x.orden), cat, r.entrega);
      // sin anotar no hay entrega: si el registro falla, la respuesta es fallida
      await obs.span(SPANS_ANUNCIOS.anota, db('INSERT'), () => almacen.anota(ambito, e), { tipo: TIPO_SPAN.cliente });
      s.atributos({ 't25.entrega': e.entrega });
      return responde({ estado: 'completada', artefactos: [{ nombre: 'propuestas', datos: r.entrega }, { nombre: 'entrega', datos: { entrega: e.entrega, huellaResultado: e.huellaResultado, huellaCatalogo: e.huellaCatalogo } }] });
    } catch (x) {
      s.error(x instanceof Error ? x.name : 'Error');
      return responde({ estado: 'fallida', motivo: 'las propuestas fallaron; el detalle no sale por esta vía' });
    }
  });
}
