/**
 * «Reescribir con IA» en el laboratorio. La galería no tiene la llave del modelo y no la tendrá: le pide al trío, por el
 * camino de siempre, una página del mismo negocio, nicho, etapa y diseño. El Orquestador propone el mapa; aquí se acota
 * a ese nicho con «quita …» y se dice «sí». El Ejecutor redacta con su llave y su tope de gasto, el Supervisor la juzga, y
 * de esa página se toman solo los textos libres de la sección pedida (`propuestaDeReescritura`). Nada se aplica aquí:
 * la propuesta espera a que una persona la acepte en el editor.
 *
 * Una página madre no se puede pedir sola (el mapa no se queda sin nichos): se genera con un nicho más, y se dice.
 * El pedido no se registra en el panel: no es una landing nueva, es material para reescribir una.
 */
import { join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { LibroDeGasto, resumen } from '../../trio/dist/index.js';
import type { ClienteA2A, VistaTarea } from '../../trio/dist/a2a/index.js';
import { Expediente, esquemaEspecificacion, type Especificacion, type Inquilino } from '../dist/index.js';
import { propuestaDeReescritura, type TrabajoReescritura } from '../dist/editor/index.js';
import { solicitudDe, type TareaVista } from '../evidencia/pide.ts';

export interface OpcionesReescritor {
  readonly cliente: ClienteA2A;
  readonly negocios: ReadonlyMap<string, Inquilino>;
  /** El volumen del trío, el expediente del Orquestador y el libro de gasto del Ejecutor. */
  readonly volumen: string;
  readonly expediente: string;
  readonly gasto: string;
  readonly autor: string;
  readonly reloj?: () => Date;
  /** Cada cuánto se pregunta al Orquestador, y cuánto se espera en total. */
  readonly cadaMs?: number;
  readonly limiteMs?: number;
}

export interface Reescritor {
  /** Empieza en segundo plano; uno nuevo reemplaza al anterior de esa landing. */
  pide(landing: string, bloque: number, version: number, spec: Especificacion): void;
  lee(landing: string): TrabajoReescritura | null;
  descarta(landing: string): void;
}

const EN_VUELO = new Set(['recibida', 'en_ejecucion', 'en_revision', 'rechazada']);
const espera = (ms: number) => new Promise((ok) => { setTimeout(ok, ms); });

interface Traza { fila: { resultado: { worktree: string; artefactos?: { redactor?: string } } | null } }

export function creaReescritor(o: OpcionesReescritor): Reescritor {
  /** El trabajo vigente de cada landing, con su número: uno reemplazado ya no escribe. */
  const trabajos = new Map<string, { readonly n: number; readonly t: TrabajoReescritura }>();
  const expediente = new Expediente(o.expediente);
  const reloj = o.reloj ?? (() => new Date());
  let contador = 0;

  /** Si el trabajo sigue siendo el vigente de esa landing, lo actualiza. Uno reemplazado ya no escribe. */
  const fija = (landing: string, n: number, cambio: Partial<TrabajoReescritura>) => {
    const vigente = trabajos.get(landing);
    if (vigente?.n === n) trabajos.set(landing, { n, t: { ...vigente.t, ...cambio } });
  };

  /** Responde al mapa hasta dejar solo el nicho de la página (o uno, si es la madre) y dice «sí». */
  async function acotaMapa(inq: string, v: VistaTarea, nicho: string | null): Promise<VistaTarea> {
    for (let i = 0; i < 12; i += 1) {
      const s = solicitudDe(v);
      if (s.fase !== 'espera_mapa') return v;
      const nichos = (s.vista_previa as { nichos?: { slug: string }[] } | null)?.nichos ?? [];
      const sobra = nichos.length > 1 ? nichos.find((x, k) => (nicho ? x.slug !== nicho : k > 0)) : undefined;
      const respuesta = sobra ? `quita ${sobra.slug}` : 'sí';
      v = await o.cliente.envia(inq, 'responde', { entrada: { respuesta } }, { taskId: v.id, contextId: v.contextId });
    }
    throw new Error('el mapa no se dejó acotar a esta página');
  }

  async function esperaTarea(inq: string, v: VistaTarea, spec: Especificacion): Promise<TareaVista> {
    const limite = Date.now() + (o.limiteMs ?? 600_000);
    for (;;) {
      const tareas = solicitudDe(await o.cliente.lee(inq, v.id)).tareas;
      const t = tareas.find((x) => {
        const p = expediente.leePedido(inq, x.task_id);
        return p?.nicho === spec.nicho && p.etapa === spec.etapa;
      });
      if (t && !EN_VUELO.has(t.estado)) return t;
      if (Date.now() > limite) throw new Error('el trío tardó más de lo esperado: pide otra vez');
      await espera(o.cadaMs ?? 2_000);
    }
  }

  async function corre(landing: string, n: number, bloque: number, spec: Especificacion): Promise<void> {
    const inq = spec.inquilino;
    const entrada = { madre: spec.nicho === null, diseno: spec.diseno, etapas: [spec.etapa], contextos: { [spec.etapa]: { tipo: 'declarado', etapa: spec.etapa, objeciones: [] } } };
    const pedido = await acotaMapa(inq, await o.cliente.envia(inq, 'pide', { departamento: 'landing', entrada }), spec.nicho);
    const s = solicitudDe(pedido);
    if (s.rechazo) throw new Error(s.rechazo);
    if (s.fase === 'espera_marca' || s.fase === 'espera_si_marca') throw new Error('la marca de este negocio no está confirmada: confírmala pidiendo una landing nueva');
    fija(landing, n, { estado: 'generando' });
    const t = await esperaTarea(inq, pedido, spec);
    fija(landing, n, { tarea: t.task_id });
    if (t.estado !== 'aprobada') throw new Error(`el trío no terminó la página (${t.estado}${t.motivo ? `: ${t.motivo}` : ''})`);
    const traza = (await o.cliente.envia(inq, 'traza', { task_id: t.task_id })).artefactos.traza as unknown as Traza;
    const archivo = traza.fila.resultado ? join(o.volumen, traza.fila.resultado.worktree, 'revision/especificacion.json') : null;
    if (!archivo || !existsSync(archivo)) throw new Error('la página del trío no dejó su especificación');
    const generada = esquemaEspecificacion.parse(JSON.parse(readFileSync(archivo, 'utf8')));
    const negocio = o.negocios.get(inq)!;
    const p = propuestaDeReescritura(spec, generada, bloque, { inquilino: negocio, autor: o.autor });
    if ('motivo' in p) throw new Error(p.motivo);
    const g = resumen(new LibroDeGasto(o.gasto).filas().filter((f) => f.task_id === t.task_id && f.inquilino === inq));
    fija(landing, n, { estado: 'lista', propuesta: p, redactor: traza.fila.resultado?.artefactos?.redactor ?? null, gasto: { llamadas: g.llamadas, usd: g.usd, sinCosto: g.filasSinCosto } });
  }

  return {
    pide(landing, bloque, version, spec) {
      const n = (contador += 1);
      trabajos.set(landing, { n, t: { bloque, version, estado: 'pidiendo', tarea: null, motivo: null, propuesta: null, redactor: null, gasto: null, desde: reloj().toISOString(), conMadre: spec.nicho === null } });
      corre(landing, n, bloque, spec).catch((e: unknown) => { fija(landing, n, { estado: 'fallo', motivo: e instanceof Error ? e.message : String(e) }); });
    },
    lee(landing) { return trabajos.get(landing)?.t ?? null; },
    descarta(landing) { trabajos.delete(landing); },
  };
}
