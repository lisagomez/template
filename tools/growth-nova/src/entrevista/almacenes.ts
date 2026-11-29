/**
 * Dónde viven el expediente y las decisiones de cada inquilino. Siempre por el id del inquilino que viene del token:
 * no hay forma de leer el de otro (lazo L14). En memoria para el laboratorio; un almacén durable implementa lo mismo.
 */
import type { Expediente } from '../expediente/expediente.js';

export interface AlmacenDeExpedientes {
  lee(inquilino: string): Promise<Expediente | null>;
  guarda(e: Expediente): Promise<void>;
}

export interface DecisionRegistrada { readonly taskId: string; readonly registro: unknown; readonly presentacion: unknown }

export interface AlmacenDeDecisiones {
  guarda(inquilino: string, d: DecisionRegistrada): Promise<void>;
  lista(inquilino: string): Promise<readonly DecisionRegistrada[]>;
}

export class ExpedientesEnMemoria implements AlmacenDeExpedientes {
  private readonly porInquilino = new Map<string, Expediente>();
  async lee(inquilino: string): Promise<Expediente | null> { return this.porInquilino.get(inquilino) ?? null; }
  async guarda(e: Expediente): Promise<void> { this.porInquilino.set(e.inquilino, e); }
}

export class DecisionesEnMemoria implements AlmacenDeDecisiones {
  private readonly porInquilino = new Map<string, DecisionRegistrada[]>();
  async guarda(inquilino: string, d: DecisionRegistrada): Promise<void> { this.porInquilino.set(inquilino, [...(this.porInquilino.get(inquilino) ?? []), d]); }
  async lista(inquilino: string): Promise<readonly DecisionRegistrada[]> { return this.porInquilino.get(inquilino) ?? []; }
}
