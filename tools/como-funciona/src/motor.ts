/**
 * El motor del Ejecutor: arma el encargo de la tarea con su plantilla, llama al agente del trío con el modelo de la
 * clase y deja el artefacto en el workspace de la tarea e intento. El gasto se anota antes de seguir, también si la
 * llamada falló. Lo que el motor afirma viaja en `artefactos` y no cuenta: el Supervisor vuelve a abrir cada cita.
 *
 * Lo que una tarea necesita de las anteriores no viaja en el plan: el plan se arma antes de que exista. El enjambre le
 * pasa dónde quedó lo aprobado de cada dependencia (`contexto.dependencias`), y el motor lo lee del volumen. Sin lo que
 * necesita, no llama al modelo: un explicador sin ningún explorador aprobado, o un crítico sin explicación aprobada,
 * fallan sin gastar.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import type { Motor, Tarea } from '../../trio/dist/index.js';
import { errorDe, llamaRetomando, type Agente, type RespuestaAgente, type Uso } from '../../trio/dist/agente/index.js';
import { leeArtefacto, lineaReal } from './chequeos.js';
import { esquemaJson, tipoDeTarea, type Explicacion, type Hallazgos, type Tipo } from './contrato.js';

/** Junto a `src/` y a `dist/`: `join`, no `new URL`, para que un bundler no lo tome por un recurso. */
export const DIR_PROMPTS = join(dirname(fileURLToPath(import.meta.url)), '..', 'prompts');

export const PRESUPUESTOS_DEFAULT: Readonly<Record<Tipo, number>> = { explorar: 1, explicar: 2, criticar: 2 };
const RUTAS_MAX = 60;

const esquemaContexto = z.looseObject({
  clase: z.string().min(1),
  pregunta: z.string().min(1),
  angulo: z.string().optional(),
  dependencias: z.record(z.string(), z.object({ estado: z.string(), worktree: z.string().nullable() })).optional(),
});

export interface OpcionesMotor {
  readonly agente: Agente;
  /** La clase del routing → el modelo del arnés. Lanza si la clase no tiene modelo: nada hereda un default. */
  readonly modelo: (clase: string) => string;
  /** El costo por las tarifas del routing; `null` si no se puede costear. */
  readonly costea: (clase: string, uso: Uso) => number | null;
  /** La línea con que abre cada encargo (`Lee …/trabajador.md antes que nada.`). */
  readonly trabajador: string;
  /** Raíz del volumen del trío: de ahí se lee lo aprobado de las dependencias. */
  readonly volumen: string;
  /**
   * Con `true`, un intento tras un rechazo retoma la conversación del anterior y solo le manda lo que el Supervisor
   * rechazó. Apagado si no se dice: en una tarea chica cuesta más que empezar de cero. Este departamento lo enciende
   * (`RETOMAR_DEFAULT`), porque en una exploración real cuesta mucho menos.
   */
  readonly retomar?: boolean;
  readonly presupuestos?: Partial<Record<Tipo, number>>;
  readonly dirPrompts?: string;
  /** La raíz del repo: con ella, el motor corrige el número de línea de una cita cuyo literal sí está en el archivo. */
  readonly repo?: string;
}

/** Lo que la tarea recibe de sus dependencias aprobadas. */
export interface Insumos {
  readonly hallazgos: readonly Hallazgos[];
  readonly explicacion: { readonly markdown: string; readonly dato: Explicacion } | null;
  readonly rutas: readonly string[];
}

export const SIN_INSUMOS: Insumos = { hallazgos: [], explicacion: null, rutas: [] };

/** Lee del volumen lo aprobado de cada dependencia. Lanza, sin llamar a nadie, si falta lo que el tipo necesita. */
export function insumos(t: Tarea, volumen: string): Insumos {
  const tipo = tipoDeTarea(t.task_id);
  const deps = Object.entries(esquemaContexto.parse(t.contexto).dependencias ?? {});
  const leidas = deps.map(([id, d]) => {
    const de = tipoDeTarea(id);
    const a = d.worktree && de ? leeArtefacto(join(volumen, d.worktree), de) : null;
    return { id, de, estado: d.estado, a: a?.ok ? a : null };
  });
  const hallazgos = leidas.filter((x) => x.de === 'explorar' && x.a).map((x) => x.a!.dato as Hallazgos);
  const exp = leidas.find((x) => x.de === 'explicar' && x.a && x.a.markdown !== null);
  const explicacion = exp ? { markdown: exp.a!.markdown!, dato: exp.a!.dato as Explicacion } : null;
  const sinPasar = (de: Tipo) => leidas.filter((x) => x.de === de && !x.a).map((x) => `${x.id} (${x.estado})`).join(', ');
  if (tipo === 'explicar' && leidas.some((x) => x.de === 'explorar') && !hallazgos.length) {
    throw new Error(`ningún explorador pasó el Supervisor: ${sinPasar('explorar')}`);
  }
  if (tipo === 'criticar' && !explicacion) throw new Error(`sin explicación aprobada que criticar: ${sinPasar('explicar') || 'sin explicador'}`);
  const rutas = explicacion
    ? [...new Set([...explicacion.dato.afirmaciones.flatMap((a) => a.citas.map((c) => c.archivo)), ...hallazgos.flatMap((h) => h.archivos_leidos)])].slice(0, RUTAS_MAX)
    : [];
  return { hallazgos, explicacion, rutas };
}

const plantilla = (dir: string, nombre: string) => readFileSync(join(dir, `${nombre}.md`), 'utf8');

function bloqueObservaciones(obs: readonly string[]): string {
  if (!obs.length) return '';
  return `\n## Lo que el Supervisor rechazó en el intento anterior\n\nCorrígelo en este intento:\n\n${obs.map((o) => `- ${o}`).join('\n')}\n`;
}

/** El encargo completo de una tarea. Exportado para que las pruebas lo lean. */
export function encargo(t: Tarea, o: Pick<OpcionesMotor, 'trabajador' | 'dirPrompts'>, x: Insumos = SIN_INSUMOS): string {
  const tipo = tipoDeTarea(t.task_id);
  if (!tipo) throw new Error(`tarea sin tipo conocido: ${t.task_id}`);
  const c = esquemaContexto.parse(t.contexto);
  const dir = o.dirPrompts ?? DIR_PROMPTS;
  const valores: Record<string, string> = {
    TRABAJADOR: o.trabajador,
    PREGUNTA: c.pregunta,
    ANGULO: c.angulo ?? '',
    HALLAZGOS: x.hallazgos.length ? x.hallazgos.map((h) => `\`\`\`json\n${JSON.stringify(h, null, 1)}\n\`\`\``).join('\n\n') : '(ninguno: la pregunta es simple)',
    EXPLICACION: x.explicacion?.markdown ?? '',
    RUTAS: x.rutas.map((r) => `- ${r}`).join('\n'),
    RUBRICA: tipo === 'criticar' ? plantilla(dir, 'rubrica') : '',
    OBSERVACIONES: bloqueObservaciones(t.observaciones),
  };
  return plantilla(dir, tipo).replace(/\{([A-Z]+)\}/g, (m, k: string) => valores[k] ?? m);
}

/** Lo que basta cuando se retoma la conversación: el encargo ya está en ella. */
export function seguimiento(t: Tarea): string {
  return `El Supervisor rechazó tu entrega anterior. Vuelve a abrir en el código lo que haga falta, corrige esto y devuelve la salida completa otra vez:\n\n${t.observaciones.map((o) => `- ${o}`).join('\n')}\n`;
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
      const completo = encargo(tarea, o, insumos(tarea, o.volumen));
      const base = { esquema: esquemaJson(tipo), modelo, presupuestoUsd: presupuestos[tipo] };
      let llamadas = 0;
      const anota = (r: RespuestaAgente) => {
        llamadas += 1;
        medidor.anota({ clase, modelo, uso: r.uso ? { entrada: r.uso.entrada, salida: r.uso.salida } : null, costoUsd: r.uso ? o.costea(clase, r.uso) : null, costoProveedorUsd: r.costoProveedorUsd });
      };
      let r: RespuestaAgente;
      if (o.retomar) {
        const clave = `${tarea.inquilino}/${tarea.task_id}`;
        const retomar = tarea.intento > 1 && tarea.observaciones.length > 0;
        r = await llamaRetomando(o.agente, { ...base, clave, encargo: { completo, seguimiento: seguimiento(tarea) }, retomar }, { antes: () => medidor.antes(), cadaLlamada: anota });
      } else {
        medidor.antes();
        r = await o.agente.corre({ ...base, prompt: completo });
        anota(r);
      }
      if (!r.ok) throw errorDe(r);
      const reubicadas = o.repo ? reubica(o.repo, tipo, r.salida) : 0;
      escribe(tipo, dir, r.salida);
      return {
        artefactos: { tipo, clase, modelo, turnos: r.turnos, costoProveedorUsd: r.costoProveedorUsd, reubicadas, retomada: r.retomada, llamadas },
        notas: `${tipo} con ${modelo}${r.retomada ? ', retomando la conversación' : ''}`,
      };
    },
  };
}
