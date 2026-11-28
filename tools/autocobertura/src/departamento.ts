/**
 * El departamento de cobertura, visto desde el Orquestador: sin modelo, en un paso. Lee los módulos
 * pedidos del repo, separa los elegibles de los que piden dobles (y dice por qué), deja el encargo en
 * el expediente y reparte una tarea por módulo.
 *
 * Los módulos salen del repo que inyecta el proyecto, nunca de quien pide: una ruta con `..` o
 * absoluta no existe.
 */
import { existsSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { z } from 'zod';
import type { Departamento, PasoDepartamento, TareaNueva } from '../../trio/dist/index.js';
import { analiza, rutaValida, sha256, type Modulo } from './andamio.js';
import { esquemaUmbral, UMBRAL_DEFAULT, type Expediente, type Umbral } from './expediente.js';

export const DEPARTAMENTO = 'autocobertura';

const esquemaEntrada = z.looseObject({
  modulos: z.array(z.string().max(300)).min(1).max(50),
  umbral: esquemaUmbral.partial().optional(),
  intentos_max: z.number().int().min(1).max(5).optional(),
});

export interface OpcionesDepartamento {
  /** Raíz del repo de donde se leen los módulos. */
  readonly repo: string;
  readonly expediente: Expediente;
  readonly umbral?: Umbral;
}

export const idDeTarea = (ruta: string): string => `cob-${basename(ruta, extname(ruta)).replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 40)}-${sha256(ruta).slice(0, 8)}`;

function criterios(m: Modulo, u: Umbral): string[] {
  return [
    `${m.prueba} corre en verde con node --test, en encierro (sin disco, sin procesos) y con cobertura`,
    `cubre al menos ${u.lineas} % de las líneas y ${u.funciones} % de las funciones de ${m.ruta}`,
    `${m.ruta} queda byte a byte igual: se prueba lo que el módulo hace, no se arregla el módulo`,
    'sin skip, todo ni only; sin red, disco, procesos ni variables de entorno; toda prueba afirma algo',
  ];
}

function leeModulo(repo: string, ruta: string): Modulo | string {
  if (!rutaValida(ruta)) return `${ruta}: ruta inválida (relativa al repo, sin «..», .ts/.mts/.js/.mjs)`;
  const absoluta = join(repo, ruta);
  if (!existsSync(absoluta)) return `${ruta}: no existe en el repo`;
  const m = analiza(ruta, readFileSync(absoluta, 'utf8'));
  return m.elegible ? m : `${ruta}: ${m.motivo ?? 'no elegible'}`;
}

export function departamentoAutocobertura(o: OpcionesDepartamento): Departamento {
  return {
    nombre: DEPARTAMENTO,
    async avanza(s, crudo): Promise<PasoDepartamento> {
      const r = esquemaEntrada.safeParse(crudo);
      if (!r.success) return { tipo: 'rechazo', motivo: `entrada inválida: ${r.error.issues[0]?.message ?? 'sin detalle'}` };
      const umbral: Umbral = { ...UMBRAL_DEFAULT, ...o.umbral, ...r.data.umbral };
      const leidos = [...new Set(r.data.modulos)].map((ruta) => leeModulo(o.repo, ruta));
      const omitidos = leidos.filter((x): x is string => typeof x === 'string');
      const elegibles = leidos.filter((x): x is Modulo => typeof x !== 'string');
      if (!elegibles.length) return { tipo: 'rechazo', motivo: `ningún módulo elegible. ${omitidos.join(' · ')}` };
      const tareas: TareaNueva[] = elegibles.map((m) => {
        const task_id = idDeTarea(m.ruta);
        o.expediente.guarda(s.inquilino, task_id, { ruta: m.ruta, prueba: m.prueba, importa: m.importa, sha256: m.sha256, umbral });
        return {
          task_id,
          objetivo: `Escribir pruebas unitarias para ${m.ruta}`,
          criterios_aceptacion: criterios(m, umbral),
          contexto: { ruta: m.ruta, prueba: m.prueba, importa: m.importa, fuente: m.fuente, exportaciones: [...m.exportaciones] },
          limites: { intentos_max: r.data.intentos_max ?? 3 },
          clasificacion: { eje_dei: 'desarrollo', vendible: false },
        };
      });
      return { tipo: 'tareas', fase: 'en_trio', datos: { omitidos, umbral }, tareas };
    },
  };
}
