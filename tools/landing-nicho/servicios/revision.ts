/**
 * La revisión del editor en el laboratorio: el paquete exacto de una versión (el mismo render que se publicaría, sin
 * marcas de lienzo) se escribe en su propio volumen y lo juzga el mismo Supervisor que el del trío: las mismas reglas,
 * los mismos 27 chequeos y el navegador real. Su expediente es aparte del del Orquestador: revisar desde el editor no
 * toca las tareas del trío.
 *
 * Una revisión a la vez: Chromium es uno y la medición pesa.
 */
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { cargaReglas, creaSupervisor, huellaDe } from '../../trio/dist/index.js';
import { CHEQUEOS, EXIGIDAS, Expediente, creaReferencia, escribePaquete, leeRecursos, renderiza, type Especificacion, type Inquilino, type Medir } from '../dist/index.js';
import { ubicaHallazgos, type Revision } from '../dist/editor/index.js';
import type { PuertoAlmacen } from '../dist/almacen/index.js';
import { REGLAS } from './comun.ts';
import { recursosDe } from './recursos.ts';

export interface OpcionesRevisor {
  readonly repo: string;
  /** Dónde viven los paquetes revisados y su expediente: `<datos>/revisiones`. */
  readonly carpeta: string;
  readonly negocios: ReadonlyMap<string, Inquilino>;
  readonly medir: Medir;
  /** De donde salen las imágenes del negocio. Sin él, una página con imágenes no se puede revisar (falta la imagen). */
  readonly almacen?: PuertoAlmacen;
  readonly reglas?: string;
  readonly reloj?: () => Date;
}

export interface Revisor {
  revisa(landing: string, version: number, spec: Especificacion): Promise<Revision>;
  /** La huella del paquete revisado de esa versión, leída otra vez del disco; `null` si no se ha revisado. */
  huella(inquilino: string, landing: string, version: number): string | null;
}

/** La familia de cada regla, de su descripción («Claims: …» → «Claims»). */
function familias(reglas: ReturnType<typeof cargaReglas>): Map<string, string> {
  const r = reglas.get('landing');
  return new Map((r?.gates ?? []).map((g) => [g.regla, (g.descripcion ?? g.regla).split(':')[0]!.trim()]));
}

export function creaRevisor(o: OpcionesRevisor): Revisor {
  const reglas = cargaReglas(o.reglas ?? REGLAS, { chequeos: new Set(Object.keys(CHEQUEOS)), exigidas: EXIGIDAS });
  const volumen = join(o.carpeta, 'volumen');
  const expediente = new Expediente(join(o.carpeta, 'expediente'));
  const supervisor = creaSupervisor({ reglas, chequeos: CHEQUEOS, volumen, referencia: creaReferencia({ inquilinos: o.negocios, expediente, medir: o.medir }) });
  const deFamilia = familias(reglas);
  const reloj = o.reloj ?? (() => new Date());
  let cola: Promise<unknown> = Promise.resolve();

  async function juzga(landing: string, version: number, spec: Especificacion): Promise<Revision> {
    const rel = `${spec.inquilino}/${landing}/v${version}`;
    const dir = join(volumen, rel);
    rmSync(dir, { recursive: true, force: true });
    escribePaquete(dir, renderiza(spec, o.almacen ? await recursosDe(spec, o.repo, o.almacen) : leeRecursos(spec, o.repo)));
    const taskId = `editor-${landing}-v${version}`;
    const hermanas = spec.etapa === 'decide' ? [] : (o.negocios.get(spec.inquilino)?.nichos ?? []).filter((n) => n.slug !== spec.nicho).map((n) => n.slug);
    expediente.guardaMarca(spec.inquilino, spec.marca);
    expediente.guardaPedido(spec.inquilino, taskId, { pagina: spec.pagina, nicho: spec.nicho, etapa: spec.etapa, diseno: spec.diseno, anuncio: null, hermanas });
    const v = await supervisor.juzga({ task_id: taskId, departamento: 'landing', inquilino: spec.inquilino, worktree: rel, artefactos: { aprobado: true } });
    return {
      version, huella: v.huella ?? null, reglasHuella: v.reglas_huella ?? null, veredicto: v.veredicto, gates: v.gates.length,
      pasados: v.gates.filter((g) => g.estado === 'paso').length, hallazgos: ubicaHallazgos(spec, v.hallazgos, deFamilia), cuando: reloj().toISOString(),
    };
  }

  return {
    huella(inquilino, landing, version) {
      const dir = join(volumen, inquilino, landing, `v${version}`);
      return existsSync(dir) ? huellaDe(dir) : null;
    },
    revisa(landing, version, spec) {
      const paso = cola.then(() => juzga(landing, version, spec));
      cola = paso.catch(() => undefined);
      return paso;
    },
  };
}
