/**
 * El Ejecutor: hace una tarea en un workspace aislado. No decide qué hacer ni se aprueba.
 *
 * Reconstruye lo que Hermes aprendió a golpes:
 *  - concurrencia 1, estructural: un solo bucle, nunca dos motores;
 *  - encolar responde en el acto; la corrida no vive dentro de una petición, así que un cliente que
 *    cuelga no la mata;
 *  - un fallo del proveedor no gasta intento: vuelve al final de la fila con espera y fusible;
 *  - todo fallo se escribe en local antes de viajar;
 *  - el resultado queda en disco: lo que ya se hizo se puede volver a entregar sin rehacerlo.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ContratoInvalido, validarResultado, validarTarea, type Resultado, type Tarea } from '../contrato.js';
import { ErrorTransitorio, TopeAlcanzado } from '../errores.js';
import { listaArchivos } from '../supervisor/motor.js';
import { creaMedidor, type LibroDeGasto, type Medidor, type Topes } from './gasto.js';

export const TRANSITORIOS_MAX = 8;
const BACKOFF_BASE_MS = 1_000;
const ESPERA_MAX_MS = 60_000;

export interface EntradaMotor {
  readonly tarea: Tarea;
  /** El workspace de esta tarea e intento: el motor escribe solo aquí. */
  readonly dir: string;
  readonly medidor: Medidor;
}

export interface SalidaMotor {
  /** Afirmaciones del motor. Viajan y no cuentan. */
  readonly artefactos?: Record<string, unknown>;
  readonly notas?: string;
}

export interface Motor {
  readonly nombre: string;
  corre(e: EntradaMotor): Promise<SalidaMotor>;
}

export type TipoFallo = 'tope' | 'definitivo' | 'transitorio_agotado';

export type EstadoEjecucion =
  | { readonly estado: 'en_cola'; readonly posicion: number }
  | { readonly estado: 'trabajando' }
  | { readonly estado: 'listo'; readonly resultado: Resultado }
  | { readonly estado: 'fallo'; readonly tipo: TipoFallo; readonly motivo: string }
  | { readonly estado: 'desconocido' };

export interface OpcionesEjecutor {
  readonly motor: Motor;
  readonly volumen: string;
  /** Datos propios del Ejecutor: `fallos.jsonl` y `resultados/`. */
  readonly datos: string;
  readonly libro: LibroDeGasto;
  readonly topes: Topes;
  readonly departamentos?: readonly string[];
  readonly reloj?: () => number;
  readonly dormir?: (ms: number) => Promise<void>;
  readonly transitoriosMax?: number;
}

export interface Ejecutor {
  /** Acepta en el acto. Idempotente por tarea e intento. */
  encola(crudo: unknown): EstadoEjecucion;
  estado(inquilino: string, taskId: string, intento: number): EstadoEjecucion;
  /** Resuelve cuando la fila queda vacía. Para pruebas y para apagar limpio. */
  vacia(): Promise<void>;
}

const clave = (inquilino: string, taskId: string, intento: number) => `${inquilino}/${taskId}/${intento}`;
const dormirDe = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });

/** El directorio de una tarea e intento, relativo al volumen. Cada intento empieza en limpio. */
export function preparaWorkspace(volumen: string, inquilino: string, taskId: string, intento: number): { dir: string; rel: string } {
  const rel = `${inquilino}/${taskId}/intento-${intento}`;
  const dir = join(volumen, rel);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  return { dir, rel };
}

interface EnCola { tarea: Tarea; transitorios: number }

export function creaEjecutor(o: OpcionesEjecutor): Ejecutor {
  const reloj = o.reloj ?? Date.now;
  const dormir = o.dormir ?? dormirDe;
  const fusible = o.transitoriosMax ?? TRANSITORIOS_MAX;
  const fila: EnCola[] = [];
  const estados = new Map<string, EstadoEjecucion>();
  let bomba: Promise<void> = Promise.resolve();
  let corriendo = false;

  const rutaResultado = (k: string) => join(o.datos, 'resultados', `${k}.json`);

  function registraFallo(t: Tarea, tipo: TipoFallo, motivo: string): void {
    const fallo = { cuando: new Date(reloj()).toISOString(), inquilino: t.inquilino, task_id: t.task_id, intento: t.intento, tipo, motivo };
    mkdirSync(o.datos, { recursive: true });
    appendFileSync(join(o.datos, 'fallos.jsonl'), `${JSON.stringify(fallo)}\n`);
    console.error(`[ejecutor] FALLO ${t.task_id}#${t.intento} (${tipo}): ${motivo}`);
    estados.set(clave(t.inquilino ?? '', t.task_id, t.intento), { estado: 'fallo', tipo, motivo });
  }

  async function correUna(e: EnCola): Promise<void> {
    const t = e.tarea;
    const inq = t.inquilino ?? '';
    const k = clave(inq, t.task_id, t.intento);
    estados.set(k, { estado: 'trabajando' });
    try {
      const { dir, rel } = preparaWorkspace(o.volumen, inq, t.task_id, t.intento);
      const medidor = creaMedidor(o.libro, o.topes, { inquilino: inq, taskId: t.task_id, intento: t.intento }, reloj);
      const s = await o.motor.corre({ tarea: t, dir, medidor });
      const resultado = validarResultado({
        task_id: t.task_id, departamento: t.departamento, inquilino: inq, worktree: rel, intento: t.intento,
        archivos: listaArchivos(dir), artefactos: s.artefactos ?? {}, notas: s.notas ?? '',
      }, o.departamentos ? { departamentos: o.departamentos } : {});
      const ruta = rutaResultado(k);
      mkdirSync(dirname(ruta), { recursive: true });
      writeFileSync(ruta, JSON.stringify(resultado));
      estados.set(k, { estado: 'listo', resultado });
    } catch (err) {
      await trataError(e, err);
    }
  }

  async function trataError(e: EnCola, err: unknown): Promise<void> {
    const t = e.tarea;
    const motivo = err instanceof Error ? err.message : String(err);
    if (err instanceof TopeAlcanzado) { registraFallo(t, 'tope', motivo); return; }
    if (!(err instanceof ErrorTransitorio)) { registraFallo(t, 'definitivo', motivo); return; }
    const n = e.transitorios + 1;
    if (n > fusible) { registraFallo(t, 'transitorio_agotado', `${n - 1} reintentos seguidos: ${motivo}`); return; }
    console.error(`[ejecutor] transitorio ${t.task_id}#${t.intento}: ${motivo}. Reintento ${n}, sin consumir intento`);
    fila.push({ tarea: t, transitorios: n });
    await dormir(Math.min(err.esperaMs ?? BACKOFF_BASE_MS * 2 ** (n - 1), ESPERA_MAX_MS));
  }

  async function vaciaFila(): Promise<void> {
    corriendo = true;
    try {
      for (let e = fila.shift(); e; e = fila.shift()) await correUna(e);
    } finally {
      corriendo = false;
    }
  }

  function leeDeDisco(k: string): EstadoEjecucion | null {
    const ruta = rutaResultado(k);
    if (!existsSync(ruta)) return null;
    return { estado: 'listo', resultado: validarResultado(JSON.parse(readFileSync(ruta, 'utf8'))) };
  }

  function estadoDe(k: string, taskId: string): EstadoEjecucion {
    const i = fila.findIndex((f) => f.tarea.task_id === taskId);
    const conocido = estados.get(k);
    if (conocido?.estado === 'en_cola' && i >= 0) return { estado: 'en_cola', posicion: i + 1 };
    return conocido ?? leeDeDisco(k) ?? { estado: 'desconocido' };
  }

  return {
    encola(crudo: unknown): EstadoEjecucion {
      const t = validarTarea(crudo, o.departamentos ? { departamentos: o.departamentos } : {});
      if (!t.inquilino) throw new ContratoInvalido('tarea: sin inquilino');
      const k = clave(t.inquilino, t.task_id, t.intento);
      const previo = estadoDe(k, t.task_id);
      if (previo.estado !== 'desconocido') return previo;
      fila.push({ tarea: t, transitorios: 0 });
      estados.set(k, { estado: 'en_cola', posicion: fila.length });
      if (!corriendo) bomba = vaciaFila();
      return { estado: 'en_cola', posicion: fila.length };
    },
    estado: (inquilino, taskId, intento) => estadoDe(clave(inquilino, taskId, intento), taskId),
    async vacia(): Promise<void> {
      while (corriendo || fila.length > 0) {
        await bomba;
        if (!corriendo && fila.length > 0) bomba = vaciaFila();
      }
    },
  };
}
