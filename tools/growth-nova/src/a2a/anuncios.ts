/**
 * Las tres skills del análisis de anuncios (PRP-024, fase 2), de solo lectura y sin modelo. El workspace sale del token
 * (el inquilino) y su agencia, del registro: nunca de la petición. La entrada es solo la referencia al lote; el margen,
 * la semilla y la lectura quedaron fijos al cargarlo. La salida pasa por su esquema estricto antes de responder, y cada
 * respuesta queda anotada en el registro de entregas (fase 3) antes de salir: sin anotación no hay entrega.
 *
 * Un error se responde con un motivo genérico y se atrapa aquí: el servicio del trío escribe en el log el mensaje de lo
 * que se le escapa, y el mensaje de un lector puede traer fechas o nombres del cliente.
 */
import type { ManejadorA2A, PeticionA2A, RespuestaA2A } from '../../../trio/dist/a2a/index.js';
import { ENTRADA_ANUNCIOS, SKILLS_ANUNCIOS } from '../contrato.js';
import { ambitoDe, type InquilinoGrowth, type RegistroDeInquilinos } from '../marca/inquilinos.js';
import type { LectorDeLotes } from '../anuncios/lotes.js';
import { anotacion, salidaValidada, TIPO_DE_SKILL, type RegistroDeEntregas } from '../anuncios/entrega.js';

export { salidaDelLote, SEMILLA_ANUNCIOS } from '../anuncios/entrega.js';

const NO_EXISTE: RespuestaA2A = { estado: 'rechazada', motivo: 'no existe para este inquilino' };

/** Un inquilino real (D-6): el workspace o su cliente no son ficticios. Abre solo el análisis de anuncios. */
export const esReal = (i: InquilinoGrowth): boolean => !i.ficticio || !i.cliente.ficticio;

/** Atiende las tres skills del análisis. Uno ajeno, borrado o de otro tipo responde igual que uno que no existe. */
export function manejadorAnuncios(lotes: LectorDeLotes & RegistroDeEntregas, inquilinos: RegistroDeInquilinos): (p: PeticionA2A) => Promise<RespuestaA2A> {
  return async (p) => {
    const tipo = TIPO_DE_SKILL[p.skill];
    if (!tipo) return NO_EXISTE;
    const entrada = ENTRADA_ANUNCIOS.safeParse(p.datos);
    if (!entrada.success) return { estado: 'rechazada', motivo: 'entrada inválida: la skill recibe solo { lote }' };
    try {
      let inquilino: InquilinoGrowth;
      try { inquilino = inquilinos.de(p.inquilino); } catch { return NO_EXISTE; }
      const ambito = ambitoDe(inquilino);
      const lote = await lotes.lee(ambito, entrada.data.lote);
      if (!lote || lote.tipo !== tipo) return NO_EXISTE;
      const salida = salidaValidada(lote);
      if (!salida) return { estado: 'fallida', motivo: 'la salida no cumple el esquema de agregados' };
      const e = anotacion(p.skill, lote, salida);
      await lotes.anota(ambito, e); // sin anotar no hay entrega: si el registro falla, la respuesta es fallida
      return { estado: 'completada', artefactos: [{ nombre: 'analisis', datos: salida }, { nombre: 'entrega', datos: { entrega: e.entrega, huellaResultado: e.huellaResultado } }] };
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
