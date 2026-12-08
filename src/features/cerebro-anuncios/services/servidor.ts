/**
 * El mundo de la vista del laboratorio del cerebro (PRP-025, fase 7), uno por proceso del servidor: un almacén PGlite EN
 * MEMORIA con solo clínicas sintéticas. Nunca abre la base del CLI (`GROWTH_NOVA_HOME`): PGlite admite un proceso por
 * carpeta, y aquí no hay nada de un cliente. Se pierde al reiniciar el servidor, y está bien.
 *
 * Vive en `globalThis` para sobrevivir a la recarga en caliente; si el código de la herramienta cambia (otra clase), se
 * rehace y la base vieja se cierra: una instancia vieja respondería con el código de antes.
 *
 * PGlite va en `serverExternalPackages` (next.config.ts): empaquetado por Turbopack, no encuentra su WASM.
 */
import { abreBaseEnMemoria } from '../../../../tools/growth-nova/dist/pglite/index.js';
import { VistaDelCerebro } from '../../../../tools/growth-nova/dist/laboratorio/vista-cerebro.js';

interface Mundo { readonly clase: typeof VistaDelCerebro; readonly vista: Promise<VistaDelCerebro>; readonly cierra: () => Promise<void> }
const global = globalThis as unknown as { __mundoDelCerebro?: Mundo };

export function mundo(): Promise<VistaDelCerebro> {
  const actual = global.__mundoDelCerebro;
  if (actual?.clase === VistaDelCerebro) return actual.vista;
  if (typeof actual?.cierra === 'function') void actual.cierra().catch(() => undefined);
  const base = abreBaseEnMemoria();
  global.__mundoDelCerebro = { clase: VistaDelCerebro, vista: base.then((b) => new VistaDelCerebro(b.almacen)), cierra: () => base.then((b) => b.cierra()) };
  return global.__mundoDelCerebro.vista;
}
