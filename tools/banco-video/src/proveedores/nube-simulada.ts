/**
 * La nube de la GPU, simulada: crea, apaga y borra pods de mentira, con la disponibilidad que diga el
 * guion (Secure o Community) y una facturación que sale de los segundos de pared del pod simulado. Los
 * archivos del pod los lista y los borra por el protocolo del servidor del pod, como la real.
 */
import { randomUUID } from 'node:crypto';
import { SoloCommunity } from './runpod.js';
import type { Red } from './red.js';
import type { Guion, PodSimulado } from './simulados.js';
import type { ArchivoRemoto, EstadoPod, NubeGpu } from './tipos.js';

interface PodSim { id: string; nombre: string; estado: EstadoPod }

export interface NubeSimulada extends NubeGpu {
  /** Las llamadas que recibió, en orden: para comprobar qué se hizo y qué no. */
  llamadas(): readonly string[];
}

export function nubeSimulada(o: { guion: Guion; pod: PodSimulado; token: string; red: Red }): NubeSimulada {
  const pods = new Map<string, PodSim>();
  const llamadas: string[] = [];
  const delPod = (ruta: string, init: RequestInit = {}) => o.red.pide('el pod simulado', `${o.pod.base}${ruta}`, { ...init, headers: { authorization: `Bearer ${o.token}` } });
  const exige = (id: string) => {
    const p = pods.get(id);
    if (!p) throw new Error(`pod desconocido: ${id}`);
    return p;
  };
  const disponibilidad = async (gpu: string) => ({
    secure: o.guion.nube.secure.includes(gpu), community: o.guion.nube.community.includes(gpu),
    existencias: o.guion.nube.secure.includes(gpu) ? 'HIGH' : null, tarifaUsdHora: o.guion.tarifa_usd_hora,
  });
  return {
    llamadas: () => llamadas,
    disponibilidad,
    async crea({ nombre, gpu }) {
      llamadas.push(`crea ${gpu}`);
      const d = await disponibilidad(gpu);
      if (!d.secure) throw new SoloCommunity(`RF-39: ${gpu} no está en Secure Cloud${d.community ? ' (solo en Community)' : ''}: no se usa`);
      const id = `pod-sim-${randomUUID().slice(0, 8)}`;
      pods.set(id, { id, nombre, estado: 'encendido' });
      return { id, nube: 'SECURE', gpu, tarifaUsdHora: o.guion.tarifa_usd_hora };
    },
    async estado(id) { return exige(id).estado; },
    async apaga(id) { llamadas.push(`apaga ${id}`); exige(id).estado = 'apagado'; },
    async borra(id) { llamadas.push(`borra ${id}`); exige(id).estado = 'borrado'; },
    async archivos(id) {
      if (exige(id).estado === 'borrado') return [];
      const r = await delPod('/archivos');
      return (await r.json()) as ArchivoRemoto[];
    },
    async borraArchivo(id, ruta) {
      llamadas.push(`borra-archivo ${ruta}`);
      exige(id);
      const r = await delPod(`/archivos?ruta=${encodeURIComponent(ruta)}`, { method: 'DELETE' });
      if (!r.ok) throw new Error(`el pod no borró ${ruta} (${r.status})`);
    },
    async cobrado(id) {
      exige(id);
      return Math.round(((o.pod.paredTotalS() + o.guion.arranque_s) * o.guion.tarifa_usd_hora / 3600) * 1e6) / 1e6;
    },
    async inventario(prefijo) {
      const vivos = [...pods.values()].filter((p) => p.estado !== 'borrado' && p.nombre.startsWith(prefijo));
      return { pods: vivos.length, volumenes: 0 };
    },
  };
}
