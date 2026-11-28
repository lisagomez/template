/**
 * RunPod, la nube de la GPU. API REST v2 (https://api.runpod.io/v2), verificada campo por campo el
 * 2026-11-27 contra su especificación publicada (`GET /v2/openapi.json`, «Runpod REST API 2.0.0») y
 * con lecturas que no cobran el 2026-11-26 (TAR-12):
 *
 *  - disponibilidad: `GET /v2/catalog/gpus?include=AVAILABILITY&product=POD&cloud=SECURE`, que da
 *    `secure`, `community` y `availability` (NONE, LOW, MEDIUM, HIGH). Sustituye a la consulta GraphQL
 *    `gpuTypes`, que la llave del laboratorio no tiene (401, a propósito);
 *  - `POST /v2/pods` (201, `Pod`): `name`, `cloud`, `gpu {id, count, minCudaVersion, minRamPerGpu}`,
 *    `image`, `env`, `ports`, `disk` (el disco del contenedor, que se borra al reiniciar),
 *    `mounts.persistent {size, path}` (el volumen, que sobrevive a un apagado) y `entrypoint`/`cmd`.
 *    No existe `volumeInGb`. La tarifa vuelve en `cost` (USD por hora);
 *  - estados: PROVISIONING, STARTING, RUNNING, EXITED, ERROR, TERMINATED;
 *  - acciones `POST /v2/pods/{id}/action` con `start`, `stop`, `restart` o `terminate`;
 *  - listas paginadas: `{ pods: [...] }` y `{ networkVolumes: [...] }`;
 *  - facturación por pod: `GET /v2/billing/pods?podId=…&bucketSize=hour` → `records[].totalAmount`;
 *  - registro: `GET /v2/pods/{id}/logs?tail=…` (alcance `pods:read`), un flujo SSE que no se cierra solo, con
 *    `data: {source, line, ts}` del contenedor (`container`) y del host (`system`). Se lee hasta que se calla.
 *
 * ESTADO: el esquema está verificado, y un pod de verdad se creó, respondió y se terminó con este adaptador
 * (simulacro del vigilante, 2026-11-28, TAR-12).
 * El esquema no admite campos desconocidos: un campo de más hace que la API rechace la petición, sin
 * gastar.
 *
 * Lo que no se negocia, ya en código: solo Secure Cloud (RF-39), y si el pod creado no dice SECURE se
 * termina en el acto y se avisa. Sin existencias en Secure, no se crea nada (no se encola: `queue` no
 * se manda). Los archivos del pod (pesos y clips) se listan y se borran por el servidor del banco
 * dentro del pod, con su token de un solo uso: la llave de RunPod no viaja allá.
 */
import type { Red } from './red.js';
import type { ArchivoRemoto, Disponibilidad, EstadoPod, LineaRegistro, NubeGpu } from './tipos.js';

const BASE = 'https://api.runpod.io/v2';

export class SoloCommunity extends Error {
  override readonly name = 'SoloCommunity';
}

export class SinExistencias extends Error {
  override readonly name = 'SinExistencias';
}

export interface OpcionesRunpod {
  readonly red: Red;
  readonly llave: () => string;
  /** Token del servidor del banco dentro del pod (se genera por corrida y viaja en el env del pod). */
  readonly tokenPod: string;
  readonly puertoPod: number;
  /** La imagen, por digest (C1). */
  readonly imagen: string;
  /** El disco del contenedor, en GB: temporal, se borra al reiniciar. */
  readonly discoGb: number;
  /** El volumen persistente, en GB: pesos, entornos y clips. Sobrevive a un apagado; no a terminar. */
  readonly volumenGb: number;
  readonly rutaVolumen?: string;
  /** La versión de CUDA mínima del driver del host (`major.minor`). */
  readonly cudaMinima?: string;
  /** La RAM mínima del host por GPU, en GB (filtro de ubicación, no una reserva). */
  readonly ramMinimaGb?: number;
  /** Cómo arranca el contenedor: el programa del banco (ver `arranque.ts`). */
  readonly arranque?: { readonly entrypoint: readonly string[]; readonly cmd: readonly string[] };
  /** Solo para pruebas: otra base para la API. */
  readonly base?: string;
  /** Solo para pruebas: cuánto silencio cierra la lectura del registro (por omisión, 4 s; en total, 20 s como mucho). */
  readonly registroQuietoMs?: number;
}

/** El proxy HTTP de RunPod (docs pods/configuration/expose-ports): público, por eso el servidor exige token. Máx. 100 s por petición. */
export const urlDelPod = (id: string, puerto: number) => `https://${id}-${puerto}.proxy.runpod.net`;

const ESTADOS: Readonly<Record<string, EstadoPod>> = {
  PROVISIONING: 'creando', STARTING: 'creando', RUNNING: 'encendido', EXITED: 'apagado', ERROR: 'error', TERMINATED: 'borrado',
};

/** La API REST v2. Sin bandera de gasto lanza antes de leer la llave. Un rechazo trae el motivo de la API (nunca la llave). */
async function api(o: OpcionesRunpod, metodo: string, ruta: string, cuerpo?: unknown): Promise<unknown> {
  o.red.exige('RunPod');
  const r = await o.red.pide('RunPod', `${o.base ?? BASE}${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${o.llave()}`, 'content-type': 'application/json' },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
  });
  if (!r.ok) {
    const detalle = (await r.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    throw new Error(`RunPod ${metodo} ${ruta.split('?')[0]} respondió ${r.status}${detalle ? `: ${detalle}` : ''}`);
  }
  return r.status === 204 ? null : r.json();
}

/** El servidor del banco dentro del pod, con su token de un solo uso (no la llave de RunPod). */
const delPod = (o: OpcionesRunpod, id: string, ruta: string, init: RequestInit = {}) => o.red.pide('el pod', `${urlDelPod(id, o.puertoPod)}${ruta}`, {
  ...init, headers: { authorization: `Bearer ${o.tokenPod}`, ...(init.headers ?? {}) },
});

interface GpuCatalogo { id?: string; secure?: boolean; community?: boolean; availability?: string; price?: { secure?: number } }

/** El catálogo con existencias en Secure, filtrado como se va a crear el pod (CUDA y RAM del host). */
async function disponibilidadDe(o: OpcionesRunpod, gpu: string): Promise<Disponibilidad> {
  const q = new URLSearchParams({ include: 'AVAILABILITY', product: 'POD', cloud: 'SECURE' });
  if (o.cudaMinima) q.set('minCudaVersion', o.cudaMinima);
  if (o.ramMinimaGb) q.set('minRamPerGpu', String(o.ramMinimaGb));
  const r = (await api(o, 'GET', `/catalog/gpus?${q.toString()}`)) as { gpus?: GpuCatalogo[] };
  const g = r.gpus?.find((x) => x.id === gpu);
  return {
    secure: g?.secure === true, community: g?.community === true,
    existencias: g?.availability ?? null, tarifaUsdHora: typeof g?.price?.secure === 'number' ? g.price.secure : null,
  };
}

/** El cuerpo de `POST /v2/pods`: solo campos del esquema v2. */
export function cuerpoPod(o: OpcionesRunpod, nombre: string, gpu: string, env: Readonly<Record<string, string>>): Record<string, unknown> {
  return {
    name: nombre, cloud: 'SECURE',
    gpu: { id: gpu, count: 1, ...(o.cudaMinima ? { minCudaVersion: o.cudaMinima } : {}), ...(o.ramMinimaGb ? { minRamPerGpu: o.ramMinimaGb } : {}) },
    image: o.imagen, env, ports: [`${o.puertoPod}/http`], disk: o.discoGb,
    mounts: { persistent: { size: o.volumenGb, path: o.rutaVolumen ?? '/workspace' } },
    ...(o.arranque ? { entrypoint: [...o.arranque.entrypoint], cmd: [...o.arranque.cmd] } : {}),
  };
}

/** RF-39: solo Secure. Si la GPU no está ahí (o no tiene existencias) no se crea nada; si el pod sale en otra nube, se termina en el acto. */
async function creaPod(o: OpcionesRunpod, { nombre, gpu, env }: { nombre: string; gpu: string; env: Readonly<Record<string, string>> }) {
  const disp = await disponibilidadDe(o, gpu);
  if (!disp.secure) throw new SoloCommunity(`RF-39: ${gpu} no está en Secure Cloud${disp.community ? ' (solo en Community)' : ''}: no se usa`);
  if (disp.existencias === 'NONE') throw new SinExistencias(`${gpu} no tiene existencias en Secure Cloud ahora (catálogo: NONE): no se crea nada`);
  const r = (await api(o, 'POST', '/pods', cuerpoPod(o, nombre, gpu, env))) as { id?: string; cloud?: string; cost?: number };
  if (!r.id) throw new Error('RunPod no devolvió el id del pod');
  if (r.cloud !== 'SECURE') {
    await api(o, 'POST', `/pods/${r.id}/action`, { action: 'terminate' });
    throw new SoloCommunity(`RF-39: el pod salió en ${r.cloud ?? 'una nube sin declarar'}, no en SECURE: se terminó`);
  }
  return { id: r.id, nube: r.cloud, gpu, tarifaUsdHora: typeof r.cost === 'number' ? r.cost : null };
}

/** RF-24: lo que queda de la prueba en la nube, por el prefijo de su nombre. */
async function inventarioDe(o: OpcionesRunpod, prefijo: string): Promise<{ pods: number; volumenes: number }> {
  const nuestros = (xs: { name?: string; status?: string }[] | undefined) => (xs ?? []).filter((x) => x.name?.startsWith(prefijo) && x.status !== 'TERMINATED').length;
  const pods = (await api(o, 'GET', '/pods')) as { pods?: { name?: string; status?: string }[] };
  const vols = (await api(o, 'GET', '/network-volumes')) as { networkVolumes?: { name?: string }[] };
  return { pods: nuestros(pods.pods), volumenes: nuestros(vols.networkVolumes) };
}

const lineaDe = (l: string): LineaRegistro | null => {
  if (!l.startsWith('data:')) return null;
  try {
    const d = JSON.parse(l.slice(5)) as { ts?: unknown; source?: unknown; line?: unknown };
    return { ts: String(d.ts ?? ''), fuente: String(d.source ?? ''), linea: String(d.line ?? '') };
  } catch {
    return null;
  }
};

/** El registro del pod: lo guardado (`tail`) y lo que siga llegando, hasta que se calla o pasa el máximo. */
async function registroDe(o: OpcionesRunpod, id: string): Promise<LineaRegistro[]> {
  o.red.exige('RunPod');
  const ac = new AbortController();
  const r = await o.red.pide('RunPod', `${o.base ?? BASE}/pods/${id}/logs?tail=1000`, { headers: { authorization: `Bearer ${o.llave()}`, accept: 'text/event-stream' }, signal: ac.signal });
  if (!r.ok || !r.body) {
    const detalle = (await r.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300); // el motivo de la API, nunca la llave
    ac.abort();
    throw new Error(`RunPod GET /pods/{id}/logs respondió ${r.status}${detalle ? `: ${detalle}` : ''}`);
  }
  const lector = r.body.getReader();
  const dec = new TextDecoder();
  const lineas: LineaRegistro[] = [];
  const fin = Date.now() + 20_000;
  let resto = '';
  let reloj: ReturnType<typeof setTimeout> | undefined;
  try {
    for (;;) {
      const espera = Math.min(o.registroQuietoMs ?? 4_000, fin - Date.now());
      if (espera <= 0) break;
      const t = await Promise.race([lector.read(), new Promise<null>((ok) => { reloj = setTimeout(() => { ok(null); }, espera); })]);
      clearTimeout(reloj);
      if (!t || t.done) break;
      const partes = (resto + dec.decode(t.value, { stream: true })).split('\n');
      resto = partes.pop() ?? '';
      for (const l of partes) { const x = lineaDe(l); if (x) lineas.push(x); }
    }
  } finally {
    clearTimeout(reloj);
    ac.abort();
    await lector.cancel().catch(() => {});
  }
  return lineas;
}

export function nubeRunpod(o: OpcionesRunpod): NubeGpu {
  return {
    disponibilidad: (gpu) => disponibilidadDe(o, gpu),
    crea: (x) => creaPod(o, x),
    async estado(id) {
      const r = (await api(o, 'GET', `/pods/${id}`)) as { status?: string };
      return ESTADOS[r.status ?? ''] ?? 'creando';
    },
    async apaga(id) { await api(o, 'POST', `/pods/${id}/action`, { action: 'stop' }); },
    async borra(id) { await api(o, 'POST', `/pods/${id}/action`, { action: 'terminate' }); },
    async archivos(id) {
      const r = await delPod(o, id, '/archivos');
      if (!r.ok) throw new Error(`el pod no listó sus archivos (${r.status})`);
      return (await r.json()) as ArchivoRemoto[];
    },
    async borraArchivo(id, ruta) {
      const r = await delPod(o, id, `/archivos?ruta=${encodeURIComponent(ruta)}`, { method: 'DELETE' });
      if (!r.ok) throw new Error(`el pod no borró ${ruta} (${r.status})`);
    },
    async cobrado(id) {
      const r = (await api(o, 'GET', `/billing/pods?podId=${encodeURIComponent(id)}&bucketSize=hour`)) as { records?: { totalAmount?: number }[] };
      const filas = r.records ?? [];
      return filas.length ? filas.reduce((n, f) => n + (f.totalAmount ?? 0), 0) : null;
    },
    inventario: (prefijo) => inventarioDe(o, prefijo),
    registro: (id) => registroDe(o, id),
  };
}
