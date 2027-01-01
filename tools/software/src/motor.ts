/**
 * Los dos motores del Ejecutor del departamento:
 *
 *  - `implementar`: abre (o reusa) el árbol de la tarea en la base, le junta lo aprobado de sus dependencias, llama al
 *    agente de escritura del trío con el modelo de la clase (C8) y deja el paquete: la base, el parche contra la base y
 *    lo que el agente afirma. Un reintento sigue en el mismo árbol, y por defecto retoma la conversación con solo lo que
 *    rechazó el Supervisor.
 *  - `integrar`: sin modelo. Junta los parches aprobados de las ramas del plan en un árbol limpio; un choque escala.
 *
 * El gasto se anota llamada por llamada, también si la llamada falló. El contexto de la tarea viaja entero al agente
 * (en Hermes nunca llegaba al modelo), y el modelo no se elige en la tarea: sale de la clase.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Motor, Tarea } from '../../trio/dist/index.js';
import { errorDe, llamaRetomando, type Agente, type RespuestaAgente, type Uso } from '../../trio/dist/agente/index.js';
import { abreArbol, cierraArbol, juntaParches, parcheDe } from './arbol.js';
import { ESQUEMA_SALIDA_JSON, esquemaContexto, esquemaSalida, tipoDeTarea, type ContextoTarea } from './contrato.js';

export const DIR_PROMPTS = join(dirname(fileURLToPath(import.meta.url)), '..', 'prompts');
/** Tope por llamada, en USD equivalentes de API. Hermes medía 5 por feature; una llamada no debería pasar de 3. */
export const PRESUPUESTO_LLAMADA_DEFAULT = 3;

export interface OpcionesMotor {
  /** El agente con superficie `escritura`. */
  readonly agente: Agente;
  readonly modelo: (clase: string) => string;
  readonly costea: (clase: string, uso: Uso) => number | null;
  /**
   * La ruta, relativa al repo, de las reglas con que abre cada encargo (`trabajador.md`). El agente no lee fuera de su
   * árbol, así que la línea apunta a la copia del árbol: `Lee <árbol>/<ruta> antes que nada.`
   */
  readonly trabajador: string;
  readonly repo: string;
  /** Raíz del volumen del trío: ahí están los paquetes aprobados de las dependencias. */
  readonly volumen: string;
  /** Dónde vive el árbol de cada tarea entre intentos. */
  readonly arboles: string;
  /** Retomar la conversación tras un rechazo. Encendido si no se dice: el árbol sigue y la conversación también. */
  readonly retomar?: boolean;
  readonly presupuestoLlamadaUsd?: number;
  readonly dirPrompts?: string;
}

/** El árbol de trabajo de una tarea. */
export const arbolDe = (arboles: string, t: Pick<Tarea, 'inquilino' | 'task_id'>) => join(arboles, t.inquilino ?? 'sin-inquilino', t.task_id);

/** Los parches aprobados de las dependencias, en el orden del plan. Lanza si una no está aprobada o no trae parche. */
function parchesDe(c: ContextoTarea, volumen: string) {
  return Object.entries(c.dependencias ?? {}).map(([id, d]) => {
    if (d.estado !== 'aprobada' || !d.worktree) throw new Error(`la dependencia ${id} no está aprobada (${d.estado})`);
    return { de: id, parche: readFileSync(join(volumen, d.worktree, 'cambio.patch'), 'utf8') };
  });
}

const lista = (xs: readonly string[]) => xs.map((x) => `- ${x}`).join('\n');

/** El encargo completo. Exportado para que las pruebas lo lean. */
export function encargo(t: Tarea, c: ContextoTarea, arbol: string, o: Pick<OpcionesMotor, 'trabajador' | 'dirPrompts'>): string {
  const deps = Object.keys(c.dependencias ?? {});
  const valores: Record<string, string> = {
    TRABAJADOR: `Lee ${join(arbol, o.trabajador)} antes que nada.`,
    ARBOL: arbol,
    OBJETIVO: t.objetivo,
    CRITERIOS: lista(t.criterios_aceptacion),
    NOTAS: c.notas ? `**Contexto:**\n\n${c.notas}` : '',
    DEPENDENCIAS: deps.length ? `Tu árbol ya trae lo aprobado de las tareas de las que dependes (${deps.join(', ')}): construye encima.` : '',
    ALCANCE: c.alcance.map((a) => `\`${a}\``).join(', '),
    REVISION: c.revision
      ? '**Es una revisión de debilidades CWE.** El Supervisor busca las del catálogo en todo el código del alcance, no solo en lo que cambies: arregla cada una de los criterios sin cambiar más conducta de la necesaria, y fija cada arreglo con una prueba. Si una es un falso positivo, no la marques ni la rodees: marca `necesita_persona` y di cuál y por qué.'
      : '',
    OBSERVACIONES: t.observaciones.length ? `\n## Lo que el Supervisor rechazó en el intento anterior\n\nCorrígelo:\n\n${lista(t.observaciones)}\n` : '',
  };
  const plantilla = readFileSync(join(o.dirPrompts ?? DIR_PROMPTS, 'implementar.md'), 'utf8');
  return plantilla.replace(/\{([A-Z]+)\}/g, (m, k: string) => valores[k] ?? m);
}

/** Lo que basta al retomar: el encargo y el árbol ya están en la conversación. */
export function seguimiento(t: Tarea): string {
  return `El Supervisor rechazó tu cambio. Tu árbol sigue como lo dejaste. Vuelve a abrir lo que haga falta, corrige esto y devuelve la salida completa otra vez:\n\n${lista(t.observaciones)}\n`;
}

function escribePaquete(dir: string, base: string, parche: string, afirma: unknown): void {
  writeFileSync(join(dir, 'base'), `${base}\n`);
  writeFileSync(join(dir, 'cambio.patch'), parche);
  writeFileSync(join(dir, 'resumen.json'), `${JSON.stringify(afirma, null, 1)}\n`);
}

function integra(o: OpcionesMotor, t: Tarea, c: ContextoTarea, dir: string) {
  const arbol = arbolDe(o.arboles, t);
  cierraArbol(o.repo, arbol);
  abreArbol(o.repo, arbol, c.base);
  const parches = parchesDe(c, o.volumen);
  juntaParches(arbol, parches);
  const parche = parcheDe(arbol, c.base);
  const resumen = { resumen: `integración de ${parches.map((p) => p.de).join(', ')}`, archivos: [], pruebas: [], pendientes: [], necesita_persona: false, por_que_persona: '' };
  escribePaquete(dir, c.base, parche, resumen);
  return { artefactos: { tipo: 'integrar', partes: parches.length }, notas: `integradas ${parches.length} rama(s), sin modelo` };
}

export function motorSoftware(o: OpcionesMotor): Motor {
  return {
    nombre: `software/${o.agente.nombre}`,
    async corre({ tarea, dir, medidor }) {
      const tipo = tipoDeTarea(tarea.task_id);
      if (!tipo) throw new Error(`tarea sin tipo conocido: ${tarea.task_id}`);
      const c = esquemaContexto.parse(tarea.contexto);
      if (tipo === 'integrar') return integra(o, tarea, c, dir);
      const arbol = arbolDe(o.arboles, tarea);
      if (abreArbol(o.repo, arbol, c.base).nuevo) juntaParches(arbol, parchesDe(c, o.volumen));
      const modelo = o.modelo(c.clase);
      const base = { esquema: ESQUEMA_SALIDA_JSON as unknown as Record<string, unknown>, modelo, presupuestoUsd: o.presupuestoLlamadaUsd ?? PRESUPUESTO_LLAMADA_DEFAULT, dir: arbol };
      let llamadas = 0;
      const anota = (r: RespuestaAgente) => {
        llamadas += 1;
        medidor.anota({ clase: c.clase, modelo, uso: r.uso ? { entrada: r.uso.entrada, salida: r.uso.salida } : null, costoUsd: r.uso ? o.costea(c.clase, r.uso) : null, costoProveedorUsd: r.costoProveedorUsd });
      };
      const completo = encargo(tarea, c, arbol, o);
      let r: RespuestaAgente;
      if (o.retomar ?? true) {
        const retomar = tarea.intento > 1 && tarea.observaciones.length > 0;
        r = await llamaRetomando(o.agente, { ...base, clave: `${tarea.inquilino}/${tarea.task_id}`, encargo: { completo, seguimiento: seguimiento(tarea) }, retomar }, { antes: () => medidor.antes(), cadaLlamada: anota });
      } else {
        medidor.antes();
        r = await o.agente.corre({ ...base, prompt: completo });
        anota(r);
      }
      if (!r.ok) throw errorDe(r);
      const afirma = esquemaSalida.safeParse(r.salida);
      if (!afirma.success) throw new Error(`la salida del agente no tiene forma: ${afirma.error.issues[0]?.message ?? ''}`);
      // Pedir una persona no es un intento fallido: escala, y nadie lo rodea en el intento siguiente. Lo que afirmó queda.
      if (afirma.data.necesita_persona) {
        writeFileSync(join(dir, 'resumen.json'), `${JSON.stringify(afirma.data, null, 1)}\n`);
        throw new Error(`el Ejecutor pide una persona: ${afirma.data.por_que_persona.trim() || 'sin decir por qué'}`);
      }
      escribePaquete(dir, c.base, parcheDe(arbol, c.base), afirma.data);
      return {
        artefactos: { tipo, clase: c.clase, modelo, turnos: r.turnos, costoProveedorUsd: r.costoProveedorUsd, retomada: r.retomada, llamadas, archivos: afirma.data.archivos.length },
        notas: `implementar con ${modelo}${r.retomada ? ', retomando la conversación' : ''}`,
      };
    },
  };
}
