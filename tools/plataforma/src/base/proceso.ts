/**
 * El fallo de un proceso hijo, en una frase que dice la causa.
 *
 * Por qué existe: cuando el binario NO existe, `spawnSync` no deja ni `status` ni `stderr` (vuelve con `status: null`,
 * `stderr: undefined` y el ENOENT en `r.error`). Leer `r.stderr` a secas en esa rama revienta con un `TypeError` y se
 * lleva por delante justo el mensaje que explicaba el fallo. Pasó el 2026-12-13 levantando el laboratorio de cero:
 * `cli-sync alta` murió con «Cannot read properties of undefined (reading 'slice')» en vez de decir que faltaba el
 * Python del lock. `src/semantica/capa.ts` ya distinguía «no arrancó» del resto; esto lo deja en UN sitio para que la
 * siguiente copia no vuelva a traer el punto ciego.
 */
import type { SpawnSyncReturns } from 'node:child_process'

export function falloProceso(r: SpawnSyncReturns<string>, binario: string, cola = 500): string {
  if (r.error) return `no arrancó ${binario}: ${r.error.message}`
  if (r.signal) return `${binario} terminado por ${r.signal}`
  const err = (r.stderr ?? '').trimEnd()
  return `${binario} salió ${r.status}: ${err ? err.slice(-cola) : '(sin stderr)'}`
}
