/**
 * Las estaciones 1 y 2 de la lámina (spec 016, RF-73 a RF-75): los hechos y el guion.
 *
 * - **Hechos**: solo lo que dicen la versión aprobada de la página (cada texto por su ruta, y la acción) y lo confirmado
 *   del brief. Nada más entra: es la única fuente de lo que la voz puede decir.
 * - **Guion**: las frases que dice la voz, cada una con los hechos que la respaldan y, si sale texto en pantalla, la
 *   ruta de un texto de la versión que esa frase cita. Con su tratamiento (idea, motivo e ideas descartadas, RF-51).
 *
 * `revisaGuion` es la parte del respaldo que se comprueba sin modelo: que cada hecho citado exista, que en pantalla solo
 * salgan textos de la versión, que toda cifra esté en un hecho que la frase cita y que lo que el filtro de la marca marca
 * como promesa (garantía, plazo, comparativo…) también. Lo que no se puede comprobar así lo mira el crítico.
 */
import { z } from 'zod';

export interface Hecho {
  /** `v:<ruta>` para un texto de la versión, `v:accion` para la acción, `v:marca` para su nombre y `b:<id>` para el brief. */
  readonly id: string;
  readonly texto: string;
  readonly fuente: 'version' | 'brief';
}

export interface FuentesDeHechos {
  /** El nombre de la marca: puede llevar cifra («Turno 25») y la voz lo dice. */
  readonly marca?: string;
  /** Los textos de la versión aprobada, por su ruta. */
  readonly textos: ReadonlyMap<string, string>;
  readonly accion: string;
  /** Lo confirmado del brief (lo POR CONFIRMAR no llega aquí). */
  readonly brief?: readonly { readonly id: string; readonly texto: string }[];
}

export const ACCION = 'v:accion';
export const MARCA = 'v:marca';

export function hechosDe(f: FuentesDeHechos): Hecho[] {
  const hechos: Hecho[] = [...f.textos].filter(([, t]) => t.trim()).map(([ruta, texto]) => ({ id: `v:${ruta}`, texto: texto.trim(), fuente: 'version' as const }));
  hechos.push({ id: ACCION, texto: f.accion.trim(), fuente: 'version' });
  if (f.marca?.trim()) hechos.push({ id: MARCA, texto: f.marca.trim(), fuente: 'version' });
  for (const b of f.brief ?? []) if (b.texto.trim()) hechos.push({ id: `b:${b.id}`, texto: b.texto.trim(), fuente: 'brief' });
  return hechos;
}

export const MAX_FRASES = 8;

export const esquemaFrase = z.strictObject({
  /** Lo que dice la voz. */
  texto: z.string().trim().min(2).max(200),
  hechos: z.array(z.string().regex(/^[vb]:[\w.:-]{1,120}$/)).min(1).max(4),
  /** La ruta de un texto de la versión que sale en pantalla mientras se dice, o `null` (solo imagen, logo o acción). */
  pantalla: z.string().min(1).max(120).nullable(),
});
export type Frase = z.output<typeof esquemaFrase>;

export const esquemaTratamiento = z.strictObject({
  idea: z.string().trim().min(10).max(600),
  motivo: z.string().trim().min(3).max(200),
  descartadas: z.array(z.strictObject({ idea: z.string().trim().min(3).max(300), motivo: z.string().trim().min(3).max(300) })).max(5),
});
export type Tratamiento = z.output<typeof esquemaTratamiento>;

export const esquemaGuion = z.strictObject({
  version: z.literal(1),
  tratamiento: esquemaTratamiento,
  frases: z.array(esquemaFrase).min(2).max(MAX_FRASES),
});
export type Guion = z.output<typeof esquemaGuion>;

/** Lo que el filtro de la marca encuentra en un texto (lo inyecta quien llama: `revisaLibre` de las landings). */
export interface Marcado { readonly tipo: string; readonly fragmento: string }
export type RevisaTexto = (texto: string) => readonly Marcado[];

export interface Observacion { readonly frase: number | null; readonly regla: string; readonly detalle: string }

const normal = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
/** Las cifras de un texto, sin separadores de miles: «1,500 clientes y 30 %» → 1500, 30. */
const cifrasDe = (s: string): string[] => [...s.matchAll(/\d[\d.,]*/g)].map((m) => m[0].replace(/[.,](?=\d{3}\b)/g, '').replace(/[.,]$/, ''));

export function revisaGuion(g: Guion, hechos: readonly Hecho[], revisa: RevisaTexto = () => []): Observacion[] {
  const porId = new Map(hechos.map((h) => [h.id, h]));
  const obs: Observacion[] = [];
  g.frases.forEach((f, i) => {
    const n = i + 1;
    const citados = f.hechos.map((id) => porId.get(id)).filter((h): h is Hecho => h !== undefined);
    for (const id of f.hechos) if (!porId.has(id)) obs.push({ frase: n, regla: 'respaldo', detalle: `la frase ${n} cita un hecho que no existe: ${id}` });
    if (f.pantalla !== null && !f.hechos.includes(`v:${f.pantalla}`)) {
      obs.push({ frase: n, regla: 'solo-textos-de-la-version', detalle: `en pantalla solo sale un texto de la versión que la frase ${n} cita; «${f.pantalla}» no lo cita` });
    }
    const respaldo = normal(citados.map((h) => h.texto).join(' \n '));
    const cifrasRespaldo = new Set(cifrasDe(respaldo));
    for (const c of cifrasDe(f.texto)) if (!cifrasRespaldo.has(c)) obs.push({ frase: n, regla: 'respaldo', detalle: `la frase ${n} dice «${c}» y ningún hecho que cita lo dice` });
    for (const m of revisa(f.texto)) {
      if (m.tipo === 'prohibido') obs.push({ frase: n, regla: 'lo-prohibido', detalle: `la frase ${n} dice «${m.fragmento}», que la marca no usa` });
      else if (m.tipo !== 'cifra' && !respaldo.includes(normal(m.fragmento))) obs.push({ frase: n, regla: 'respaldo', detalle: `la frase ${n} dice «${m.fragmento}» (${m.tipo}) y ningún hecho que cita lo respalda` });
    }
  });
  return obs;
}

/**
 * El guion sin modelo: la voz lee lo que la página ya dice (el titular, su apoyo y la acción). Sirve para las pruebas,
 * para cuando no hay saldo y como piso: nunca dice nada que la página no diga.
 */
export function guionDePlantilla(hechos: readonly Hecho[]): Guion {
  const de = (patron: RegExp) => hechos.find((h) => h.fuente === 'version' && patron.test(h.id));
  const titular = de(/^v:bloques\.0\.titular$/) ?? de(/titular$/);
  const apoyo = de(/^v:bloques\.0\.(bajada|apoyo|subtitulo)$/) ?? de(/(bajada|apoyo|subtitulo)$/);
  const accion = hechos.find((h) => h.id === ACCION);
  if (!titular || !accion) throw new Error('la versión no tiene titular o acción: no hay de qué hacer el guion');
  const ruta = (h: Hecho) => h.id.slice(2);
  const frases: Frase[] = [{ texto: titular.texto, hechos: [titular.id], pantalla: ruta(titular) }];
  if (apoyo) frases.push({ texto: apoyo.texto, hechos: [apoyo.id], pantalla: ruta(apoyo) });
  frases.push({ texto: accion.texto, hechos: [accion.id], pantalla: null });
  return esquemaGuion.parse({
    version: 1,
    tratamiento: { idea: 'La voz lee lo que la página ya dice: el titular, su apoyo y la acción, una escena por frase.', motivo: 'la página tal cual', descartadas: [] },
    frases,
  });
}
