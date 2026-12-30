/**
 * El motor del Ejecutor: arma el encargo de la tarea con su plantilla, llama al agente con el modelo de la clase y
 * deja el artefacto en el workspace de la tarea e intento. El gasto se anota antes de seguir, también si la llamada
 * falló. Lo que el motor afirma viaja en `artefactos` y no cuenta: el Supervisor vuelve a abrir cada cita.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import type { Motor, Tarea } from '../../trio/dist/index.js';
import { errorDe, type Agente, type Uso } from './agente.js';
import { lineaReal } from './chequeos.js';
import { esquemaJson, tipoDeTarea, type Tipo } from './contrato.js';

/** Junto a `src/` y a `dist/`: `join`, no `new URL`, para que un bundler no lo tome por un recurso. */
export const DIR_PROMPTS = join(dirname(fileURLToPath(import.meta.url)), '..', 'prompts');

export const PRESUPUESTOS_DEFAULT: Readonly<Record<Tipo, number>> = { explorar: 1, explicar: 2, criticar: 2 };

const esquemaContexto = z.looseObject({
  clase: z.string().min(1),
  pregunta: z.string().min(1),
  angulo: z.string().optional(),
  hallazgos: z.array(z.unknown()).optional(),
  explicacion: z.string().optional(),
  rutas: z.array(z.string()).optional(),
});

export interface OpcionesMotor {
  readonly agente: Agente;
  /** La clase del routing → el modelo del arnés. Lanza si la clase no tiene modelo: nada hereda un default. */
  readonly modelo: (clase: string) => string;
  /** El costo por las tarifas del routing; `null` si no se puede costear. */
  readonly costea: (clase: string, uso: Uso) => number | null;
  /** La línea con que abre cada encargo (`Lee …/trabajador.md antes que nada.`). */
  readonly trabajador: string;
  readonly presupuestos?: Partial<Record<Tipo, number>>;
  readonly dirPrompts?: string;
  /** La raíz del repo: con ella, el motor corrige el número de línea de una cita cuyo literal sí está en el archivo. */
  readonly repo?: string;
}

const plantilla = (dir: string, nombre: string) => readFileSync(join(dir, `${nombre}.md`), 'utf8');

function bloqueObservaciones(obs: readonly string[]): string {
  if (!obs.length) return '';
  return `\n## Lo que el Supervisor rechazó en el intento anterior\n\nCorrígelo en este intento:\n\n${obs.map((o) => `- ${o}`).join('\n')}\n`;
}

/** El encargo completo de una tarea. Exportado para que las pruebas lo lean. */
export function encargo(t: Tarea, o: Pick<OpcionesMotor, 'trabajador' | 'dirPrompts'>): string {
  const tipo = tipoDeTarea(t.task_id);
  if (!tipo) throw new Error(`tarea sin tipo conocido: ${t.task_id}`);
  const c = esquemaContexto.parse(t.contexto);
  const dir = o.dirPrompts ?? DIR_PROMPTS;
  const valores: Record<string, string> = {
    TRABAJADOR: o.trabajador,
    PREGUNTA: c.pregunta,
    ANGULO: c.angulo ?? '',
    HALLAZGOS: c.hallazgos?.length ? c.hallazgos.map((h) => `\`\`\`json\n${JSON.stringify(h, null, 1)}\n\`\`\``).join('\n\n') : '(ninguno: la pregunta es simple)',
    EXPLICACION: c.explicacion ?? '',
    RUTAS: (c.rutas ?? []).map((r) => `- ${r}`).join('\n'),
    RUBRICA: tipo === 'criticar' ? plantilla(dir, 'rubrica') : '',
    OBSERVACIONES: bloqueObservaciones(t.observaciones),
  };
  return plantilla(dir, tipo).replace(/\{([A-Z]+)\}/g, (m, k: string) => valores[k] ?? m);
}

const citasCrudas = (tipo: Tipo, salida: unknown): unknown[] => {
  const s = (salida && typeof salida === 'object' ? salida : {}) as Record<string, unknown>;
  const grupos = (tipo === 'criticar' ? s.hallazgos : s.afirmaciones) as unknown;
  if (!Array.isArray(grupos)) return [];
  return grupos.flatMap((g) => {
    const c = (g as Record<string, unknown>)?.[tipo === 'criticar' ? 'evidencia' : 'citas'];
    return Array.isArray(c) ? c : [];
  });
};

/**
 * Corrige el número de línea de las citas cuyo literal sí está en el archivo, a la aparición más cercana. Sin modelo:
 * los modelos copian bien el texto y numeran mal las líneas. Una cita parafraseada no se toca, y el Supervisor vuelve a
 * comprobarlas todas. Devuelve cuántas movió.
 */
export function reubica(repo: string, tipo: Tipo, salida: unknown): number {
  let movidas = 0;
  for (const x of citasCrudas(tipo, salida)) {
    const c = x as Record<string, unknown>;
    if (typeof c.archivo !== 'string' || typeof c.literal !== 'string' || typeof c.linea !== 'number') continue;
    const real = lineaReal(repo, { archivo: c.archivo, linea: c.linea, literal: c.literal });
    if (real !== null && real !== c.linea) { c.linea = real; movidas += 1; }
  }
  return movidas;
}

function escribe(tipo: Tipo, dir: string, salida: unknown): void {
  if (tipo !== 'explicar') {
    writeFileSync(join(dir, tipo === 'explorar' ? 'hallazgos.json' : 'critica.json'), `${JSON.stringify(salida, null, 1)}\n`);
    return;
  }
  const s = (salida && typeof salida === 'object' ? salida : {}) as Record<string, unknown>;
  const { markdown, ...resto } = s;
  // Lo que no tiene forma igual se escribe: el Supervisor lo rechaza con su hallazgo y el intento siguiente lo corrige.
  if (typeof markdown === 'string') writeFileSync(join(dir, 'explicacion.md'), markdown.endsWith('\n') ? markdown : `${markdown}\n`);
  writeFileSync(join(dir, 'afirmaciones.json'), `${JSON.stringify(resto, null, 1)}\n`);
}

export function motorComoFunciona(o: OpcionesMotor): Motor {
  const presupuestos = { ...PRESUPUESTOS_DEFAULT, ...o.presupuestos };
  return {
    nombre: `como-funciona/${o.agente.nombre}`,
    async corre({ tarea, dir, medidor }) {
      const tipo = tipoDeTarea(tarea.task_id);
      if (!tipo) throw new Error(`tarea sin tipo conocido: ${tarea.task_id}`);
      const { clase } = esquemaContexto.parse(tarea.contexto);
      const modelo = o.modelo(clase);
      const prompt = encargo(tarea, o);
      medidor.antes();
      const r = await o.agente.corre({ prompt, esquema: esquemaJson(tipo), modelo, presupuestoUsd: presupuestos[tipo] });
      medidor.anota({ clase, modelo, uso: r.uso ? { entrada: r.uso.entrada, salida: r.uso.salida } : null, costoUsd: r.uso ? o.costea(clase, r.uso) : null, costoProveedorUsd: r.costoProveedorUsd });
      if (!r.ok) throw errorDe(r);
      const reubicadas = o.repo ? reubica(o.repo, tipo, r.salida) : 0;
      escribe(tipo, dir, r.salida);
      return { artefactos: { tipo, clase, modelo, turnos: r.turnos, costoProveedorUsd: r.costoProveedorUsd, reubicadas }, notas: `${tipo} con ${modelo}` };
    },
  };
}
