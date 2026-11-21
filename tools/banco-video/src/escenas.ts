/**
 * Las escenas y los motores de la prueba, validados enteros antes de aceptar uno (RF-1, RF-2, RF-5,
 * RF-6), y el orden de las tomas (RF-12).
 *
 * El orden: primero las 10 escenas horizontales y después las 3 verticales. RF-35 mide si se
 * completaron las 10 horizontales, así que si el tope llega, llega sobre las verticales. Dentro de
 * una escena van los tres motores antes de pasar a la siguiente; los dos abiertos alternan su orden
 * para que el último de una escena sea el primero de la siguiente: en un solo pod eso ahorra una
 * carga de pesos por escena y no cambia ninguna condición del clip.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { DURACION_S, FORMATOS, formato, idEscena, idMotor, type Formato, type Toma } from './tipos.js';

const declaracion = z.strictObject({
  personas_reales: z.literal(false),
  marcas: z.literal(false),
  lugares_identificables: z.literal(false),
  voces_de_terceros: z.literal(false),
  nota: z.string().min(1),
});

const escena = z.strictObject({
  id: idEscena,
  titulo: z.string().min(1),
  descripcion: z.string().min(1),
  inicio: z.string().min(1),
  prompt: z.string().min(1),
  vertical: z.boolean(),
  declaracion,
});
export type Escena = z.infer<typeof escena>;

const archivoEscenas = z.strictObject({
  _comentario: z.string().optional(),
  version: z.string().min(1),
  duracion_s: z.literal(DURACION_S),
  estilo_fotograma: z.string().min(1),
  escenas: z.array(escena).length(10, 'RF-1: un conjunto fijo de 10 escenas'),
}).superRefine((a, ctx) => {
  const ids = a.escenas.map((e) => e.id);
  if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', message: 'escenas repetidas' });
  const verticales = a.escenas.filter((e) => e.vertical).length;
  if (verticales !== 3) ctx.addIssue({ code: 'custom', message: `RF-5: 3 escenas verticales, hay ${verticales}` });
});
export type ArchivoEscenas = z.infer<typeof archivoEscenas>;

const licencia = z.looseObject({ nombre: z.string().min(1), url: z.url(), uso_comercial_bajo_10m: z.boolean().nullable() });
const motor = z.looseObject({
  id: idMotor,
  clase: z.enum(['abierto', 'referencia']),
  familia: z.string().min(1),
  nombre: z.string().min(1),
  licencia,
  acepta_fotograma: z.boolean(),
  resolucion_pedida: z.record(formato, z.tuple([z.number().int(), z.number().int()])),
  parametros: z.record(z.string(), z.unknown()),
});
export type DefMotor = z.infer<typeof motor>;

const archivoMotores = z.looseObject({
  version: z.string().min(1),
  gpu: z.looseObject({ nube: z.literal('SECURE'), tipo: z.string().min(1), memoria_gb: z.number().positive() }),
  motores: z.array(motor),
}).superRefine((a, ctx) => {
  const abiertos = a.motores.filter((m) => m.clase === 'abierto');
  const ref = a.motores.filter((m) => m.clase === 'referencia');
  if (abiertos.length !== 2 || ref.length !== 1) ctx.addIssue({ code: 'custom', message: 'la prueba es de dos motores abiertos y una referencia' });
  const familias = new Set(abiertos.map((m) => m.familia));
  if (ref[0] && familias.has(ref[0].familia)) ctx.addIssue({ code: 'custom', message: 'la referencia no puede ser de la familia de un motor abierto' });
  for (const m of abiertos) {
    if (m.licencia.uso_comercial_bajo_10m !== true) ctx.addIssue({ code: 'custom', message: `RF-6: ${m.id} sin licencia comercial verificada` });
  }
});
export type ArchivoMotores = z.infer<typeof archivoMotores>;

function leeJson<S extends z.ZodType>(ruta: string, esquema: S, que: string): z.output<S> {
  const r = esquema.safeParse(JSON.parse(readFileSync(ruta, 'utf8')));
  if (r.success) return r.data;
  const p = r.error.issues[0];
  throw new Error(`${que} inválido: ${p?.path.join('.') || 'raíz'}: ${p?.message ?? ''}`);
}

export const cargaEscenas = (ruta: string): ArchivoEscenas => leeJson(ruta, archivoEscenas, 'escenas');
export const cargaMotores = (ruta: string): ArchivoMotores => leeJson(ruta, archivoMotores, 'motores');

/** Las tomas en el orden de RF-12: 13 escenas-formato por 3 motores = 39. */
export function tomas(esc: ArchivoEscenas, mot: ArchivoMotores): Toma[] {
  const abiertos = mot.motores.filter((m) => m.clase === 'abierto').map((m) => m.id);
  const ref = mot.motores.find((m) => m.clase === 'referencia')!.id;
  const pares: { escena: string; formato: Formato }[] = [
    ...esc.escenas.map((e) => ({ escena: e.id, formato: 'h' as const })),
    ...esc.escenas.filter((e) => e.vertical).map((e) => ({ escena: e.id, formato: 'v' as const })),
  ];
  return pares.flatMap((p, i) => {
    const orden = i % 2 === 0 ? abiertos : [...abiertos].reverse();
    return [...orden, ref].map((motor) => ({ escena: p.escena, formato: p.formato, motor }));
  });
}

/** Lo que se pide para el fotograma clave de una escena: determinista, sale de la escena aprobada. */
export function promptFotograma(esc: ArchivoEscenas, id: string): string {
  const e = esc.escenas.find((x) => x.id === id);
  if (!e) throw new Error(`escena desconocida: ${id}`);
  return `${e.inicio} ${esc.estilo_fotograma}`;
}

/** Los 13 fotogramas que hacen falta: los 10 horizontales y los 3 verticales. */
export function fotogramasPedidos(esc: ArchivoEscenas): { escena: string; formato: Formato; ancho: number; alto: number; prompt: string }[] {
  const uno = (e: Escena, f: Formato) => ({ escena: e.id, formato: f, ...FORMATOS[f], prompt: promptFotograma(esc, e.id) });
  return [...esc.escenas.map((e) => uno(e, 'h')), ...esc.escenas.filter((e) => e.vertical).map((e) => uno(e, 'v'))];
}

export const huellaTexto = (texto: string) => `sha256:${createHash('sha256').update(texto).digest('hex')}`;
