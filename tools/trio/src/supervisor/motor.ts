/**
 * El motor del Supervisor: sin modelo, re-ejecuta sobre el artefacto y no le cree a nadie.
 *
 *  1. Lo que afirma el Ejecutor viaja y no cuenta: `artefactos` y `notas` no llegan a ningún gate,
 *     y el tipo `ContextoChequeo` no tiene dónde ponerlos. Los archivos se listan del disco.
 *  2. Gate que no puede correr no pasa: `no_ejecutable` es rechazo con hallazgo.
 *  3. Aprobado solo si todos los gates activos pasaron. El veredicto se valida antes de emitirse.
 *
 * El veredicto lleva la huella del paquete que se juzgó, calculada aquí: lo aprobado es esos bytes.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { promisify } from 'node:util';
import { ContratoInvalido, validarResultado, validarVeredicto, type GateEstado, type Hallazgo, type Resultado, type Veredicto } from '../contrato.js';
import type { Gate, ReglasDepartamento } from './reglas.js';

const EVIDENCIA_MAX = 400;
const ejecuta = promisify(execFile);

export interface ContextoChequeo {
  /** Directorio del artefacto, en el volumen. */
  readonly raiz: string;
  readonly inquilino: string | null;
  readonly taskId: string;
  readonly departamento: string;
  /** Lo que hay en disco, listado por el Supervisor. */
  readonly archivos: readonly string[];
  /** La referencia de verdad del departamento: la lee el Supervisor de su lado, nunca del paquete. */
  readonly referencia: unknown;
}

export interface SalidaChequeo {
  readonly hallazgos: readonly Hallazgo[];
  readonly evidencia: string;
  /** El chequeo no tuvo con qué juzgar: nunca se lee como pasado. */
  readonly noEjecutable?: boolean;
}

export type Chequeo = (ctx: ContextoChequeo) => SalidaChequeo | Promise<SalidaChequeo>;

export interface ResultadoGate {
  readonly regla: string;
  readonly estado: GateEstado;
  readonly evidencia: string;
  readonly hallazgos: readonly Hallazgo[];
}

/** Lista recursiva y ordenada, en rutas con `/`. Un enlace simbólico no se sigue: se reporta como archivo. */
export function listaArchivos(raiz: string): string[] {
  const salida: string[] = [];
  const baja = (dir: string): void => {
    for (const nombre of readdirSync(dir).sort()) {
      const ruta = join(dir, nombre);
      if (lstatSync(ruta).isDirectory()) baja(ruta);
      else salida.push(relative(raiz, ruta).split(sep).join('/'));
    }
  };
  baja(raiz);
  return salida.sort();
}

/** SHA-256 sobre las rutas y los bytes: cambia un byte, cambia la huella. */
export function huellaDe(raiz: string, archivos: readonly string[] = listaArchivos(raiz)): string {
  const h = createHash('sha256');
  for (const a of [...archivos].sort()) {
    h.update(a).update('\0').update(createHash('sha256').update(readFileSync(join(raiz, a))).digest('hex')).update('\n');
  }
  return h.digest('hex');
}

const noEjecutable = (regla: string, evidencia: string): ResultadoGate => ({ regla, estado: 'no_ejecutable', evidencia, hallazgos: [{ regla, evidencia }] });

async function correComando(g: Gate, raiz: string): Promise<ResultadoGate> {
  const [binario, ...args] = (g.comando ?? '').trim().split(/\s+/);
  try {
    const r = await ejecuta(binario ?? '', args, { cwd: raiz, timeout: g.timeout_ms, maxBuffer: 8 * 1024 * 1024 });
    return { regla: g.regla, estado: 'paso', evidencia: `$ ${g.comando} → exit 0; ${`${r.stdout}${r.stderr}`.trim().slice(-EVIDENCIA_MAX)}`, hallazgos: [] };
  } catch (e) {
    const x = e as NodeJS.ErrnoException & { killed?: boolean; signal?: string; code?: number | string; stdout?: string; stderr?: string };
    if (x.code === 'ENOENT') return noEjecutable(g.regla, `$ ${g.comando} → binario no encontrado`);
    if (x.killed || x.signal) return noEjecutable(g.regla, `$ ${g.comando} → timeout tras ${g.timeout_ms} ms`);
    if (typeof x.code !== 'number') return noEjecutable(g.regla, `$ ${g.comando} → ${x.name}: ${String(x.message).slice(0, 200)}`);
    const evidencia = `$ ${g.comando} → exit ${x.code}; ${`${x.stdout ?? ''}${x.stderr ?? ''}`.trim().slice(-EVIDENCIA_MAX)}`;
    return { regla: g.regla, estado: 'fallo', evidencia, hallazgos: [{ regla: g.regla, evidencia }] };
  }
}

async function correChequeo(g: Gate, ctx: ContextoChequeo, chequeo: Chequeo): Promise<ResultadoGate> {
  let reloj: NodeJS.Timeout | undefined;
  try {
    const plazo = new Promise<never>((_, no) => { reloj = setTimeout(() => no(new Error(`timeout tras ${g.timeout_ms} ms`)), g.timeout_ms); });
    const s = await Promise.race([Promise.resolve().then(() => chequeo(ctx)), plazo]);
    if (s.noEjecutable) return noEjecutable(g.regla, s.evidencia);
    const hallazgos = s.hallazgos.map((h) => ({ ...h, regla: h.regla || g.regla }));
    return { regla: g.regla, estado: hallazgos.length ? 'fallo' : 'paso', evidencia: s.evidencia, hallazgos };
  } catch (e) {
    return noEjecutable(g.regla, `el chequeo no pudo correr: ${e instanceof Error ? e.message : String(e)}`.slice(0, EVIDENCIA_MAX));
  } finally {
    clearTimeout(reloj);
  }
}

/** Corre todos los gates activos. Sin artefacto en disco, ninguno pasa. */
export async function correGates(gates: readonly Gate[], ctx: ContextoChequeo, chequeos: Readonly<Record<string, Chequeo>>, hayArtefacto: boolean): Promise<ResultadoGate[]> {
  const activos = gates.filter((g) => g.activo);
  if (!hayArtefacto) return activos.map((g) => noEjecutable(g.regla, `artefacto ausente: ${ctx.raiz}`));
  const salida: ResultadoGate[] = [];
  for (const g of activos) {
    if (g.runner === 'comando') { salida.push(await correComando(g, ctx.raiz)); continue; }
    const chequeo = chequeos[g.chequeo ?? ''];
    salida.push(chequeo ? await correChequeo(g, ctx, chequeo) : noEjecutable(g.regla, `chequeo sin cargar: ${g.chequeo ?? ''}`));
  }
  return salida;
}

export interface DatosVeredicto { readonly huella?: string; readonly reglasHuella?: string; readonly inactivos?: readonly string[] }

/** Arma y auto-valida el veredicto: un Supervisor que emite payloads inválidos no supervisa. */
export function emiteVeredicto(taskId: string, resultados: readonly ResultadoGate[], d: DatosVeredicto = {}): Veredicto {
  const aprobado = resultados.length > 0 && resultados.every((r) => r.estado === 'paso');
  return validarVeredicto({
    task_id: taskId,
    veredicto: aprobado ? 'aprobado' : 'rechazado',
    gates: resultados.map((r) => ({ regla: r.regla, estado: r.estado, evidencia: r.evidencia })),
    hallazgos: resultados.flatMap((r) => r.hallazgos),
    ...(d.huella ? { huella: d.huella } : {}),
    ...(d.reglasHuella ? { reglas_huella: d.reglasHuella } : {}),
    ...(d.inactivos?.length ? { inactivos: [...d.inactivos] } : {}),
  });
}

export class SinReglas extends Error {
  override readonly name = 'SinReglas';
}

export interface OpcionesSupervisor {
  readonly reglas: ReadonlyMap<string, ReglasDepartamento>;
  readonly chequeos: Readonly<Record<string, Chequeo>>;
  /** Raíz del volumen compartido con el Ejecutor. El Supervisor solo lee. */
  readonly volumen: string;
  readonly referencia?: (inquilino: string | null, departamento: string) => unknown;
}

export interface Supervisor {
  juzga(crudo: unknown): Promise<Veredicto>;
  huella(worktree: string): string | null;
}

/** Ancla una ruta al volumen. Una ruta que escapa no existe para el Supervisor. */
function anclada(volumen: string, worktree: string): string | null {
  const base = resolve(volumen);
  const r = resolve(base, worktree);
  return r === base || r.startsWith(base + sep) ? r : null;
}

function lista(raiz: string | null): string[] | null {
  if (!raiz) return null;
  try { return listaArchivos(raiz); } catch { return null; }
}

export function creaSupervisor(o: OpcionesSupervisor): Supervisor {
  const departamentos = [...o.reglas.keys()];
  return {
    async juzga(crudo: unknown): Promise<Veredicto> {
      const r: Resultado = validarResultado(crudo, { departamentos });
      const reglas = o.reglas.get(r.departamento);
      if (!reglas) throw new SinReglas(`sin reglas cargadas para ${r.departamento}`);
      const raiz = anclada(o.volumen, r.worktree);
      const archivos = lista(raiz);
      const ctx: ContextoChequeo = {
        raiz: raiz ?? o.volumen, inquilino: r.inquilino, taskId: r.task_id, departamento: r.departamento,
        archivos: archivos ?? [], referencia: o.referencia?.(r.inquilino, r.departamento) ?? null,
      };
      const hayArtefacto = archivos !== null && archivos.length > 0;
      const resultados = await correGates(reglas.gates, ctx, o.chequeos, hayArtefacto);
      return emiteVeredicto(r.task_id, resultados, {
        ...(hayArtefacto && raiz ? { huella: huellaDe(raiz, archivos) } : {}),
        reglasHuella: reglas.huella || undefined,
        inactivos: reglas.gates.filter((g) => !g.activo).map((g) => g.regla),
      } as DatosVeredicto);
    },
    huella(worktree: string): string | null {
      if (worktree.includes('..')) return null;
      const raiz = anclada(o.volumen, worktree);
      const archivos = lista(raiz);
      return raiz && archivos?.length ? huellaDe(raiz, archivos) : null;
    },
  };
}

export { ContratoInvalido };
