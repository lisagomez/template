/**
 * RunPod, la nube de la GPU. API REST v2 (https://api.runpod.io/v2), leída en su documentación el
 * 2026-11-21: `POST /v2/pods` con `cloud: "SECURE"`, acciones en `POST /v2/pods/{id}/action`,
 * facturación por pod en `GET /v2/billing/pods`. Ver el plan de la spec 018.
 *
 * ESTADO: NO EJECUTADO contra la API real. Los nombres marcados «sin verificar» salen de la
 * documentación pero no se han visto en una respuesta: se comprueban en el tramo C, con la firma del
 * gate 1, antes del primer clip. Un campo que no existe hace que la API rechace la petición (su
 * esquema no admite campos desconocidos): falla sin gastar.
 *
 * Lo que no se negocia, ya en código: solo Secure Cloud (RF-39), y si el pod creado no dice SECURE se
 * termina en el acto y se avisa. Los archivos del pod (pesos y clips) se listan y se borran por el
 * servidor del banco dentro del pod, con su token de un solo uso: la llave de RunPod no viaja allá.
 */
import type { Red } from './red.js';
import type { ArchivoRemoto, EstadoPod, NubeGpu } from './tipos.js';

const BASE = 'https://api.runpod.io/v2';
const GRAPHQL = 'https://api.runpod.io/graphql';

export class SoloCommunity extends Error {
  override readonly name = 'SoloCommunity';
}

export interface OpcionesRunpod {
  readonly red: Red;
  readonly llave: () => string;
  /** Token del servidor del banco dentro del pod (se genera por corrida y viaja en el env del pod). */
  readonly tokenPod: string;
  readonly puertoPod: number;
  readonly imagen: string;
  readonly volumenGb: number;
  /** Solo para pruebas: otra base para la API y el GraphQL. */
  readonly base?: string;
  readonly graphql?: string;
}

/** El proxy HTTP de RunPod (docs pods/configuration/expose-ports): público, por eso el servidor exige token. Máx. 100 s por petición. */
export const urlDelPod = (id: string, puerto: number) => `https://${id}-${puerto}.proxy.runpod.net`;

const ESTADOS: Readonly<Record<string, EstadoPod>> = { RUNNING: 'encendido', EXITED: 'apagado', TERMINATED: 'borrado', CREATED: 'creando' };

export function nubeRunpod(o: OpcionesRunpod): NubeGpu {
  const api = async (metodo: string, ruta: string, cuerpo?: unknown): Promise<unknown> => {
    o.red.exige('RunPod'); // sin bandera de gasto, ni se lee la llave
    const r = await o.red.pide('RunPod', `${o.base ?? BASE}${ruta}`, {
      method: metodo,
      headers: { authorization: `Bearer ${o.llave()}`, 'content-type': 'application/json' },
      ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    });
    if (!r.ok) throw new Error(`RunPod ${metodo} ${ruta} respondió ${r.status}`);
    return r.status === 204 ? null : r.json();
  };
  const pod = (id: string, ruta: string, init: RequestInit = {}) => o.red.pide('el pod', `${urlDelPod(id, o.puertoPod)}${ruta}`, {
    ...init, headers: { authorization: `Bearer ${o.tokenPod}`, ...(init.headers ?? {}) },
  });
  // GraphQL `gpuTypes { secureCloud communityCloud }` (documentado en sdks/graphql/manage-pods; sin verificar en respuesta).
  const disponibilidad = async (gpu: string) => {
    o.red.exige('RunPod');
    const r = await o.red.pide('RunPod', o.graphql ?? GRAPHQL, {
      method: 'POST', headers: { authorization: `Bearer ${o.llave()}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query: 'query($id:String){ gpuTypes(input:{id:$id}){ id secureCloud communityCloud } }', variables: { id: gpu } }),
    });
    const d = (await r.json()) as { data?: { gpuTypes?: { secureCloud?: boolean; communityCloud?: boolean }[] } };
    const t = d.data?.gpuTypes?.[0];
    return { secure: t?.secureCloud === true, community: t?.communityCloud === true };
  };
  return {
    disponibilidad,
    async crea({ nombre, gpu, env }) {
      const disp = await disponibilidad(gpu);
      if (!disp.secure) throw new SoloCommunity(`RF-39: ${gpu} no está en Secure Cloud${disp.community ? ' (solo en Community)' : ''}: no se usa`);
      // `name`, `cloud`, `gpu {id,count}` y `env` están en la documentación de POST /v2/pods; `image`, `volumeInGb` y `ports`, sin verificar.
      const r = (await api('POST', '/pods', { name: nombre, cloud: 'SECURE', gpu: { id: gpu, count: 1 }, env, image: o.imagen, volumeInGb: o.volumenGb, ports: [`${o.puertoPod}/http`] })) as { id?: string; cloud?: string; costPerHr?: number };
      if (!r.id) throw new Error('RunPod no devolvió el id del pod');
      if (r.cloud !== 'SECURE') {
        await api('POST', `/pods/${r.id}/action`, { action: 'terminate' });
        throw new SoloCommunity(`RF-39: el pod salió en ${r.cloud ?? 'una nube sin declarar'}, no en SECURE: se terminó`);
      }
      return { id: r.id, nube: r.cloud, gpu, tarifaUsdHora: typeof r.costPerHr === 'number' ? r.costPerHr : null };
    },
    async estado(id) {
      const r = (await api('GET', `/pods/${id}`)) as { desiredStatus?: string; status?: string };
      return ESTADOS[r.desiredStatus ?? r.status ?? ''] ?? 'creando';
    },
    async apaga(id) { await api('POST', `/pods/${id}/action`, { action: 'stop' }); },
    async borra(id) { await api('POST', `/pods/${id}/action`, { action: 'terminate' }); },
    async archivos(id) {
      const r = await pod(id, '/archivos');
      if (!r.ok) throw new Error(`el pod no listó sus archivos (${r.status})`);
      return (await r.json()) as ArchivoRemoto[];
    },
    async borraArchivo(id, ruta) {
      const r = await pod(id, `/archivos?ruta=${encodeURIComponent(ruta)}`, { method: 'DELETE' });
      if (!r.ok) throw new Error(`el pod no borró ${ruta} (${r.status})`);
    },
    async cobrado(id) {
      const r = (await api('GET', `/billing/pods?podId=${encodeURIComponent(id)}&bucketSize=hour`)) as { records?: { totalAmount?: number }[] };
      const filas = r.records ?? [];
      return filas.length ? filas.reduce((n, f) => n + (f.totalAmount ?? 0), 0) : null;
    },
    async inventario(prefijo) {
      const pods = ((await api('GET', '/pods')) as { name?: string }[] | { pods?: { name?: string }[] });
      const vols = ((await api('GET', '/network-volumes')) as { name?: string }[] | { networkVolumes?: { name?: string }[] });
      const lista = <T>(x: T[] | Record<string, T[] | undefined>): T[] => (Array.isArray(x) ? x : Object.values(x).find(Array.isArray) ?? []);
      const nuestros = (xs: { name?: string }[]) => xs.filter((x) => x.name?.startsWith(prefijo)).length;
      return { pods: nuestros(lista(pods)), volumenes: nuestros(lista(vols)) };
    },
  };
}
