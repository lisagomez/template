/**
 * Lo que una prueba generada no puede hacer, leído del texto. Es un filtro, no un sandbox: el encierro
 * del corredor cierra disco y procesos; esto cierra lo que el modelo de permisos de Node 22 no cierra
 * (la red) y lo que vacía una prueba sin romperla (skip, todo, aserciones triviales).
 */
export interface Trampa { readonly patron: RegExp; readonly motivo: string }

export const TRAMPAS: readonly Trampa[] = [
  { patron: /\.(skip|todo|only)\s*\(/, motivo: 'salta o aísla pruebas (.skip/.todo/.only)' },
  { patron: /\{\s*(skip|todo|only)\s*:/, motivo: 'salta o aísla pruebas (opción skip/todo/only)' },
  { patron: /\b(?:t|ctx|contexto)\.(skip|todo)\s*\(/, motivo: 'se salta desde dentro (t.skip/t.todo)' },
  { patron: /['"]node:(?:child_process|cluster|dgram|dns|http|http2|https|net|tls|worker_threads|vm|inspector)['"]/, motivo: 'importa un módulo de red, procesos o ejecución' },
  { patron: /['"]node:fs(?:\/promises)?['"]/, motivo: 'importa el disco (node:fs)' },
  { patron: /\b(?:fetch|WebSocket|XMLHttpRequest)\s*\(/, motivo: 'sale a la red' },
  { patron: /\bprocess\.(?:exit|env|kill|chdir|binding)\b/, motivo: 'toca el proceso (exit, env, kill, chdir)' },
  { patron: /\beval\s*\(|\bnew\s+Function\s*\(/, motivo: 'ejecuta código armado en caliente' },
  { patron: /\bimport\s*\(/, motivo: 'importa en caliente: lo importado no se puede revisar' },
  { patron: /\bassert(?:\.ok)?\s*\(\s*(?:true|1|!0)\s*[,)]/, motivo: 'aserción trivial (assert.ok(true))' },
  { patron: /\bassert\.(?:equal|strictEqual|deepEqual|deepStrictEqual)\s*\(\s*([\w.]+)\s*,\s*\1\s*[,)]/, motivo: 'compara algo consigo mismo' },
];

const RE_PRUEBA = /\b(?:test|it)\s*\(\s*['"`]/g;
const RE_ASERCION = /\bassert(?:\.\w+)?\s*\(/g;
const RE_IMPORT = /^\s*import\s+(?:type\s+)?(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]/gm;

export interface Revision { readonly motivos: readonly string[]; readonly pruebas: number; readonly aserciones: number }

/** Revisa el texto de la prueba. `importa` es el único specifier propio que se acepta. */
export function revisaPrueba(texto: string, importa: string): Revision {
  const motivos = TRAMPAS.filter((t) => t.patron.test(texto)).map((t) => t.motivo);
  const ajenos = [...texto.matchAll(RE_IMPORT)].map((m) => m[1] ?? '').filter((s) => !['node:test', 'node:assert', 'node:assert/strict', importa].includes(s));
  if (ajenos.length) motivos.push(`importa algo fuera de lo permitido: ${[...new Set(ajenos)].slice(0, 3).join(', ')}`);
  if (!texto.includes(`'${importa}'`) && !texto.includes(`"${importa}"`)) motivos.push(`no importa el módulo bajo prueba como '${importa}'`);
  const pruebas = texto.match(RE_PRUEBA)?.length ?? 0;
  const aserciones = texto.match(RE_ASERCION)?.length ?? 0;
  if (pruebas === 0) motivos.push('no declara ninguna prueba');
  else if (aserciones < pruebas) motivos.push(`${pruebas} pruebas y solo ${aserciones} aserciones: alguna no afirma nada`);
  return { motivos, pruebas, aserciones };
}
