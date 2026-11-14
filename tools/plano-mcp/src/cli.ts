#!/usr/bin/env node
/**
 * `plano`: lo mismo que el servidor MCP, por línea de comandos (spec 016, fase 8, RF-58). Cada comando es una de las
 * herramientas de `herramientas.ts`, con su misma validación, y contesta en JSON por la salida estándar. `plano mcp`
 * levanta el servidor MCP por stdio.
 *
 *   plano paginas
 *   plano genera --nichos comedores-de-oficina --etapas descubre
 *   plano pagina <página>
 *   plano ajusta <página> --base 1 --ruta bloques.0.titular --texto "…"
 *   plano comenta <página> "…" [--bloque 0]
 *   plano revisa <página>
 *   plano video <página> [--otra-idea]
 *
 * Salida: 0 hecho · 1 Plano dijo que no (el motivo va a la salida de errores) · 2 el comando o su entrada no sirven.
 * La credencial viene de PLANO_CREDENCIAL y nunca se imprime.
 */
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ErrorPlano, VARIABLE_CREDENCIAL, VARIABLE_URL, configuracionDe, creaCliente } from './cliente.ts';
import { HERRAMIENTAS, porComando, validaEntrada, type Herramienta } from './herramientas.ts';
import { sirve } from './mcp.ts';

interface Salidas { readonly salida: NodeJS.WritableStream; readonly errores: NodeJS.WritableStream }

const camel = (s: string) => s.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

/** El tipo de un campo del esquema, sin `optional` ni `default` alrededor. */
function tipoDe(h: Herramienta, campo: string): string | null {
  let s = (h.entrada.shape as Record<string, { _zod: { def: { type: string; innerType?: unknown } } }>)[campo];
  while (s && (s._zod.def.type === 'optional' || s._zod.def.type === 'default')) s = s._zod.def.innerType as typeof s;
  return s ? s._zod.def.type : null;
}

/** Los argumentos del comando como la entrada de su herramienta: posicionales en orden y `--campo valor`. */
export function entradaDe(h: Herramienta, args: readonly string[]): Record<string, unknown> {
  const crudo: Record<string, unknown> = {};
  const pon = (k: string, v: unknown) => {
    const tipo = tipoDe(h, k);
    if (tipo === 'array') crudo[k] = [...((crudo[k] as unknown[] | undefined) ?? []), v];
    else if (tipo === 'boolean') crudo[k] = v === true || v === 'true' || v === 'si' || v === 'sí';
    else crudo[k] = v;
  };
  const sueltos: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (!a.startsWith('--')) { sueltos.push(a); continue; }
    const cuerpo = a.slice(2);
    const corte = cuerpo.indexOf('=');
    const nombre = corte < 0 ? cuerpo : cuerpo.slice(0, corte);
    const igual = corte < 0 ? undefined : cuerpo.slice(corte + 1);
    const k = camel(nombre);
    if (igual !== undefined) pon(k, igual);
    else if (tipoDe(h, k) === 'boolean' || i + 1 >= args.length || args[i + 1]!.startsWith('--')) pon(k, true);
    else pon(k, args[++i]);
  }
  sueltos.forEach((v, i) => { const k = h.posicionales[i]; if (k) pon(k, v); else crudo[`_${i}`] = v; });
  return crudo;
}

const AYUDA = `plano: landings y videos de Plano para un agente, con la credencial de un negocio.

Uso: plano <comando> [argumentos] [--campo valor]
     plano mcp            el servidor MCP por stdio

Comandos:
${HERRAMIENTAS.map((h) => `  ${[h.comando, ...h.posicionales.map((p) => `<${p}>`)].join(' ').padEnd(30)} ${h.descripcion.split('. ')[0]!.replace(/\.$/, '')}.`).join('\n')}

Entorno: ${VARIABLE_CREDENCIAL} (la credencial que da el laboratorio) y ${VARIABLE_URL} (por omisión, http://localhost:3000).
Un agente no aprueba, no publica ni descarga videos: eso lo hace una persona con el permiso.
`;

export async function principal(argv: readonly string[], env: Readonly<Record<string, string | undefined>>, s: Salidas): Promise<number> {
  const [comando, ...resto] = argv;
  if (!comando || comando === 'ayuda' || comando === '--help' || comando === '-h') { s.salida.write(AYUDA); return 0; }
  let config;
  if (comando !== 'mcp' && !porComando.has(comando)) { s.errores.write(`No existe el comando «${comando}». ${AYUDA}`); return 2; }
  try { config = configuracionDe(env); } catch (e) { s.errores.write(`${e instanceof Error ? e.message : String(e)}\n`); return 2; }
  const cliente = creaCliente(config);
  if (comando === 'mcp') { await sirve(cliente); return 0; }
  const h = porComando.get(comando)!;
  const crudo = entradaDe(h, resto);
  const sobran = Object.keys(crudo).filter((k) => k.startsWith('_'));
  if (sobran.length) { s.errores.write(`${comando} no lleva tantos argumentos sueltos: ${h.posicionales.map((p) => `<${p}>`).join(' ') || 'ninguno'}.\n`); return 2; }
  const e = validaEntrada(h, crudo);
  if (!e.ok) { s.errores.write(`${comando}: ${e.motivo}\n`); return 2; }
  try {
    s.salida.write(`${JSON.stringify(await h.ejecuta(cliente, e.datos), null, 2)}\n`);
    return 0;
  } catch (x) {
    if (x instanceof ErrorPlano) { s.errores.write(`Plano dijo que no (${x.estado || 'sin conexión'}): ${x.message}\n`); return 1; }
    throw x;
  }
}

const esteArchivo = fileURLToPath(import.meta.url);
const invocado = (() => { try { return process.argv[1] ? realpathSync(process.argv[1]) : ''; } catch { return ''; } })();
if (invocado === esteArchivo) {
  process.exitCode = await principal(process.argv.slice(2), process.env, { salida: process.stdout, errores: process.stderr });
}
