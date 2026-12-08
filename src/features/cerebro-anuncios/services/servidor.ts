/**
 * El mundo de la vista del laboratorio del cerebro (PRP-025, fase 7), uno por proceso del servidor: un almacén PGlite EN
 * MEMORIA con solo clínicas sintéticas. Nunca abre la base del CLI (`GROWTH_NOVA_HOME`): PGlite admite un proceso por
 * carpeta, y aquí no hay nada de un cliente. Se pierde al reiniciar el servidor, y está bien.
 *
 * PGlite va en `serverExternalPackages` (next.config.ts): empaquetado por Turbopack, no encuentra su WASM.
 */
import { abreBaseEnMemoria } from '../../../../tools/growth-nova/dist/pglite/index.js';
import { VistaDelCerebro } from '../../../../tools/growth-nova/dist/laboratorio/vista-cerebro.js';

const global = globalThis as unknown as { __vistaDelCerebro?: Promise<VistaDelCerebro> };

export function mundo(): Promise<VistaDelCerebro> {
  global.__vistaDelCerebro ??= abreBaseEnMemoria().then((b) => new VistaDelCerebro(b.almacen));
  return global.__vistaDelCerebro;
}
