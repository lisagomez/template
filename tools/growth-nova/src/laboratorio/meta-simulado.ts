/**
 * PRP-026, fase 1: un Meta simulado en `127.0.0.1`, para construir y probar la conexión sin red.
 *
 * Sirve con la forma de la Graph API (`{ data, paging }`, errores `{ error: { code, error_subcode, type } }`, cabeceras de
 * uso y `facebook-api-version`) los sintéticos de la clínica, y los casos malos que la conexión tiene que detener: un
 * campo de más, un permiso de más, dos cuentas, una página hacia otro host o ruta, una redirección, un límite largo y uno
 * corto, un token revocado, otra versión, una cuenta vacía, un fallo temporal y una paginación sin fin.
 *
 * Exige lo que exigiría Meta con «Require App Secret»: el token en la cabecera y `appsecret_proof` correcto. Medido contra
 * la sandbox el 2026-12-12 (`evidencia/sandbox-meta.json`): sin la prueba, 400 con código 100; el token en la cabecera,
 * aceptado; la versión servida, en `facebook-api-version`; y en Insights, `x-fb-ads-insights-throttle` y
 * `x-business-use-case-usage`, sin `x-app-usage`. Lo que no se pudo medir (el subcódigo del token revocado, si
 * `paging.next` lleva el token) sigue el ejemplo documentado.
 *
 * Registra cada llamada sin el token ni la prueba. Solo escucha en 127.0.0.1. Vive en `laboratorio/` (lazo L2).
 */
import { createHmac } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { clinicaPlantada } from '../sinteticos/clinica-dental.js';
import { respuestaDeTitulos } from '../sinteticos/creativos.js';
import { respuestaDePruebaAB } from '../sinteticos/estudio-ab.js';
import { ventasPlantadas } from '../sinteticos/ventas.js';
import { VERSION_API } from '../meta/consultas.js';

export const CASOS_MALOS = [
  'campo-de-mas', 'permiso-de-mas', 'dos-cuentas', 'pagina-a-otro-host', 'pagina-a-otra-ruta', 'redireccion',
  'limite', 'limite-corto', 'token-revocado', 'version-distinta', 'cuenta-vacia', 'temporal', 'sin-fin', 'atribucion-mezclada',
  // Revisor fresco de la fase 5: Meta no dice la versión, dice algo que no es una versión, y un fallo que no se repone.
  'sin-version', 'version-rara', 'temporal-siempre',
  // Una consulta demasiado grande para el síncrono (100/1504018): no se reintenta, se pide un periodo más corto.
  'tiempo-agotado',
] as const;
export type CasoMalo = (typeof CASOS_MALOS)[number];

export type DatosSimulados = (ruta: string, parametros: URLSearchParams) => readonly Record<string, unknown>[];

export interface OpcionesDelSimulado {
  readonly token: string;
  readonly secretoApp: string;
  /** La cuenta sandbox simulada, `act_<número>`. */
  readonly cuenta?: string;
  /** Los permisos concedidos. Por omisión, `ads_read`. */
  readonly permisos?: readonly string[];
  readonly casos?: readonly CasoMalo[];
  /** Filas por página si la petición no dice `limit`. Meta usa 25. */
  readonly porPagina?: number;
  readonly datos?: DatosSimulados;
}

/** Una llamada que recibió el simulado: sin el token ni la prueba, solo si venían y si eran las buenas. */
export interface LlamadaVista {
  readonly metodo: string;
  readonly ruta: string;
  readonly parametros: Readonly<Record<string, string>>;
  readonly conToken: boolean;
  readonly conPrueba: boolean;
  /** Si el token vino en la URL (`access_token`): Meta lo acepta, la conexión no lo manda nunca así. */
  readonly tokenEnUrl: boolean;
}

export interface MetaSimulado {
  readonly url: string;
  readonly cuenta: string;
  readonly llamadas: readonly LlamadaVista[];
  /**
   * Cambia los casos malos en caliente: Meta cambia después de conectar (otra versión, un límite, un token revocado).
   * Desde la fase 5 el token va solo al host de su conexión, así que la prueba no puede pasar a otro simulado.
   */
  cambia(casos: readonly CasoMalo[]): void;
  cierra(): Promise<void>;
}

export const CUENTA_SIMULADA = 'act_100000000000001';
export const OTRA_CUENTA = 'act_100000000000002';

/**
 * Los datos por omisión: los sintéticos con la forma de la Graph API, cada uno en su ruta y su periodo, sin cruzarse.
 *  - la clínica (desde el 2026-09-07): por semana y anuncio (`time_increment=7`) y por conjunto y día (`level=adset`);
 *  - las ventas de la tienda (noviembre de 2026): por conjunto y día, para la conciliación;
 *  - los títulos (noviembre de 2026): por anuncio y día, desglosados por `title_asset`;
 *  - la prueba A/B (noviembre de 2026): las celdas de cualquier estudio y los Insights de cada conjunto.
 */
export function datosPlantados(o: { readonly semilla?: number; readonly semanas?: number } = {}): DatosSimulados {
  const semilla = o.semilla ?? 7;
  let c: ReturnType<typeof clinicaPlantada> | null = null, v: ReturnType<typeof ventasPlantadas> | null = null;
  let t: { data: Record<string, unknown>[] } | null = null, ab: ReturnType<typeof respuestaDePruebaAB> | null = null;
  return (ruta, p) => {
    if (/\/\d+\/cells$/.test(ruta)) return (ab ??= respuestaDePruebaAB({ semilla })).celdas.data;
    const conjunto = /\/(\d+)\/insights$/.exec(ruta)?.[1];
    if (conjunto) return (ab ??= respuestaDePruebaAB({ semilla })).insights.data.filter((f) => f.adset_id === conjunto);
    if (!/\/act_\d+\/insights$/.test(ruta)) return [];
    if (p.get('breakdowns') === 'title_asset') return (t ??= respuestaDeTitulos({ semilla, entrega: 'al-azar' })).data;
    c ??= clinicaPlantada({ semilla, semanas: o.semanas ?? 6 });
    if (p.get('time_increment') === '7' && p.get('level') === 'ad') return c.semanal.data;
    if (p.get('time_increment') === '1' && p.get('level') === 'adset') return [...c.diario.data, ...(v ??= ventasPlantadas({ semilla })).insights.data];
    return [];
  };
}

const prueba = (token: string, secreto: string) => createHmac('sha256', secreto).update(token).digest('hex');

function responde(res: ServerResponse, estado: number, cuerpo: unknown, cabeceras: Record<string, string> = {}): void {
  res.writeHead(estado, { 'content-type': 'application/json', ...cabeceras });
  res.end(JSON.stringify(cuerpo));
}
const errorGraph = (code: number, type: string, sub?: number) => ({ error: { message: 'mensaje del simulado', type, code, ...(sub ? { error_subcode: sub } : {}), fbtrace_id: 'simulado' } });

/**
 * Las filas del periodo pedido, solo con los campos pedidos (y el desglose; en las celdas, también su `id`, que Meta
 * siempre agrega). Con `campo-de-mas`, una columna sin pedir; con `atribucion-mezclada`, dos configuraciones de atribución.
 */
function filasDe(base: readonly Record<string, unknown>[], p: URLSearchParams, campoDeMas: boolean, mezcla = false, conId = false): Record<string, unknown>[] {
  let desde = '', hasta = '￿';
  try {
    const r = JSON.parse(p.get('time_range') ?? '{}') as { since?: string; until?: string };
    desde = r.since ?? desde;
    hasta = r.until ?? hasta;
  } catch { /* sin periodo: todo */ }
  const campos = new Set([...(p.get('fields') ?? '').split(','), ...(p.get('breakdowns') ?? '').split(','), ...(conId ? ['id'] : [])].filter(Boolean));
  return base
    .filter((f) => conId || (String(f.date_start ?? '') >= desde && String(f.date_stop ?? '') <= hasta))
    .map((f, i) => (mezcla && campos.has('attribution_setting') ? { ...f, attribution_setting: i % 2 ? '1d_view' : '7d_click' } : f))
    .map((f) => ({ ...Object.fromEntries(Object.entries(f).filter(([k]) => campos.has(k))), ...(campoDeMas ? { inline_link_clicks: '1' } : {}) }));
}

/** Levanta el simulado en 127.0.0.1, en un puerto libre. */
export async function metaSimulado(o: OpcionesDelSimulado): Promise<MetaSimulado> {
  const casos = new Set(o.casos ?? []), cuenta = o.cuenta ?? CUENTA_SIMULADA, datos = o.datos ?? datosPlantados();
  const llamadas: LlamadaVista[] = [];
  let url = '', vecesTemporal = 0, vecesLimiteCorto = 0;

  const atiende = (req: IncomingMessage, res: ServerResponse): void => {
    const u = new URL(req.url ?? '/', 'http://127.0.0.1');
    const conToken = req.headers.authorization === `Bearer ${o.token}`;
    const conPrueba = u.searchParams.get('appsecret_proof') === prueba(o.token, o.secretoApp);
    const parametros = Object.fromEntries([...u.searchParams].filter(([k]) => k !== 'appsecret_proof' && k !== 'access_token'));
    llamadas.push({ metodo: req.method ?? '', ruta: u.pathname, parametros, conToken, conPrueba, tokenEnUrl: u.searchParams.has('access_token') });
    const dicha = casos.has('version-distinta') ? 'v28.0' : casos.has('version-rara') ? `${VERSION_API} (texto de fuera)` : VERSION_API;
    const version: Record<string, string> = casos.has('sin-version') ? {} : { 'facebook-api-version': dicha };

    if (req.method !== 'GET') return responde(res, 400, errorGraph(100, 'GraphMethodException'));
    if (casos.has('redireccion')) {
      res.writeHead(302, { location: 'http://127.0.0.1:9/fuera' });
      return void res.end();
    }
    if (!conToken || casos.has('token-revocado')) return responde(res, 400, errorGraph(190, 'OAuthException', casos.has('token-revocado') ? 458 : undefined));
    if (!conPrueba) return responde(res, 400, errorGraph(100, 'GraphMethodException'));
    if ((casos.has('temporal') && vecesTemporal++ === 0) || casos.has('temporal-siempre')) return responde(res, 500, errorGraph(2, 'OAuthException'));

    const ruta = u.pathname;
    if (!ruta.startsWith(`/${VERSION_API}/`)) return responde(res, 400, errorGraph(100, 'GraphMethodException'));
    const esInsights = /\/insights$/.test(ruta);
    if (esInsights && casos.has('limite')) {
      return responde(res, 400, errorGraph(80000, 'OAuthException', 2446079), { ...version, 'x-business-use-case-usage': JSON.stringify({ '1': [{ type: 'ads_insights', call_count: 100, total_cputime: 30, total_time: 30, estimated_time_to_regain_access: 5 }] }) });
    }
    if (esInsights && casos.has('tiempo-agotado')) return responde(res, 400, errorGraph(100, 'OAuthException', 1504018), version);
    if (esInsights && casos.has('limite-corto') && vecesLimiteCorto++ === 0) {
      return responde(res, 400, errorGraph(17, 'OAuthException', 2446079), { ...version, 'x-ad-account-usage': JSON.stringify({ acc_id_util_pct: 100, reset_time_duration: 2 }) });
    }

    let todas: readonly Record<string, unknown>[];
    if (ruta === `/${VERSION_API}/me/permissions`) {
      // `public_profile` lo agrega Meta a todo token (medido en la fase 4 del PRP-026): el simulado también.
      const concedidos = [...(o.permisos ?? ['ads_read']), 'public_profile', ...(casos.has('permiso-de-mas') ? ['ads_management'] : [])];
      todas = [...concedidos.map((permission) => ({ permission, status: 'granted' })), { permission: 'business_management', status: 'declined' }];
    } else if (ruta === `/${VERSION_API}/me/adaccounts`) {
      todas = [{ id: cuenta, account_id: cuenta.slice(4) }, ...(casos.has('dos-cuentas') ? [{ id: OTRA_CUENTA, account_id: OTRA_CUENTA.slice(4) }] : [])];
    } else if (esInsights && /\/act_\d+\/insights$/.test(ruta) && !ruta.includes(`/${cuenta}/`)) {
      return responde(res, 400, errorGraph(100, 'GraphMethodException', 33), version);
    } else if (esInsights || /\/\d+\/cells$/.test(ruta)) {
      todas = casos.has('cuenta-vacia') ? [] : filasDe(datos(ruta, u.searchParams), u.searchParams, casos.has('campo-de-mas'), casos.has('atribucion-mezclada'), /\/cells$/.test(ruta));
    } else {
      return responde(res, 400, errorGraph(100, 'GraphMethodException'), version);
    }

    const limite = Number(u.searchParams.get('limit') ?? o.porPagina ?? 25);
    const desde = Number(Buffer.from(u.searchParams.get('after') ?? '', 'base64url').toString() || '0');
    const pagina = todas.slice(desde, desde + limite);
    const hay = desde + limite < todas.length || casos.has('sin-fin');
    const after = Buffer.from(String(casos.has('sin-fin') ? 0 : desde + limite)).toString('base64url');
    let paging: Record<string, unknown> | undefined;
    if (hay) {
      const next = new URL(casos.has('pagina-a-otra-ruta') ? `/${VERSION_API}/me/adaccounts` : ruta, casos.has('pagina-a-otro-host') ? 'http://127.0.0.2:9' : url);
      for (const [k, x] of Object.entries(parametros)) next.searchParams.set(k, x);
      next.searchParams.set('after', after);
      // Como en el ejemplo de paginación de la Graph API: la URL siguiente lleva el token.
      next.searchParams.set('access_token', o.token);
      paging = { cursors: { before: Buffer.from(String(desde)).toString('base64url'), after }, next: next.toString() };
    }
    // Las cabeceras de uso de Insights, como las mandó la sandbox a un usuario del sistema (2026-12-12): sin `x-app-usage`.
    // Fuera de Insights no se midieron, y el simulado no las inventa.
    const uso: Record<string, string> = esInsights ? {
      'x-fb-ads-insights-throttle': JSON.stringify({ app_id_util_pct: 1, acc_id_util_pct: 2, ads_api_access_tier: 'development_access' }),
      'x-business-use-case-usage': JSON.stringify({ '1': [{ type: 'ads_insights', call_count: 1, total_cputime: 1, total_time: 1, estimated_time_to_regain_access: 0 }] }),
    } : {};
    responde(res, 200, { data: pagina, ...(paging ? { paging } : {}) }, { ...version, ...uso });
  };

  const servidor = createServer(atiende);
  await new Promise<void>((r) => servidor.listen(0, '127.0.0.1', r));
  const { port } = servidor.address() as AddressInfo;
  url = `http://127.0.0.1:${port}`;
  return {
    url,
    cuenta,
    llamadas,
    cambia: (nuevos) => { casos.clear(); for (const c of nuevos) casos.add(c); vecesTemporal = 0; vecesLimiteCorto = 0; },
    cierra: () => new Promise<void>((r, x) => { servidor.closeAllConnections(); servidor.close((e) => (e ? x(e) : r())); }),
  };
}
