/**
 * Casos de uso VIVOS por inquilino, con el esquema del analista de producto (`.claude/skills/analista-producto/
 * esquema.md`): dolor citado D-nn → caso de uso CU-nn (quién, momento, intenta, impide, cuesta, dolores).
 *
 * Deterministas: mismo expediente y mismas reuniones → mismos casos. Se rehacen tras cada respuesta, y una respuesta
 * sin dolor no los mueve. El dolor lo detecta el asesor de ventas (su léxico es-MX), sobre las reuniones y sobre cada
 * respuesta de un campo con `dolor`, tratada como un segmento del lado del cliente. Nada se inventa: cada caso cita.
 *
 * El verificador del analista (`scripts/analista-producto/verifica-evidencia.mjs`) se INYECTA y se corre tal cual,
 * con un `repo` que sirve las fuentes del expediente: su comprobación de citas exige que el literal esté en la fuente.
 */
import { analizarReunion, playbookPorTipo } from '../../../asesor-ventas/dist/index.js';
import { CAMPOS } from '../expediente/campos.js';
import { lee, type Expediente } from '../expediente/expediente.js';
import { huella } from '../comun/huella.js';
import type { InsightCitado } from '../hechos/piezas.js';

export interface Dolor {
  readonly id: string;
  readonly cita: string;
  readonly ruta: string;
  readonly quien: string;
  readonly momento: string;
  readonly categoria: string;
}

export interface CasoDeUso {
  readonly id: string;
  readonly categoria: string;
  readonly quien: string;
  readonly momento: string;
  readonly intenta: string;
  readonly impide: string;
  readonly cuesta: string;
  readonly dolores: readonly string[];
}

export interface CasosDelInquilino {
  readonly inquilino: string;
  readonly dolores: readonly Dolor[];
  readonly casos: readonly CasoDeUso[];
  /** Lo que el verificador del analista necesita leer: ruta → texto. Vive en la máquina (C4). */
  readonly textos: Readonly<Record<string, string>>;
  readonly huella: string;
}

const dos = (n: number) => String(n).padStart(2, '0');

/** Los dolores de las respuestas: cada respuesta de un campo con `dolor`, analizada como un segmento del cliente. */
function doloresDeRespuestas(e: Expediente): Omit<Dolor, 'id'>[] {
  const salida: Omit<Dolor, 'id'>[] = [];
  for (const c of CAMPOS.filter((x) => x.dolor)) {
    const d = e.datos[c.id];
    if (!d || d.estado !== 'presente' || d.procedencia.tipo !== 'respuesta') continue;
    const reunion = { id: `resp-${c.id}`, titulo: c.id, cuenta: e.cliente.nombre, tipoReunion: 'discovery' as const, asesor: 'entrevista', fecha: d.procedencia.cuando, participantes: [{ nombre: 'quien decide', rol: 'dueño', lado: 'cliente' as const }] };
    const t = { id: `t-${c.id}`, reunionId: reunion.id, motor: 'entrevista', segmentos: [{ inicioS: 0, finS: 1, hablante: 'quien decide', texto: d.texto, confianza: 1 }] };
    const a = analizarReunion(reunion, t, playbookPorTipo('discovery'));
    if (a.insights.some((i) => i.categoria === 'pain')) {
      salida.push({ cita: d.texto, ruta: `entrevista:${d.procedencia.taskId}/${c.id}`, quien: `quien decide en ${e.cliente.nombre}`, momento: `al contestar «${d.procedencia.pregunta}»`, categoria: 'operación' });
    }
  }
  return salida;
}

/**
 * Los dolores de las reuniones: solo los `pain` del asesor, con el segmento que los dice. El «quién» es el SEGMENTO
 * (p. ej. «Cafeterías de especialidad»), nunca el nombre de la persona: el caso viaja a la estrategia (C4).
 */
function doloresDeReuniones(insights: readonly InsightCitado[], cuentaDe: (reunion: string) => ContextoDeReunion): Omit<Dolor, 'id'>[] {
  return insights.filter((i) => i.categoria === 'pain').map((i) => {
    const r = cuentaDe(i.reunion);
    return { cita: i.cita, ruta: i.hecho.fuente.ruta, quien: r.quien, momento: `en una reunión de ${r.tipo} del ${r.fecha}`, categoria: 'cliente' };
  });
}

/** Lo que el inventario sabe de una reunión: a qué segmento pertenece la cuenta, de qué tipo fue y cuándo. */
export interface ContextoDeReunion { readonly quien: string; readonly tipo: string; readonly fecha: string }

export function casosDeUso(e: Expediente, insights: readonly InsightCitado[], cuentaDe: (reunion: string) => ContextoDeReunion): CasosDelInquilino {
  const crudos = [...doloresDeReuniones(insights, cuentaDe), ...doloresDeRespuestas(e)];
  const dolores: Dolor[] = crudos.map((d, i) => ({ ...d, id: `D-${dos(i + 1)}` }));
  const intenta = lee<string>(e, 'negocio.solucion');
  const costo = lee<string>(e, 'negocio.costo');
  const porQuien = new Map<string, Dolor[]>();
  for (const d of dolores) porQuien.set(d.quien, [...(porQuien.get(d.quien) ?? []), d]);
  const casos: CasoDeUso[] = [...porQuien.values()].map((ds, i) => ({
    id: `CU-${dos(i + 1)}`,
    categoria: ds[0]!.categoria,
    quien: ds[0]!.quien,
    momento: ds[0]!.momento,
    intenta: intenta ? `recibir lo que ${e.cliente.nombre} resuelve: ${intenta}` : 'no medido: falta «negocio.solucion» en el expediente',
    impide: ds.map((d) => `«${d.cita}»`).join(' · '),
    cuesta: ds.some((d) => d.categoria === 'operación') && costo ? costo : 'no medido',
    dolores: ds.map((d) => d.id),
  }));
  const textos = Object.fromEntries(dolores.map((d) => [d.ruta, d.cita]));
  return { inquilino: e.inquilino, dolores, casos, textos, huella: huella({ dolores, casos }) };
}

/** Lo que cambió entre dos corridas: casos nuevos, idos y movidos (por su contenido, no por su id). */
export function diferencia(antes: CasosDelInquilino, despues: CasosDelInquilino): { nuevos: string[]; idos: string[]; iguales: boolean } {
  const clave = (c: CasoDeUso) => `${c.quien}|${c.impide}`;
  const a = new Set(antes.casos.map(clave));
  const d = new Set(despues.casos.map(clave));
  return { nuevos: [...d].filter((x) => !a.has(x)), idos: [...a].filter((x) => !d.has(x)), iguales: antes.huella === despues.huella };
}

/** El verificador del analista, inyectado: `verifica(corrida, repo)` de `verifica-evidencia.mjs`. */
export type VerificadorDelAnalista = (corrida: unknown, repo: unknown) => { fallos: readonly { codigo: string; detalle: string }[] };

/** Los códigos del verificador que aplican a los casos de un cliente. Los demás son del portafolio del repo. */
export const CODIGOS_QUE_APLICAN = ['E-ESQUEMA', 'E-CITA', 'E-GRADO', 'E-HUERFANO', 'E-COBERTURA'] as const;

export function verificaCasos(c: CasosDelInquilino, verifica: VerificadorDelAnalista): { fallos: { codigo: string; detalle: string }[]; aplicados: readonly string[] } {
  const activo = `CLI-${c.inquilino}`;
  const analisis = {
    version: 1, fecha: '2026-11-29', commit: c.huella, estado: 'completed', peticion: { texto: 'casos de uso del cliente', hipotesis: [] },
    inventario: { archivo: 'expediente', activos: 1 }, importancia_usuario: null,
    cobertura: [{ activo, estado: c.dolores.length ? 'con-dolores' : 'no-mirado', hallazgos: c.dolores.map((d) => d.id), evidencia: [], motivo: null }],
    hallazgos: c.dolores.map((d) => ({ id: d.id, titulo: d.cita.slice(0, 80), de_quien: 'usuario', categoria: d.categoria, activos: [activo], grado: 'declarada', evidencia: [{ tipo: 'archivo', ruta: d.ruta, cita: d.cita }], sin_caso: null })),
    hipotesis: [], cifras: [], casos: c.casos, candidatos: [], ranking: [], borrador: [], preguntas_al_laboratorio: [],
  };
  const repo = { existe: (r: string) => r in c.textos, lee: (r: string) => c.textos[r] ?? '', commit: () => null, pr: () => null, scripts: {}, inventario: [activo] };
  const corrida = { dir: 'expediente', analisis, lee: (rel: string) => (rel === 'INFORME.md' ? `Casos de ${c.inquilino}` : null) };
  const r = verifica(corrida, repo);
  return { fallos: r.fallos.filter((f) => (CODIGOS_QUE_APLICAN as readonly string[]).includes(f.codigo)), aplicados: CODIGOS_QUE_APLICAN };
}
