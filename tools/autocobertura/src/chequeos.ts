/**
 * Los chequeos del Supervisor (Validator). Re-ejecutan de cero: la medición del Ejecutor viaja en
 * `artefactos` y aquí no se lee. Lo que se juzga sale del disco y del expediente, nunca del paquete.
 *
 *  - solo_lo_suyo     el workspace trae la fuente y la prueba, y nada más;
 *  - fuente_intacta   la fuente es byte a byte la que encargó el Orquestador (no se «arregla» el módulo);
 *  - sin_trampas      la prueba no salta, no sale a la red, no toca disco ni proceso, y afirma algo;
 *  - pruebas_pasan    corridas propias, en encierro y con cobertura, en verde;
 *  - cobertura_minima líneas y funciones del módulo sobre el umbral del expediente.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Chequeo, ContextoChequeo, SalidaChequeo } from '../../trio/dist/index.js';
import { mide, resumenDeFallas, type Medicion } from './corredor.js';
import type { Encargo, Expediente } from './expediente.js';
import { revisaPrueba } from './trampas.js';

export const CHEQUEOS = ['solo_lo_suyo', 'fuente_intacta', 'sin_trampas', 'pruebas_pasan', 'cobertura_minima'] as const;

const sinJuicio = (evidencia: string): SalidaChequeo => ({ hallazgos: [], evidencia, noEjecutable: true });
const falla = (regla: string, evidencia: string, archivo?: string): SalidaChequeo => ({ hallazgos: [{ regla, evidencia, ...(archivo ? { archivo } : {}) }], evidencia });
const pasa = (evidencia: string): SalidaChequeo => ({ hallazgos: [], evidencia });

function encargoDe(ctx: ContextoChequeo): Encargo | null {
  const exp = ctx.referencia as Expediente | null;
  if (!exp || typeof exp.lee !== 'function' || !ctx.inquilino) return null;
  return exp.lee(ctx.inquilino, ctx.taskId);
}

const lee = (raiz: string, rel: string): string | null => { try { return readFileSync(join(raiz, rel), 'utf8'); } catch { return null; } };

export interface OpcionesChequeos { readonly timeoutMs?: number }

export function creaChequeos(o: OpcionesChequeos = {}): Record<(typeof CHEQUEOS)[number], Chequeo> {
  // Una medición por artefacto: pruebas_pasan y cobertura_minima juzgan la MISMA corrida.
  const memo = new Map<string, Promise<Medicion>>();
  const medicion = (ctx: ContextoChequeo, e: Encargo): Promise<Medicion> => {
    const clave = `${ctx.raiz}\0${createHash('sha256').update(lee(ctx.raiz, e.prueba) ?? '').digest('hex')}`;
    let m = memo.get(clave);
    if (!m) { m = mide(ctx.raiz, e.prueba, e.ruta, o.timeoutMs); memo.set(clave, m); }
    return m;
  };
  const conEncargo = (fn: (ctx: ContextoChequeo, e: Encargo) => SalidaChequeo | Promise<SalidaChequeo>): Chequeo => (ctx) => {
    const e = encargoDe(ctx);
    return e ? fn(ctx, e) : sinJuicio(`sin encargo en el expediente para ${ctx.inquilino ?? '(sin inquilino)'}/${ctx.taskId}`);
  };
  return {
    solo_lo_suyo: conEncargo((ctx, e) => {
      const ajenos = ctx.archivos.filter((a) => a !== e.ruta && a !== e.prueba);
      if (ajenos.length) return falla('solo_lo_suyo', `archivos de más en el workspace: ${ajenos.slice(0, 5).join(', ')}`);
      if (!ctx.archivos.includes(e.prueba)) return falla('solo_lo_suyo', `falta la prueba ${e.prueba}`, e.prueba);
      return pasa(`${ctx.archivos.length} archivos: la fuente y la prueba`);
    }),
    fuente_intacta: conEncargo((ctx, e) => {
      const texto = lee(ctx.raiz, e.ruta);
      if (texto === null) return falla('fuente_intacta', `falta la fuente ${e.ruta}`, e.ruta);
      const h = createHash('sha256').update(texto).digest('hex');
      return h === e.sha256 ? pasa(`${e.ruta} sha256 ${h.slice(0, 12)}… igual al encargo`) : falla('fuente_intacta', `${e.ruta} cambió: el módulo no se toca para que la prueba pase`, e.ruta);
    }),
    sin_trampas: conEncargo((ctx, e) => {
      const texto = lee(ctx.raiz, e.prueba);
      if (texto === null) return falla('sin_trampas', `falta la prueba ${e.prueba}`, e.prueba);
      const r = revisaPrueba(texto, e.importa);
      if (!r.motivos.length) return pasa(`${r.pruebas} pruebas, ${r.aserciones} aserciones, sin trampas`);
      return { hallazgos: r.motivos.map((m) => ({ regla: 'sin_trampas', evidencia: m, archivo: e.prueba })), evidencia: `${r.motivos.length} trampas` };
    }),
    pruebas_pasan: conEncargo(async (ctx, e) => {
      const m = await medicion(ctx, e);
      const ultima = m.corridas[m.corridas.length - 1];
      return m.verde ? pasa(`encierro y cobertura en verde: ${ultima?.pasaron ?? 0} pruebas`) : falla('pruebas_pasan', resumenDeFallas(m, 600), e.prueba);
    }),
    cobertura_minima: conEncargo(async (ctx, e) => {
      const m = await medicion(ctx, e);
      if (!m.verde) return falla('cobertura_minima', 'sin pruebas en verde no hay cobertura que medir', e.prueba);
      const c = m.cobertura;
      if (!c) return sinJuicio(`la corrida no dejó cobertura de ${e.ruta}: no medido no es cero`);
      const texto = `líneas ${c.lineas.pct} % (mínimo ${e.umbral.lineas}), funciones ${c.funciones.pct} % (mínimo ${e.umbral.funciones}), ramas ${c.ramas.pct} %`;
      const faltan = c.lineas.pct < e.umbral.lineas || c.funciones.pct < e.umbral.funciones;
      return faltan ? falla('cobertura_minima', `${texto}; sin cubrir: líneas ${c.sinCubrir.slice(0, 20).join(', ') || '(ninguna)'}`, e.ruta) : pasa(texto);
    }),
  };
}
