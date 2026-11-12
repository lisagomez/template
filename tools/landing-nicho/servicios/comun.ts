/** Lo que comparten los procesos del departamento: rutas y la llave. La llave nunca se imprime. */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const REPO = resolve(import.meta.dirname, '../../..');
export const REGLAS = resolve(import.meta.dirname, '../reglas');
export const DATOS = process.env.LANDING_DATOS ?? resolve(import.meta.dirname, '../.datos');

export const rutas = (datos = DATOS) => ({
  volumen: join(datos, 'volumen'), ejecutor: join(datos, 'ejecutor'), gasto: join(datos, 'ejecutor', 'gasto.jsonl'),
  pglite: join(datos, 'orquestador', 'pglite'), expediente: join(datos, 'orquestador', 'expediente'), salida: join(datos, 'salida'),
  landings: join(datos, 'landings'),
});

/**
 * Lee `OPENROUTER_API_KEY` del `.env.local` del árbol principal: un worktree no lo trae. Se devuelve
 * para pasarla por el entorno al Ejecutor y a nadie más.
 */
export function leeLlave(): string | null {
  if (process.env.OPENROUTER_API_KEY) return process.env.OPENROUTER_API_KEY;
  for (const ruta of [join(REPO, '.env.local'), join(REPO, '../../../.env.local')]) {
    if (!existsSync(ruta)) continue;
    const m = /^OPENROUTER_API_KEY=(.*)$/m.exec(readFileSync(ruta, 'utf8'));
    if (m) return m[1]!.trim().replace(/^"|"$/g, '');
  }
  return null;
}

/** El tope de la corrida 1, por la contabilidad del repo. El libro sobrevive entre arranques. */
export const TOPES_CORRIDA = { porTareaUsd: 0.25, porInquilinoUsd: 1.5, totalUsd: 3, ventana: { ms: 3_600_000, usd: 3 }, supuestoSinDatoUsd: 0.05 } as const;

/** Los topes de la corrida con el propio de cada negocio que lo declara en su corpus (`topeGastoUsd`, spec 016 RF-18). */
export const topesDe = (negocios: ReadonlyMap<string, { readonly topeGastoUsd?: number | undefined }>) => ({
  ...TOPES_CORRIDA,
  porInquilino: Object.fromEntries([...negocios].flatMap(([slug, i]) => (i.topeGastoUsd ? [[slug, i.topeGastoUsd] as const] : []))),
});

export const CLASE = 'redaccion-de-marketing' as const;
export const URL_MODELO = 'https://openrouter.ai/api/v1/chat/completions';
