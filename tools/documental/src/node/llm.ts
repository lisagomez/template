/**
 * Cliente de OpenRouter con caché por huella, tope de gasto fail-closed y registro de cada llamada.
 * Lo que sale: el texto del encargo, de fuentes públicas y del guion, y las indicaciones de imagen. Nada personal.
 * La llave llega inyectada y nunca se imprime.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { exigeMargen, type Gasto } from '../gobierno.js';
import { huella } from './archivos.js';

export interface Precio { readonly entrada: number; readonly salida: number }

export interface ConfigLlm {
  readonly llave: string;
  readonly cache: string;
  readonly topeUsd: number;
  readonly gastos: Gasto[];
  readonly alGastar?: (g: Gasto) => Promise<void> | void;
  readonly base?: string;
  readonly fetch?: typeof fetch;
  readonly ahora?: () => string;
}

export interface PeticionTexto {
  readonly clase: string;
  readonly modelo: string;
  readonly precio: Precio;
  readonly sistema: string;
  readonly usuario: string | ReadonlyArray<Record<string, unknown>>;
  readonly maxTokens: number;
  readonly temperatura?: number;
  /**
   * Tokens de razonamiento permitidos (solo modelos de Anthropic). 0 = apagado. Medido el 2026-11-18: sin esto el modelo
   * razona cuando el prompt invita a pensar, y si el razonamiento agota max_tokens la respuesta llega vacía.
   */
  readonly razonamiento?: number;
  /**
   * Texto común a varias peticiones (por ejemplo, los hechos y el esqueleto que leen todos los capítulos). Va primero en el
   * mensaje y, en modelos de Anthropic, marcado para la caché del proveedor: releerlo cuesta 0,1× en vez de 1×.
   */
  readonly prefijo?: string;
}

export interface Respuesta { readonly texto: string; readonly costoUsd: number | null; readonly deCache: boolean; readonly imagenes: readonly string[] }

interface RespuestaApi {
  readonly usage?: { readonly cost?: number; readonly prompt_tokens?: number; readonly completion_tokens?: number; readonly prompt_tokens_details?: { readonly cached_tokens?: number; readonly cache_write_tokens?: number } };
  readonly error?: { readonly message?: string };
  readonly choices?: ReadonlyArray<{ readonly finish_reason?: string; readonly message?: { readonly content?: unknown; readonly images?: ReadonlyArray<{ readonly image_url?: { readonly url?: string } }> } }>;
}

function estimado(p: PeticionTexto): number {
  const entrada = (JSON.stringify(p.usuario).length + (p.prefijo?.length ?? 0) + p.sistema.length) / 3.2; // sin descontar la caché: estimar de más es fail-closed
  return (entrada * p.precio.entrada + p.maxTokens * p.precio.salida) / 1e6;
}

async function deCache(ruta: string): Promise<Respuesta | null> {
  try { return { ...(JSON.parse(await readFile(ruta, 'utf8')) as Respuesta), deCache: true }; } catch { return null; }
}

/** El mensaje del usuario: el prefijo común primero (con su marca de caché en Anthropic) y lo propio después. */
function contenidoDeUsuario(p: PeticionTexto): PeticionTexto['usuario'] {
  if (!p.prefijo) return p.usuario;
  if (!p.modelo.startsWith('anthropic/') && typeof p.usuario === 'string') return `${p.prefijo}\n\n${p.usuario}`;
  const resto = typeof p.usuario === 'string' ? [{ type: 'text', text: p.usuario }] : p.usuario;
  return [{ type: 'text', text: p.prefijo, ...(p.modelo.startsWith('anthropic/') ? { cache_control: { type: 'ephemeral' } } : {}) }, ...resto];
}

/** Una llamada de texto (o con imágenes de entrada). Misma petición, misma respuesta: la caché no vuelve a cobrar. */
export async function pide(c: ConfigLlm, p: PeticionTexto, extra: Record<string, unknown> = {}): Promise<Respuesta> {
  const base = {
    model: p.modelo, max_tokens: p.maxTokens, temperature: p.temperatura ?? 0.4, usage: { include: true },
    messages: [{ role: 'system', content: p.sistema }, { role: 'user', content: contenidoDeUsuario(p) }], ...extra,
  };
  const r0 = p.razonamiento ?? 0;
  const cuerpo = p.modelo.startsWith('anthropic/') ? { ...base, reasoning: r0 > 0 ? { max_tokens: r0 } : { enabled: false } } : base;
  // La llave de caché no incluye el razonamiento: la misma petición da el mismo resultado servido.
  const clave = huella(JSON.stringify(base)).slice(7, 39);
  const ruta = join(c.cache, `${p.clase}-${clave}.json`);
  const guardada = await deCache(ruta);
  if (guardada) {
    const g: Gasto = { clase: p.clase, modelo: p.modelo, costoUsd: 0, estimadoUsd: 0, cuando: (c.ahora ?? (() => new Date().toISOString()))(), deCacheUsd: guardada.costoUsd };
    c.gastos.push(g);
    await c.alGastar?.(g);
    return { ...guardada, costoUsd: 0 };
  }
  const est = estimado(p) + (extra.modalities ? 0.06 : 0);
  exigeMargen(c.gastos, c.topeUsd, est);
  const r = await (c.fetch ?? fetch)(`${c.base ?? 'https://openrouter.ai/api/v1'}/chat/completions`, {
    method: 'POST',
    headers: { authorization: `Bearer ${c.llave}`, 'content-type': 'application/json', 'x-title': 'estudio-documental' },
    body: JSON.stringify(cuerpo),
  });
  const json = (await r.json()) as RespuestaApi;
  const costo = typeof json.usage?.cost === 'number' ? json.usage.cost : null;
  const det = json.usage?.prompt_tokens_details;
  const tokens = json.usage?.prompt_tokens !== undefined ? { entrada: json.usage.prompt_tokens, salida: json.usage.completion_tokens ?? 0, ...(det?.cached_tokens !== undefined ? { cacheLeidos: det.cached_tokens } : {}), ...(det?.cache_write_tokens !== undefined ? { cacheEscritos: det.cache_write_tokens } : {}) } : {};
  const g: Gasto = { clase: p.clase, modelo: p.modelo, costoUsd: costo, estimadoUsd: est, cuando: (c.ahora ?? (() => new Date().toISOString()))(), ...tokens };
  c.gastos.push(g);
  await c.alGastar?.(g);
  if (!r.ok) throw new Error(`OpenRouter ${r.status}: ${String(json.error?.message ?? '').slice(0, 300)}`);
  const eleccion = json.choices?.[0];
  const msg = eleccion?.message ?? {};
  const imagenes = (msg.images ?? []).map((i) => i.image_url?.url ?? '').filter(Boolean);
  const texto = typeof msg.content === 'string' ? msg.content : Array.isArray(msg.content) ? msg.content.map((x: { text?: string }) => x.text ?? '').join('') : '';
  // Una respuesta cortada o vacía no se guarda: la siguiente vez se vuelve a pedir, y el motivo queda dicho.
  if (eleccion?.finish_reason === 'length') {
    await mkdir(c.cache, { recursive: true });
    await writeFile(join(c.cache, `${p.clase}-${clave}.cortada.txt`), texto);
    throw new Error(`la respuesta de ${p.clase} se cortó en max_tokens (${p.maxTokens}): hay que pedir menos`);
  }
  if (!texto.trim() && imagenes.length === 0) throw new Error(`respuesta vacía de ${p.clase} (finish_reason: ${eleccion?.finish_reason ?? 'ninguno'})`);
  const res: Respuesta = { texto, costoUsd: costo, deCache: false, imagenes };
  await mkdir(c.cache, { recursive: true });
  await writeFile(ruta, JSON.stringify(res));
  return res;
}

/** Extrae el primer objeto JSON de una respuesta (admite bloque ```json). */
export function jsonDe<T>(texto: string): T {
  const bloque = texto.match(/```(?:json)?\s*([\s\S]*?)```/);
  const crudo = bloque ? bloque[1]! : texto;
  const a = crudo.indexOf('{'), b = crudo.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('la respuesta no trae un objeto JSON');
  return JSON.parse(crudo.slice(a, b + 1)) as T;
}
