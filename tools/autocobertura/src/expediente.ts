/**
 * Lo que el departamento (lado del Orquestador) deja escrito y el Supervisor lee por su lado: qué
 * módulo, con qué bytes y con qué umbral. El Ejecutor no lo toca, así que no puede bajar el umbral ni
 * cambiar la fuente que se juzga.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';

export const esquemaUmbral = z.strictObject({
  lineas: z.number().min(0).max(100),
  funciones: z.number().min(0).max(100),
});
export type Umbral = z.output<typeof esquemaUmbral>;

export const UMBRAL_DEFAULT: Umbral = { lineas: 90, funciones: 100 };

export const esquemaEncargo = z.strictObject({
  ruta: z.string().min(1),
  prueba: z.string().min(1),
  importa: z.string().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  umbral: esquemaUmbral,
});
export type Encargo = z.output<typeof esquemaEncargo>;

const RE_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/i;

export class Expediente {
  private readonly raiz: string;
  constructor(raiz: string) { this.raiz = raiz; }
  private ruta(inquilino: string, taskId: string): string {
    if (!RE_ID.test(inquilino) || !RE_ID.test(taskId)) throw new Error(`id inválido: ${inquilino}/${taskId}`);
    return join(this.raiz, 'encargos', inquilino, `${taskId}.json`);
  }
  guarda(inquilino: string, taskId: string, e: Encargo): void {
    const r = this.ruta(inquilino, taskId);
    mkdirSync(dirname(r), { recursive: true });
    writeFileSync(r, JSON.stringify(esquemaEncargo.parse(e)));
  }
  lee(inquilino: string, taskId: string): Encargo | null {
    const r = this.ruta(inquilino, taskId);
    return existsSync(r) ? esquemaEncargo.parse(JSON.parse(readFileSync(r, 'utf8'))) : null;
  }
}
