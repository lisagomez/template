/**
 * Los comandos del cerebro de propuestas en el CLI del laboratorio (PRP-025, fase 5). Los despacha `anuncios-cli.ts`.
 *
 *   anuncios-propuestas --inquilino <ws>
 *   anuncios-decide     --inquilino <ws> --propuesta <huella> --decision aprueba|rechaza|anula --escrito <archivo>
 *                       --persona <id> [--motivo <código>] [--aplicar --confirmada-por <id>]
 *
 * Los dos parten de la última entrega de propuestas del workspace, re-derivada: las propuestas no se guardan, y una
 * entrega que no se reproduce no se lista ni se decide. Decidir va en seco salvo `--aplicar --confirmada-por`, una
 * propuesta por vez y con el escrito del cliente; al aprobar, la orden en modo manual se escribe en la carpeta del
 * workspace con permisos solo para el dueño. En pantalla, ids, huellas, códigos y estados: ninguna cifra ni nombre.
 *
 * Solo un workspace ficticio, como la skill: una clínica real espera la revisión de la AISIA para el vertical dental.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { aplicadaDe, DECISIONES, lineasDePropuestas, planDeDecision, secoDe, type AccionDeDecision, type UltimaEntrega } from '../anuncios/decisiones.js';
import type { Orden } from '../cerebro/orden.js';
import type { Ambito } from '../marca/inquilinos.js';
import type { BaseAbierta } from '../pglite/index.js';

interface Resultado { readonly codigo: number; readonly salida: string }

export const SOLO_FICTICIOS = 'las propuestas son solo para un workspace ficticio: una clínica real espera la revisión de la AISIA para el vertical dental';
const HUELLA = /^sha256:[0-9a-f]{64}$/;
/** Un id de persona (letras, números, punto o guion), no un nombre: lo exigen el CLI y la vista del laboratorio. */
export const ID_DE_PERSONA = /^[a-z0-9][a-z0-9._-]{0,63}$/i;
const ORDEN = /^O-[0-9a-f]{12}$/;

/** Todos los valores de una opción repetida, en orden. */
export const todas = (args: readonly string[], nombre: string): string[] => args.flatMap((x, i) => (x === `--${nombre}` && args[i + 1] != null ? [args[i + 1]!] : []));
const opcion = (args: readonly string[], nombre: string): string | null => todas(args, nombre)[0] ?? null;
const esDecision = (x: string | null): x is AccionDeDecision => (DECISIONES as readonly (string | null)[]).includes(x);

/** La última entrega re-derivada, o por qué no hay nada que listar ni decidir. */
async function ultima(a: Ambito, base: BaseAbierta): Promise<UltimaEntrega | Resultado> {
  const u = await base.almacen.ultimaDePropuestas(a);
  if (!u) return { codigo: 1, salida: `${a.espacio}: no hay una entrega de propuestas con su lote vivo. Se piden con anuncios-pide --skill propuestas --lotes <id,id,…>.` };
  if (!u.reproduccion.propuestas) {
    return { codigo: 1, salida: `${u.entrega.entrega}: la última entrega de propuestas no se reproduce (${u.reproduccion.verificacion.diferencias.join(', ')}). Lo que no se reproduce no se decide: se piden las propuestas otra vez.` };
  }
  return { entrega: u.entrega.entrega, lote: u.entrega.lote, venceEn: u.venceEn, propuestas: u.reproduccion.propuestas };
}

/** `anuncios-propuestas`: la última entrega, una línea por propuesta, y las órdenes del workspace. */
export async function listaPropuestas(a: Ambito, real: boolean, base: BaseAbierta, ahora: Date): Promise<Resultado> {
  if (real) return { codigo: 1, salida: SOLO_FICTICIOS };
  const u = await ultima(a, base);
  if ('codigo' in u) return u;
  return { codigo: 0, salida: lineasDePropuestas(a.espacio, u, await base.almacen.decisiones(a), await base.almacen.ordenes(a), ahora).join('\n') };
}

/** La orden aprobada, en la carpeta del workspace, solo para el dueño. Devuelve su ruta. */
function escribeOrden(carpeta: string, o: Orden): string {
  const dir = join(carpeta, 'ordenes');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const ruta = join(dir, `${o.orden}.json`);
  writeFileSync(ruta, JSON.stringify(o, null, 2), { mode: 0o600 });
  return ruta;
}

/** Quita de la carpeta del workspace las órdenes que ya no están abiertas: anuladas, o vaciadas con su lote. Cuántas. */
export function quitaOrdenes(carpeta: string, ordenes: readonly string[]): number {
  let n = 0;
  for (const o of ordenes.filter((x) => ORDEN.test(x))) {
    const f = join(carpeta, 'ordenes', `${o}.json`);
    if (existsSync(f)) { rmSync(f); n++; }
  }
  return n;
}

interface PedidoLeido { readonly propuesta: string; readonly decision: AccionDeDecision; readonly escrito: Uint8Array; readonly persona: string; readonly motivo: string | null }

/** Las opciones de `anuncios-decide`, o por qué no: una sola propuesta por su huella exacta, y el escrito que se lee. */
function leePedido(args: readonly string[]): PedidoLeido | Resultado {
  const propuestas = todas(args, 'propuesta');
  if (propuestas.length > 1) return { codigo: 2, salida: 'una propuesta por vez: no hay un comando que decida varias' };
  const [propuesta] = propuestas;
  const decision = opcion(args, 'decision');
  const escrito = opcion(args, 'escrito');
  const persona = opcion(args, 'persona');
  if (!propuesta || !HUELLA.test(propuesta)) return { codigo: 2, salida: '--propuesta va con la huella exacta de una propuesta (sha256:…)' };
  if (!esDecision(decision) || !escrito || !persona) return { codigo: 2, salida: 'faltan --decision aprueba|rechaza|anula, --escrito <archivo> o --persona <id>' };
  if (!ID_DE_PERSONA.test(persona)) return { codigo: 2, salida: '--persona es un id (letras, números, punto o guion), no un nombre' };
  try {
    return { propuesta, decision, persona, motivo: opcion(args, 'motivo'), escrito: readFileSync(escrito) };
  } catch {
    return { codigo: 2, salida: 'no se pudo leer el archivo de --escrito: la decisión va con el escrito del cliente' };
  }
}

/**
 * `anuncios-decide`: aprueba, rechaza o anula una propuesta. En seco dice qué se registraría; con `--aplicar
 * --confirmada-por` lo anota y, si aprueba, escribe la orden. La base es la última palabra: decidir dos veces, anular sin
 * orden vigente o una orden sin aprobación los rechaza ella también.
 */
export async function decide(carpeta: string, a: Ambito, real: boolean, args: readonly string[], ahora: Date, base: BaseAbierta): Promise<Resultado> {
  if (real) return { codigo: 1, salida: SOLO_FICTICIOS };
  const p = leePedido(args);
  if ('codigo' in p) return p;
  // Anular no exige la última entrega, pero la lee si se reproduce: con ella se ve si el export ya muestra aplicada la
  // orden, y entonces no se anula (hallazgo H4 del revisor de la fase 8).
  const x = await ultima(a, base);
  if ('codigo' in x && p.decision !== 'anula') return x;
  const u: UltimaEntrega | null = 'codigo' in x ? null : x;
  const plan = planDeDecision({ propuesta: p.propuesta, accion: p.decision, motivo: p.motivo, escrito: p.escrito, persona: p.persona },
    { ultima: u, decisiones: await base.almacen.decisiones(a), ordenes: await base.almacen.ordenes(a), ahora });
  if (!plan.ok) return { codigo: 1, salida: `no se registra (${plan.codigo}): ${plan.texto}` };
  const confirma = opcion(args, 'confirmada-por');
  if (!args.includes('--aplicar') || !confirma) return { codigo: 0, salida: secoDe(plan, a.espacio) };
  if (!ID_DE_PERSONA.test(confirma)) return { codigo: 2, salida: '--confirmada-por es un id (letras, números, punto o guion), no un nombre' };
  const orden = plan.orden && u ? { orden: plan.orden.orden, contenido: JSON.stringify(plan.orden), lote: u.lote, venceEn: u.venceEn } : null;
  await base.almacen.decide(a, { ...plan.decision, confirmadaPor: confirma, cuando: ahora.toISOString() }, orden);
  if (plan.anula) quitaOrdenes(carpeta, [plan.anula]);
  return { codigo: 0, salida: aplicadaDe(plan, confirma, plan.orden ? escribeOrden(carpeta, plan.orden) : null) };
}
