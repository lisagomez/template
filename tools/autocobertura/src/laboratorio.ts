/**
 * El trío de cobertura en un solo proceso: Orquestador, Ejecutor con el motor de código y Supervisor
 * con los chequeos de este departamento. Para pruebas y para `scripts/autocobertura.ts`.
 *
 * Aprobar sigue siendo de una persona, sobre la huella exacta. `copiaAprobada` solo copia al repo la
 * prueba de una tarea con aprobación vigente: cambiar un byte del paquete la revoca y ya no copia.
 */
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AlmacenMemoria, LibroDeGasto, creaEjecutor, creaOrquestador, creaSupervisor, validaReglas,
  type Orquestador, type PuertoEjecutor, type PuertoSupervisor, type Topes,
} from '../../trio/dist/index.js';
import { sha256 } from './andamio.js';
import { CHEQUEOS, creaChequeos } from './chequeos.js';
import { DEPARTAMENTO, departamentoAutocobertura } from './departamento.js';
import { Expediente, type Umbral } from './expediente.js';
import type { Generador } from './generador.js';
import { motorAutocobertura } from './motor.js';

export const RUTA_REGLAS = fileURLToPath(new URL('../reglas/autocobertura.json', import.meta.url));

export const TOPES_LABORATORIO: Topes = { porTareaUsd: 0.5, porInquilinoUsd: 5, totalUsd: 5, ventana: { ms: 3_600_000, usd: 5 }, supuestoSinDatoUsd: 0.05 };

export interface OpcionesTrio {
  readonly repo: string;
  /** Carpeta de trabajo del laboratorio: volumen, expediente, gasto y fallos. */
  readonly raiz: string;
  readonly generador: Generador;
  readonly umbral?: Umbral;
  readonly topes?: Topes;
  readonly rondasMax?: number;
  readonly timeoutMs?: number;
  readonly dormir?: (ms: number) => Promise<void>;
}

export interface TrioCobertura {
  readonly orq: Orquestador;
  readonly volumen: string;
  readonly expediente: Expediente;
  readonly libro: LibroDeGasto;
}

export function cargaReglasCobertura() {
  const texto = readFileSync(RUTA_REGLAS, 'utf8');
  return validaReglas(JSON.parse(texto), { chequeos: new Set(CHEQUEOS), exigidas: { [DEPARTAMENTO]: ['fuente_intacta', 'sin_trampas', 'pruebas_pasan', 'cobertura_minima'] } }, sha256(texto));
}

export function armaTrio(o: OpcionesTrio): TrioCobertura {
  const volumen = join(o.raiz, 'volumen');
  mkdirSync(volumen, { recursive: true });
  const expediente = new Expediente(join(o.raiz, 'expediente'));
  const libro = new LibroDeGasto(join(o.raiz, 'gasto.jsonl'));
  const motor = motorAutocobertura({ generador: o.generador, ...(o.rondasMax ? { rondasMax: o.rondasMax } : {}), ...(o.timeoutMs ? { timeoutMs: o.timeoutMs } : {}) });
  const ejecutor = creaEjecutor({ motor, volumen, datos: join(o.raiz, 'ejecutor'), libro, topes: o.topes ?? TOPES_LABORATORIO, departamentos: [DEPARTAMENTO], ...(o.dormir ? { dormir: o.dormir } : {}) });
  const supervisor = creaSupervisor({
    reglas: new Map([[DEPARTAMENTO, cargaReglasCobertura()]]),
    chequeos: creaChequeos(o.timeoutMs ? { timeoutMs: o.timeoutMs } : {}),
    volumen,
    referencia: () => expediente,
  });
  const puertoE: PuertoEjecutor = { async encarga(t) { ejecutor.encola(t); }, async estado(i, t, n) { return ejecutor.estado(i, t, n); } };
  const puertoS: PuertoSupervisor = { async juzga(_i, r) { return supervisor.juzga(r); }, async huella(_i, w) { return supervisor.huella(w); } };
  const departamento = departamentoAutocobertura({ repo: o.repo, expediente, ...(o.umbral ? { umbral: o.umbral } : {}) });
  const orq = creaOrquestador({ almacen: new AlmacenMemoria(), ejecutor: puertoE, supervisor: puertoS, departamentos: [departamento], pausaMs: 20, ...(o.dormir ? { dormir: o.dormir } : {}) });
  return { orq, volumen, expediente, libro };
}

/** Copia al repo la prueba aprobada. Sin aprobación vigente no copia nada y dice por qué. */
export async function copiaAprobada(t: TrioCobertura, repo: string, inquilino: string, taskId: string): Promise<{ ok: true; destino: string } | { ok: false; motivo: string }> {
  const vigencia = await t.orq.vigencia(inquilino, taskId);
  if (vigencia !== 'vigente') return { ok: false, motivo: `aprobación ${vigencia}: no se copia` };
  const fila = await t.orq.lee(inquilino, taskId);
  const encargo = t.expediente.lee(inquilino, taskId);
  if (!fila?.resultado || !encargo) return { ok: false, motivo: 'sin resultado o sin encargo' };
  const destino = join(repo, encargo.prueba);
  mkdirSync(dirname(destino), { recursive: true });
  copyFileSync(join(t.volumen, fila.resultado.worktree, encargo.prueba), destino);
  return { ok: true, destino };
}
