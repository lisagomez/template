/**
 * PRP-026, fase 1: la única puerta de Growth NOVA hacia Meta. `fetch` nativo e inyectado, sin SDK.
 *
 * - **Solo lectura.** GET, y solo a la lista cerrada de `consultas.ts`, con `fields` y parámetros de esa lista. Lo
 *   demás se rechaza antes de abrir conexión.
 * - **Hosts cerrados.** `https://graph.facebook.com` y, para el simulado, `http://127.0.0.1:<puerto>`. Una respuesta
 *   3xx se rechaza: no se sigue ninguna redirección. La página siguiente no se pide con la URL que manda Meta (lleva el
 *   token en su ejemplo): se comprueba que su host y su ruta sean los de la petición y se pide de nuevo con el cursor.
 * - **El token no sale.** Va en la cabecera, nunca en la URL; cada llamada lleva `appsecret_proof`. Los errores dicen el
 *   estado HTTP y los códigos de Meta, nunca su mensaje (puede repetir un nombre de campaña: O1).
 * - **Límites.** Un bloqueo más largo que la espera máxima no se espera: se devuelve con su espera. Un token inválido
 *   termina en «reconectar», nunca en un reintento.
 */
import { createHmac } from 'node:crypto';
import { z } from 'zod';
import { CUENTAS, FIELDS_PERMITIDOS, HOST_META, PARAMETROS_PERMITIDOS, PERMISOS, rutaPermitida, VERSION_API, type PeticionDeMeta } from './consultas.js';

export type Fetch = (url: URL, init: RequestInit) => Promise<Response>;

/** El token y el secreto de la app. Viven en memoria lo que dura el comando; los lee `secretos.ts` de archivos 600. */
export interface CredencialesMeta {
  readonly token: string;
  readonly secretoApp: string;
}

export class FueraDeMeta extends Error {
  constructor(donde: string) {
    super(`Meta solo se alcanza en ${HOST_META} (o en 127.0.0.1, el simulado): ${donde} se rechaza sin abrir conexión.`);
    this.name = 'FueraDeMeta';
  }
}

export class NoEsLectura extends Error {
  constructor(que: string) {
    super(`La conexión con Meta es de solo lectura y de lista cerrada (PRP-026): ${que} se rechaza sin salir.`);
    this.name = 'NoEsLectura';
  }
}

export class PaginaFuera extends Error {
  constructor(que: string) {
    super(`La página siguiente de Meta ${que}: no se pide.`);
    this.name = 'PaginaFuera';
  }
}

export type ClaseDeError = 'token' | 'limite' | 'demasiado' | 'temporal' | 'permiso' | 'consulta' | 'redireccion' | 'respuesta' | 'otro';

/** Un error de Meta: estado y códigos, sin el mensaje. `clase` dice qué hacer: reconectar, esperar, corregir la consulta… */
export class ErrorDeMeta extends Error {
  readonly estado: number;
  readonly codigo: number | null;
  readonly subcodigo: number | null;
  readonly clase: ClaseDeError;
  readonly esperaSegundos: number | null;
  constructor(clase: ClaseDeError, estado: number, codigo: number | null, subcodigo: number | null, esperaSegundos: number | null = null) {
    const cod = codigo == null ? '' : ` (código ${codigo}${subcodigo == null ? '' : `/${subcodigo}`})`;
    const espera = esperaSegundos == null ? '' : `; vuelve a intentarlo en ${Math.ceil(esperaSegundos / 60)} min`;
    super(`Meta respondió ${estado}${cod}: ${QUE_HACER[clase]}${espera}.`);
    this.name = 'ErrorDeMeta';
    this.estado = estado;
    this.codigo = codigo;
    this.subcodigo = subcodigo;
    this.clase = clase;
    this.esperaSegundos = esperaSegundos;
  }
}

const QUE_HACER: Readonly<Record<ClaseDeError, string>> = {
  token: 'el token no vale (caducó, se revocó o no es de esta app); hay que reconectar',
  limite: 'se alcanzó un límite de llamadas de Meta',
  demasiado: 'la consulta pide demasiado para una sola llamada (se agotó el tiempo o son demasiados datos); repetirla igual no sirve, hay que pedir un periodo más corto',
  temporal: 'fallo temporal de Meta',
  permiso: 'al token le falta un permiso para esa lectura',
  consulta: 'Meta rechazó la consulta (campo, desglose, nivel o periodo)',
  redireccion: 'respondió con una redirección, y no se sigue',
  respuesta: 'la respuesta no tiene la forma esperada',
  otro: 'error de Meta sin clasificar',
};

/** `appsecret_proof`: HMAC-SHA256 del token con el secreto de la app, en hex. Un token robado solo no basta. */
export const pruebaDeSecreto = (c: CredencialesMeta): string => createHmac('sha256', c.secretoApp).update(c.token).digest('hex');

/** La base, si es exactamente el host de Meta o `http://127.0.0.1:<puerto>`, sin ruta ni credenciales. El error no repite la URL. */
export function baseMeta(url: string): string {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    throw new FueraDeMeta('una dirección que no es URL');
  }
  const real = u.origin === HOST_META;
  const simulado = u.protocol === 'http:' && u.hostname === '127.0.0.1' && u.port !== '';
  if (!(real || simulado) || u.username || u.password || (u.pathname !== '/' && u.pathname !== '') || u.search || u.hash) throw new FueraDeMeta(`${u.protocol}//${u.host}`);
  return u.origin;
}

/**
 * La URL de una petición, validada: GET, ruta de la lista con la versión, parámetros de la lista y `fields` de un
 * `CAMPOS_*`. El token y la prueba no van aquí: no hay forma de meterlos por los parámetros.
 */
export function urlDe(base: string, metodo: string, ruta: string, parametros: Readonly<Record<string, string>>): URL {
  const origen = baseMeta(base);
  const completa = ruta.startsWith(`/${VERSION_API}/`) ? ruta : `/${VERSION_API}${ruta}`;
  if (metodo !== 'GET') throw new NoEsLectura(`${metodo} ${ruta}`);
  if (!rutaPermitida(completa)) throw new NoEsLectura(`la ruta ${ruta.replace(/\d{4,}/g, '<id>')}`);
  const fuera = Object.keys(parametros).filter((k) => !PARAMETROS_PERMITIDOS.has(k));
  if (fuera.length) throw new NoEsLectura(`el parámetro ${fuera.join(', ')}`);
  if (parametros.fields !== undefined && !FIELDS_PERMITIDOS.has(parametros.fields)) throw new NoEsLectura('un fields que no sale de un CAMPOS_*');
  if (/\/insights$/.test(completa) && parametros.fields === undefined) throw new NoEsLectura('Insights sin fields');
  const u = new URL(completa, origen);
  for (const [k, x] of Object.entries(parametros)) u.searchParams.set(k, x);
  return u;
}

/** Toda llamada a Meta pasa por aquí: valida, pone el token en la cabecera y la prueba en la consulta, y no sigue redirecciones. */
export async function pide(f: Fetch, base: string, c: CredencialesMeta, metodo: string, ruta: string, parametros: Readonly<Record<string, string>>): Promise<Response> {
  const u = urlDe(base, metodo, ruta, parametros);
  u.searchParams.set('appsecret_proof', pruebaDeSecreto(c));
  return f(u, { method: 'GET', redirect: 'manual', headers: { accept: 'application/json', authorization: `Bearer ${c.token}` } });
}

const ErrorGraph = z.object({ error: z.object({ code: z.number().int().optional(), error_subcode: z.number().int().optional(), type: z.string().optional() }) });
const Pagina = z.object({
  data: z.array(z.record(z.string(), z.unknown())),
  paging: z.object({ cursors: z.object({ after: z.string().optional() }).optional(), next: z.string().optional() }).optional(),
});

/** Los códigos de límite de Meta: de la app (4), del usuario (17), de la página (32), de la cuenta (613) y de negocio (80000-80014). */
const esLimite = (codigo: number | null, sub: number | null) =>
  codigo === 4 || codigo === 17 || codigo === 32 || codigo === 613 || (codigo != null && codigo >= 80000 && codigo <= 80014) || sub === 2446079;

/**
 * Demasiado para una sola llamada (Insights, «Error Codes» y «Best Practices», revisado el 2026-12-13): el tiempo agotado
 * del síncrono (100/1504018 y 2/1504038) y el tope de datos por llamada (100/1487534). Meta sugiere un periodo más corto
 * o el informe asíncrono; el asíncrono es un POST y la conexión es solo GET (anexo A de la AISIA), así que no se reintenta
 * igual: se pide acortar el periodo. Sin el subcódigo, el 2 sigue siendo temporal y el 100, una consulta rechazada.
 */
const DEMASIADO: readonly (readonly [number, number])[] = [[100, 1504018], [2, 1504038], [100, 1487534]];
const esDemasiado = (codigo: number | null, sub: number | null) => DEMASIADO.some(([c, s]) => c === codigo && s === sub);

function claseDe(estado: number, codigo: number | null, sub: number | null): ClaseDeError {
  if (codigo === 190 || estado === 401) return 'token';
  if (esLimite(codigo, sub)) return 'limite';
  if (esDemasiado(codigo, sub)) return 'demasiado';
  if (codigo === 10 || (codigo != null && codigo >= 200 && codigo <= 299) || estado === 403) return 'permiso';
  if (codigo === 100) return 'consulta';
  if (codigo === 1 || codigo === 2 || estado >= 500) return 'temporal';
  return 'otro';
}

const json = (t: string | null): unknown => {
  try {
    return t ? JSON.parse(t) : null;
  } catch {
    return null;
  }
};

/** Lo que Meta dice de su uso, sin ids: el mayor porcentaje de cada cabecera y la espera para recuperar el acceso. */
export interface UsoDeMeta {
  readonly insightsApp: number | null;
  readonly insightsCuenta: number | null;
  readonly app: number | null;
  readonly cuenta: number | null;
  readonly negocio: number | null;
  readonly recuperaEnSegundos: number | null;
}

const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : typeof x === 'string' && x.trim() !== '' && Number.isFinite(Number(x)) ? Number(x) : null);
const mayor = (xs: readonly (number | null)[]): number | null => xs.reduce<number | null>((m, x) => (x == null ? m : m == null ? x : Math.max(m, x)), null);
const obj = (x: unknown): Record<string, unknown> => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

export function usoDe(h: Headers): UsoDeMeta {
  const ins = obj(json(h.get('x-fb-ads-insights-throttle')));
  const app = obj(json(h.get('x-app-usage')));
  const cta = obj(json(h.get('x-ad-account-usage')));
  const neg = Object.values(obj(json(h.get('x-business-use-case-usage')))).flatMap((v) => (Array.isArray(v) ? v.map(obj) : []));
  return {
    insightsApp: num(ins.app_id_util_pct),
    insightsCuenta: num(ins.acc_id_util_pct),
    app: mayor([num(app.call_count), num(app.total_cputime), num(app.total_time)]),
    cuenta: num(cta.acc_id_util_pct),
    negocio: mayor(neg.flatMap((e) => [num(e.call_count), num(e.total_cputime), num(e.total_time)])),
    recuperaEnSegundos: mayor([...neg.map((e) => { const m = num(e.estimated_time_to_regain_access); return m == null ? null : m * 60; }), num(cta.reset_time_duration)]),
  };
}

/**
 * La versión que dijo Meta en `facebook-api-version`, o `null` si no la dijo. Es texto de fuera: lo que no tiene la forma
 * de una versión queda «no-reconocida», que es distinta de la pedida y detiene la carga, y nunca entra tal cual a una
 * traza, a un lote ni a la evidencia (revisor fresco, hallazgo 14).
 */
export function versionDe(h: Headers): string | null {
  const v = h.get('facebook-api-version');
  if (v == null) return null;
  return /^v\d{1,3}\.\d{1,2}$/.test(v.trim()) ? v.trim() : 'no-reconocida';
}

/** El error de una respuesta que no es 200, sin leer su mensaje. */
async function errorDe(r: Response, esperaPorOmision: number): Promise<ErrorDeMeta> {
  if (r.status >= 300 && r.status < 400) return new ErrorDeMeta('redireccion', r.status, null, null);
  const e = ErrorGraph.safeParse(json(await r.text().catch(() => null)));
  const codigo = e.success ? (e.data.error.code ?? null) : null, sub = e.success ? (e.data.error.error_subcode ?? null) : null;
  const clase = claseDe(r.status, codigo, sub);
  return new ErrorDeMeta(clase, r.status, codigo, sub, clase === 'limite' ? (usoDe(r.headers).recuperaEnSegundos ?? esperaPorOmision) : null);
}

export interface OpcionesDeTrae {
  /** Reintentos de un fallo temporal o de un límite corto. */
  readonly reintentos?: number;
  /** La espera más larga que se hace sin preguntar. Un bloqueo de 300 s del nivel de desarrollo no se espera. */
  readonly esperaMaximaSegundos?: number;
  /** El tope de páginas: una paginación que no termina no se convierte en un bucle. */
  readonly maxPaginas?: number;
  readonly espera?: (ms: number) => Promise<void>;
  /** Filas por página (`limit`). */
  readonly porPagina?: number;
}

/** Lo traído: las páginas tal como llegaron, sin `paging`, la versión que dijo Meta y su uso. */
export interface Traido {
  readonly paginas: readonly { readonly data: readonly Record<string, unknown>[] }[];
  /** La de la cabecera `facebook-api-version`; `null` si Meta no la dijo (no se puede saber); varias, separadas por coma. */
  readonly versionServida: string | null;
  readonly uso: UsoDeMeta;
  readonly llamadas: number;
}

const ESPERA_POR_OMISION = 300;
const duerme = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Una llamada con sus reintentos: un fallo temporal se reintenta; un límite, solo si su espera cabe; un token, nunca. */
async function llama(f: Fetch, base: string, c: CredencialesMeta, p: PeticionDeMeta, parametros: Record<string, string>, o: OpcionesDeTrae, cuenta: { llamadas: number }): Promise<Response> {
  const reintentos = o.reintentos ?? 2, maxima = o.esperaMaximaSegundos ?? 60, espera = o.espera ?? duerme;
  for (let intento = 0; ; intento++) {
    cuenta.llamadas++;
    let r: Response;
    try {
      r = await pide(f, base, c, 'GET', p.ruta, parametros);
    } catch (e) {
      // Solo un fallo de red de `fetch` (TypeError) es temporal; lo demás, incluido lo que lance un fetch inyectado, sube tal cual.
      if (!(e instanceof TypeError)) throw e;
      if (intento >= reintentos) throw new ErrorDeMeta('temporal', 0, null, null);
      await espera(1000 * 2 ** intento);
      continue;
    }
    if (r.status === 200) return r;
    const err = await errorDe(r, ESPERA_POR_OMISION);
    const otraVez = intento < reintentos && (err.clase === 'temporal' || (err.clase === 'limite' && (err.esperaSegundos ?? ESPERA_POR_OMISION) <= maxima));
    if (!otraVez) throw err;
    await espera(err.clase === 'limite' ? 1000 * (err.esperaSegundos ?? ESPERA_POR_OMISION) : 1000 * 2 ** intento);
  }
}

/** El cursor de la página siguiente, si la hay. Su host y su ruta tienen que ser los de la petición. */
function siguiente(pagina: z.infer<typeof Pagina>, base: string, p: PeticionDeMeta): string | null {
  const next = pagina.paging?.next;
  if (!next) return null;
  let u: URL;
  try {
    u = new URL(next);
  } catch {
    throw new PaginaFuera('no es una URL');
  }
  const ruta = p.ruta.startsWith(`/${VERSION_API}/`) ? p.ruta : `/${VERSION_API}${p.ruta}`;
  if (u.origin !== baseMeta(base)) throw new PaginaFuera('apunta a otro host');
  if (u.pathname !== ruta) throw new PaginaFuera('apunta a otra ruta');
  const after = pagina.paging?.cursors?.after ?? u.searchParams.get('after');
  if (!after) throw new PaginaFuera('no trae cursor');
  return after;
}

/** Pide una consulta entera, página por página. Lo que se devuelve no lleva `paging` (lleva el token en el ejemplo de Meta). */
export async function trae(f: Fetch, base: string, c: CredencialesMeta, p: PeticionDeMeta, o: OpcionesDeTrae = {}): Promise<Traido> {
  const paginas: { data: Record<string, unknown>[] }[] = [], versiones = new Set<string>(), usos: UsoDeMeta[] = [], vistos = new Set<string>();
  const cuenta = { llamadas: 0 }, max = o.maxPaginas ?? 500;
  let after: string | null = null;
  do {
    if (paginas.length >= max) throw new PaginaFuera(`pasa de ${max} páginas`);
    const parametros: Record<string, string> = { ...p.parametros, ...(o.porPagina ? { limit: String(o.porPagina) } : {}), ...(after ? { after } : {}) };
    const r = await llama(f, base, c, p, parametros, o, cuenta);
    const v = versionDe(r.headers);
    if (v) versiones.add(v);
    usos.push(usoDe(r.headers));
    const pagina = Pagina.safeParse(json(await r.text()));
    if (!pagina.success) throw new ErrorDeMeta('respuesta', r.status, null, null);
    paginas.push({ data: pagina.data.data });
    after = siguiente(pagina.data, base, p);
    if (after && vistos.has(after)) throw new PaginaFuera('repite un cursor');
    if (after) vistos.add(after);
  } while (after);
  const campo = (k: keyof UsoDeMeta) => mayor(usos.map((u) => u[k]));
  return {
    paginas,
    versionServida: versiones.size ? [...versiones].sort().join(',') : null,
    uso: { insightsApp: campo('insightsApp'), insightsCuenta: campo('insightsCuenta'), app: campo('app'), cuenta: campo('cuenta'), negocio: campo('negocio'), recuperaEnSegundos: campo('recuperaEnSegundos') },
    llamadas: cuenta.llamadas,
  };
}

const Permiso = z.object({ permission: z.string().min(1), status: z.string() });
const Cuenta = z.object({ id: z.string().regex(/^act_\d+$/) });

/** Los permisos que el token tiene concedidos (`status: granted`), y la versión que respondió. */
export async function permisosConcedidos(f: Fetch, base: string, c: CredencialesMeta, o: OpcionesDeTrae = {}): Promise<{ readonly permisos: string[]; readonly versionServida: string | null }> {
  const t = await trae(f, base, c, PERMISOS, o);
  const filas = z.array(Permiso).safeParse(t.paginas.flatMap((x) => x.data));
  if (!filas.success) throw new ErrorDeMeta('respuesta', 200, null, null);
  return { permisos: filas.data.filter((x) => x.status === 'granted').map((x) => x.permission).sort(), versionServida: t.versionServida };
}

/** Las cuentas que alcanza el token, como `act_<id>`, y la versión que respondió. */
export async function cuentasAlcanzadas(f: Fetch, base: string, c: CredencialesMeta, o: OpcionesDeTrae = {}): Promise<{ readonly cuentas: string[]; readonly versionServida: string | null }> {
  const t = await trae(f, base, c, CUENTAS, o);
  const filas = z.array(Cuenta).safeParse(t.paginas.flatMap((x) => x.data));
  if (!filas.success) throw new ErrorDeMeta('respuesta', 200, null, null);
  return { cuentas: [...new Set(filas.data.map((x) => x.id))].sort(), versionServida: t.versionServida };
}
