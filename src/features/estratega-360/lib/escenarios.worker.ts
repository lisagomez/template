/**
 * La estrategia en todos los escenarios se calcula en el navegador, en un worker: con Ceiba son ~30 s de CPU, y en el
 * servidor sería una ruta pública que cualquiera puede poner a calcular (o un minuto más de build). El núcleo es
 * puro (solo zod) y el caso ya está en el cliente; nada sale de la página.
 */
import { estrategiaEnEscenarios, type Preferencias } from '../../../../tools/estratega-360/dist/estrategia/index.js';
import type { Caso, CatalogoRangos } from '../../../../tools/estratega-360/dist/index.js';

export interface PedidoEscenarios { caso: Caso; rangos: CatalogoRangos; preferencias: Preferencias }

const ctx = self as unknown as { onmessage: ((ev: MessageEvent<PedidoEscenarios>) => void) | null; postMessage: (m: unknown) => void };

ctx.onmessage = (ev) => {
  try {
    ctx.postMessage({ r: estrategiaEnEscenarios(ev.data.caso, ev.data.rangos, ev.data.preferencias) });
  } catch (e) {
    ctx.postMessage({ error: e instanceof Error ? e.message : String(e) });
  }
};
