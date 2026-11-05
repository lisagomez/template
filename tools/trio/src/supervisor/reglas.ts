/**
 * Las reglas de un departamento: archivos versionados, validados enteros antes de aceptar uno solo.
 *
 * Tres invariantes, y por eso una config mala no arranca en vez de fallar luego:
 *  - regla activa sin runner real: no arranca (`runner: modelo` existe solo declarado e inactivo);
 *  - regla `infirmable` inactiva: no arranca. Lo que daña a quien no firmó no tiene apagador (límite de C5);
 *  - departamento sin reglas: no hay juicio, y no se finge uno.
 *
 * Cambiar estos archivos cambia qué se aprueba para todo el departamento: es CDC. Por eso su huella
 * viaja en cada veredicto.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';

export class ConfigInvalida extends Error {
  override readonly name = 'ConfigInvalida';
}

export const RUNNERS_EJECUTABLES = ['comando', 'chequeo'] as const;
export const TIMEOUT_DEFAULT_MS = 600_000;

const esquemaGate = z.strictObject({
  regla: z.string().min(1),
  runner: z.enum(['comando', 'chequeo', 'modelo']),
  activo: z.boolean().default(true),
  comando: z.string().optional(),
  chequeo: z.string().optional(),
  timeout_ms: z.number().int().positive().default(TIMEOUT_DEFAULT_MS),
  infirmable: z.boolean().default(false),
  descripcion: z.string().optional(),
});

const esquemaReglas = z.strictObject({
  departamento: z.string().regex(/^[a-z][a-z0-9_-]{0,40}$/),
  version: z.string().min(1),
  _comentario: z.string().optional(),
  gates: z.array(esquemaGate),
});

export type Gate = z.output<typeof esquemaGate>;

export interface ReglasDepartamento {
  readonly departamento: string;
  readonly version: string;
  readonly gates: readonly Gate[];
  /** SHA-256 del archivo de reglas: viaja en el veredicto. */
  readonly huella: string;
}

export interface OpcionesReglas {
  /** Los nombres de chequeo que existen en este proceso. */
  readonly chequeos: ReadonlySet<string>;
  /** Por departamento, las reglas que no pueden faltar ni apagarse (las declara su código, no su config). */
  readonly exigidas?: Readonly<Record<string, readonly string[]>>;
}

function exigeRunnerReal(g: Gate, chequeos: ReadonlySet<string>): void {
  if (g.runner === 'modelo') throw new ConfigInvalida(`regla ${g.regla}: runner «modelo» sin implementación, no puede estar activa`);
  if (g.runner === 'comando' && !g.comando?.trim()) throw new ConfigInvalida(`regla ${g.regla}: runner «comando» sin comando`);
  if (g.runner === 'chequeo' && !chequeos.has(g.chequeo ?? '')) {
    throw new ConfigInvalida(`regla ${g.regla}: chequeo desconocido ${g.chequeo ?? '(sin nombre)'}`);
  }
}

function compruebaGates(gates: readonly Gate[], o: OpcionesReglas): void {
  const vistas = new Set<string>();
  for (const g of gates) {
    if (vistas.has(g.regla)) throw new ConfigInvalida(`regla duplicada: ${g.regla}`);
    vistas.add(g.regla);
    if (g.infirmable && !g.activo) throw new ConfigInvalida(`regla ${g.regla}: es infirmable, no puede quedar inactiva`);
    if (g.activo) exigeRunnerReal(g, o.chequeos);
  }
}

/** Valida una config ya leída. Lanza `ConfigInvalida` con lo que falló. */
export function validaReglas(crudo: unknown, o: OpcionesReglas, huella = ''): ReglasDepartamento {
  const r = esquemaReglas.safeParse(crudo);
  if (!r.success) {
    const p = r.error.issues[0];
    throw new ConfigInvalida(`reglas mal formadas: ${p?.path.join('.') || 'raíz'}: ${p?.message ?? 'inválido'}`);
  }
  const { departamento, version, gates } = r.data;
  if (gates.length === 0) throw new ConfigInvalida(`${departamento}: sin gates, un supervisor sin reglas no supervisa nada`);
  compruebaGates(gates, o);
  for (const regla of o.exigidas?.[departamento] ?? []) {
    const g = gates.find((x) => x.regla === regla);
    if (!g?.activo) throw new ConfigInvalida(`${departamento}: la regla ${regla} es obligatoria y no está activa`);
  }
  return { departamento, version, gates, huella };
}

/** Carga todos los `*.json` de un directorio, por departamento. Un archivo malo tumba el arranque. */
export function cargaReglas(dir: string, o: OpcionesReglas): Map<string, ReglasDepartamento> {
  if (!existsSync(dir)) throw new ConfigInvalida(`directorio de reglas inexistente: ${dir}`);
  const archivos = readdirSync(dir).filter((a) => a.endsWith('.json')).sort();
  if (archivos.length === 0) throw new ConfigInvalida(`directorio de reglas sin ningún .json: ${dir}`);
  const por = new Map<string, ReglasDepartamento>();
  for (const archivo of archivos) {
    const texto = readFileSync(join(dir, archivo), 'utf8');
    let crudo: unknown;
    try { crudo = JSON.parse(texto); } catch { throw new ConfigInvalida(`${archivo}: no es JSON`); }
    const reglas = validaReglas(crudo, o, createHash('sha256').update(texto).digest('hex'));
    if (por.has(reglas.departamento)) throw new ConfigInvalida(`${archivo}: departamento ${reglas.departamento} duplicado`);
    por.set(reglas.departamento, reglas);
  }
  return por;
}
