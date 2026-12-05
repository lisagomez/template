/**
 * Las tres skills del análisis de anuncios (PRP-024, fase 2), de solo lectura y sin modelo. El workspace sale del token
 * (el inquilino) y su agencia, del registro: nunca de la petición. La entrada es solo la referencia al lote; el margen,
 * la semilla y la lectura quedaron fijos al cargarlo. La salida pasa por su esquema estricto antes de responder.
 *
 * Un error se responde con un motivo genérico y se atrapa aquí: el servicio del trío escribe en el log el mensaje de lo
 * que se le escapa, y el mensaje de un lector puede traer fechas o nombres del cliente.
 */
import type { ManejadorA2A, PeticionA2A, RespuestaA2A } from '../../../trio/dist/a2a/index.js';
import { analizaComponentes } from '../creativos/componentes.js';
import { analizaPruebaAB, CITAS_PRUEBA_AB } from '../creativos/estudio-ab.js';
import { CITAS_CONCILIACION, concilia } from '../creativos/conciliacion.js';
import { ENTRADA_ANUNCIOS, SKILLS_ANUNCIOS } from '../contrato.js';
import { ambitoDe, type InquilinoGrowth, type RegistroDeInquilinos } from '../marca/inquilinos.js';
import type { LectorDeLotes, LoteGuardado, TipoDeLote } from '../anuncios/lotes.js';
import { glosarioDeLaEntrega } from '../anuncios/glosario.js';
import { SALIDAS } from '../anuncios/salida.js';

/** Semilla fija por versión del contrato (0.2.0): no es entrada de la skill. El registro de entregas la anota. */
export const SEMILLA_ANUNCIOS = 1;

const TIPO_DE_SKILL: Readonly<Record<string, TipoDeLote>> = {
  'growth-nova.anuncios_componentes': 'componentes', 'growth-nova.anuncios_prueba_ab': 'prueba_ab', 'growth-nova.anuncios_conciliacion': 'conciliacion',
};

const NO_EXISTE: RespuestaA2A = { estado: 'rechazada', motivo: 'no existe para este inquilino' };

/** Un inquilino real (D-6): el workspace o su cliente no son ficticios. Abre solo el análisis de anuncios. */
export const esReal = (i: InquilinoGrowth): boolean => !i.ficticio || !i.cliente.ficticio;

/** La salida cruda de un lote: el análisis que ya existe, con el alcance, las citas y el glosario de la entrega. */
export function salidaDelLote(l: LoteGuardado): Record<string, unknown> {
  const lec = l.lectura;
  const glosario = glosarioDeLaEntrega(l.tipo, lec.accion);
  if (l.datos.tipo === 'componentes' && lec.tipo === 'componentes') {
    return { tipo: l.tipo, ...analizaComponentes(l.datos.filas, { dimension: lec.dimension, accion: lec.accion, semilla: SEMILLA_ANUNCIOS }), glosario };
  }
  if (l.datos.tipo === 'prueba_ab' && lec.tipo === 'prueba_ab') {
    const a = analizaPruebaAB(l.datos.filas, { accion: lec.accion, semilla: SEMILLA_ANUNCIOS, control: lec.control, porcentajes: l.datos.porcentajes });
    return { tipo: l.tipo, ...a, citas: CITAS_PRUEBA_AB, glosario };
  }
  if (l.datos.tipo === 'conciliacion' && l.registro && l.margen != null) {
    return { tipo: l.tipo, ...concilia(l.datos.meta, l.registro, { margen: Number(l.margen), semilla: SEMILLA_ANUNCIOS }), citas: CITAS_CONCILIACION, glosario };
  }
  throw new Error('lote incompleto para su tipo');
}

/** Atiende las tres skills del análisis. Uno ajeno, borrado o de otro tipo responde igual que uno que no existe. */
export function manejadorAnuncios(lotes: LectorDeLotes, inquilinos: RegistroDeInquilinos): (p: PeticionA2A) => Promise<RespuestaA2A> {
  return async (p) => {
    const tipo = TIPO_DE_SKILL[p.skill];
    if (!tipo) return NO_EXISTE;
    const entrada = ENTRADA_ANUNCIOS.safeParse(p.datos);
    if (!entrada.success) return { estado: 'rechazada', motivo: 'entrada inválida: la skill recibe solo { lote }' };
    try {
      let inquilino: InquilinoGrowth;
      try { inquilino = inquilinos.de(p.inquilino); } catch { return NO_EXISTE; }
      const lote = await lotes.lee(ambitoDe(inquilino), entrada.data.lote);
      if (!lote || lote.tipo !== tipo) return NO_EXISTE;
      const v = SALIDAS[tipo].safeParse(salidaDelLote(lote));
      if (!v.success) return { estado: 'fallida', motivo: 'la salida no cumple el esquema de agregados' };
      return { estado: 'completada', artefactos: [{ nombre: 'analisis', datos: v.data as Record<string, unknown> }] };
    } catch {
      return { estado: 'fallida', motivo: 'el análisis falló; el detalle no sale por esta vía' };
    }
  };
}

/**
 * Suma el análisis de anuncios al manejador de Growth NOVA. Para un inquilino real, todo lo que no es el análisis
 * responde «no existe» aunque el token lo traiga: la AISIA con datos reales deja fuera la entrevista, los casos de uso,
 * la estrategia y la siguiente decisión.
 */
export function manejadorConAnuncios(base: ManejadorA2A, anuncios: (p: PeticionA2A) => Promise<RespuestaA2A>, inquilinos: RegistroDeInquilinos): ManejadorA2A {
  const real = (id: string): boolean => { try { return esReal(inquilinos.de(id)); } catch { return false; } };
  return {
    async atiende(p) {
      if ((SKILLS_ANUNCIOS as readonly string[]).includes(p.skill)) return anuncios(p);
      return real(p.inquilino) ? NO_EXISTE : base.atiende(p);
    },
    async vista(inquilino, taskId) {
      return real(inquilino) ? null : base.vista(inquilino, taskId);
    },
  };
}
