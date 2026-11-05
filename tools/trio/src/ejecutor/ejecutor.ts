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

class EjecutorTrio implements Ejecutor {
  private readonly o: OpcionesEjecutor;
  private readonly reloj: () => number;
  private readonly dormir: (ms: number) => Promise<void>;
  private readonly fusible: number;
  private readonly fila: EnCola[] = [];
  private readonly estados = new Map<string, EstadoEjecucion>();
  private bomba: Promise<void> = Promise.resolve();
  private corriendo = false;

  constructor(o: OpcionesEjecutor) {
    this.o = o;
    this.reloj = o.reloj ?? Date.now;
    this.dormir = o.dormir ?? dormirDe;
    this.fusible = o.transitoriosMax ?? TRANSITORIOS_MAX;
  }

  private rutaResultado(k: string): string { return join(this.o.datos, 'resultados', `${k}.json`); }
  private opcionesContrato() { return this.o.departamentos ? { departamentos: this.o.departamentos } : {}; }

  private registraFallo(t: Tarea, tipo: TipoFallo, motivo: string): void {
    const fallo = { cuando: new Date(this.reloj()).toISOString(), inquilino: t.inquilino, task_id: t.task_id, intento: t.intento, tipo, motivo };
    mkdirSync(this.o.datos, { recursive: true });
    appendFileSync(join(this.o.datos, 'fallos.jsonl'), `${JSON.stringify(fallo)}\n`);
    console.error(`[ejecutor] FALLO ${t.task_id}#${t.intento} (${tipo}): ${motivo}`);
    this.estados.set(clave(t.inquilino ?? '', t.task_id, t.intento), { estado: 'fallo', tipo, motivo });
  }

  private async correUna(e: EnCola): Promise<void> {
    const t = e.tarea;
    const inq = t.inquilino ?? '';
    const k = clave(inq, t.task_id, t.intento);
    this.estados.set(k, { estado: 'trabajando' });
    try {
      const { dir, rel } = preparaWorkspace(this.o.volumen, inq, t.task_id, t.intento);
      const medidor = creaMedidor(this.o.libro, this.o.topes, { inquilino: inq, taskId: t.task_id, intento: t.intento }, this.reloj);
      const s = await this.o.motor.corre({ tarea: t, dir, medidor });
      const resultado = validarResultado({
        task_id: t.task_id, departamento: t.departamento, inquilino: inq, worktree: rel, intento: t.intento,
        archivos: listaArchivos(dir), artefactos: s.artefactos ?? {}, notas: s.notas ?? '',
      }, this.opcionesContrato());
      const ruta = this.rutaResultado(k);
      mkdirSync(dirname(ruta), { recursive: true });
      writeFileSync(ruta, JSON.stringify(resultado));
      this.estados.set(k, { estado: 'listo', resultado });
    } catch (err) {
      await this.trataError(e, err);
    }
  }

  private async trataError(e: EnCola, err: unknown): Promise<void> {
    const t = e.tarea;
    const motivo = err instanceof Error ? err.message : String(err);
    if (err instanceof TopeAlcanzado) { this.registraFallo(t, 'tope', motivo); return; }
    if (!(err instanceof ErrorTransitorio)) { this.registraFallo(t, 'definitivo', motivo); return; }
    const n = e.transitorios + 1;
    if (n > this.fusible) { this.registraFallo(t, 'transitorio_agotado', `${n - 1} reintentos seguidos: ${motivo}`); return; }
    console.error(`[ejecutor] transitorio ${t.task_id}#${t.intento}: ${motivo}. Reintento ${n}, sin consumir intento`);
    this.fila.push({ tarea: t, transitorios: n });
    await this.dormir(Math.min(err.esperaMs ?? BACKOFF_BASE_MS * 2 ** (n - 1), ESPERA_MAX_MS));
  }

  private async vaciaFila(): Promise<void> {
    this.corriendo = true;
    try {
      for (let e = this.fila.shift(); e; e = this.fila.shift()) await this.correUna(e);
    } finally {
      this.corriendo = false;
    }
  }

  private leeDeDisco(k: string): EstadoEjecucion | null {
    const ruta = this.rutaResultado(k);
    return existsSync(ruta) ? { estado: 'listo', resultado: validarResultado(JSON.parse(readFileSync(ruta, 'utf8'))) } : null;
  }

  private estadoDe(k: string, taskId: string): EstadoEjecucion {
    const i = this.fila.findIndex((f) => f.tarea.task_id === taskId);
    const conocido = this.estados.get(k);
    if (conocido?.estado === 'en_cola' && i >= 0) return { estado: 'en_cola', posicion: i + 1 };
    return conocido ?? this.leeDeDisco(k) ?? { estado: 'desconocido' };
  }

  encola(crudo: unknown): EstadoEjecucion {
    const t = validarTarea(crudo, this.opcionesContrato());
    if (!t.inquilino) throw new ContratoInvalido('tarea: sin inquilino');
    const k = clave(t.inquilino, t.task_id, t.intento);
    const previo = this.estadoDe(k, t.task_id);
    if (previo.estado !== 'desconocido') return previo;
    this.fila.push({ tarea: t, transitorios: 0 });
    this.estados.set(k, { estado: 'en_cola', posicion: this.fila.length });
    if (!this.corriendo) this.bomba = this.vaciaFila();
    return { estado: 'en_cola', posicion: this.fila.length };
  }

  estado(inquilino: string, taskId: string, intento: number): EstadoEjecucion {
    return this.estadoDe(clave(inquilino, taskId, intento), taskId);
  }

  async vacia(): Promise<void> {
    while (this.corriendo || this.fila.length > 0) {
      await this.bomba;
      if (!this.corriendo && this.fila.length > 0) this.bomba = this.vaciaFila();
    }
  }
}

export const creaEjecutor = (o: OpcionesEjecutor): Ejecutor => new EjecutorTrio(o);
