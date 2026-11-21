/**
 * El cliente del servidor del banco DENTRO del pod: el mismo para los dos motores abiertos. Protocolo
 * propio, con token de un solo uso por corrida (el proxy de RunPod es público):
 *
 *   POST   /trabajos             → 202 { id }        un clip; el pod escribe su actividad (la lee el vigilante)
 *   GET    /trabajos/{id}        → { estado, pared_s, gpu_s, carga_s, vram_max_mb, sha256, motivo }
 *   GET    /trabajos/{id}/clip   → los bytes del clip
 *   GET    /salud                → { latido, en_curso }   el último latido del vigilante
 *   GET    /archivos             → [{ ruta, sha256, clase }]
 *   DELETE /archivos?ruta=…      → 204
 *
 * Es asíncrono porque el proxy corta a los 100 s. El clip se TRAE al terminar y su huella se compara
 * con la de origen: una copia que no coincide no es un clip fallido, es un clip que no se puede borrar
 * allá (`CopiaNoCoincide` detiene la corrida antes de la limpieza).
 *
 * El costo de un intento sale de los segundos de pared del trabajo en el pod por la tarifa del pod
 * (origen «tarifa»): la cifra cobrada llega con la facturación y el informe la reparte. Si el pod o la
 * conexión se caen a medio clip, cuentan los segundos hasta el corte (RF-18, RF-20).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { sha256Archivo } from '../medios.js';
import { DESCONOCIDO, type Costo } from '../tipos.js';
import type { Red } from './red.js';
import { FalloProveedor, type MotorVideo, type PeticionClip, type RespuestaClip } from './tipos.js';

export class CopiaNoCoincide extends Error {
  override readonly name = 'CopiaNoCoincide';
}

export interface OpcionesMotorPod {
  readonly id: string;
  readonly aceptaFotograma: boolean;
  readonly red: Red;
  readonly base: () => string;
  readonly token: () => string;
  /** USD por segundo del pod encendido, o `null` si no se sabe. */
  readonly tarifaUsdS: () => number | null;
  readonly pausaMs?: number;
  readonly plazoMs?: number;
  readonly reloj?: () => number;
}

interface EstadoTrabajo { estado: string; motivo?: string; pared_s?: number; gpu_s?: number; vram_max_mb?: number; sha256?: string; parametros?: Record<string, unknown> }

const dormir = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });

export function motorPod(o: OpcionesMotorPod): MotorVideo {
  const reloj = o.reloj ?? Date.now;
  const cabeceras = () => ({ authorization: `Bearer ${o.token()}`, 'content-type': 'application/json' });
  const costoDe = (segundos: number | null, ref: string | null): Costo => {
    const t = o.tarifaUsdS();
    return segundos === null || t === null ? { ...DESCONOCIDO } : { usd: Math.round(segundos * t * 1e6) / 1e6, origen: 'tarifa', ref };
  };
  const pide = async (ruta: string, init: RequestInit = {}) => o.red.pide(`el pod de ${o.id}`, `${o.base()}${ruta}`, { ...init, headers: cabeceras() });

  async function espera(id: string, inicio: number): Promise<EstadoTrabajo> {
    const limite = inicio + (o.plazoMs ?? 3_600_000);
    for (;;) {
      let e: EstadoTrabajo;
      try {
        const r = await pide(`/trabajos/${id}`);
        if (!r.ok) throw new Error(`el pod respondió ${r.status}`);
        e = (await r.json()) as EstadoTrabajo;
      } catch (err) {
        const s = (reloj() - inicio) / 1000;
        throw new FalloProveedor(`se perdió el pod o la conexión a medio clip: ${err instanceof Error ? err.message : String(err)}`, { costo: costoDe(s, id), refOrigen: id });
      }
      if (e.estado === 'listo' || e.estado === 'fallo') return e;
      if (reloj() > limite) throw new FalloProveedor('el clip no terminó en el plazo', { costo: costoDe((reloj() - inicio) / 1000, id), refOrigen: id });
      await dormir(o.pausaMs ?? 2_000);
    }
  }

  async function trae(id: string, destino: string, shaOrigen: string): Promise<string> {
    for (let i = 0; i < 2; i += 1) {
      const r = await pide(`/trabajos/${id}/clip`);
      if (!r.ok) continue;
      writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
      const local = await sha256Archivo(destino);
      if (local === shaOrigen) return local;
    }
    throw new CopiaNoCoincide(`el clip ${id} no se pudo traer con la huella de origen ${shaOrigen}: no se borra en el pod`);
  }

  return {
    id: o.id,
    aceptaFotograma: o.aceptaFotograma,
    async genera(p: PeticionClip, destino: string): Promise<RespuestaClip> {
      const inicio = reloj();
      const cuerpo = {
        task_id: p.taskId, intento: p.intento, motor: o.id, escena: p.toma.escena, formato: p.toma.formato,
        prompt: p.prompt, ancho: p.ancho, alto: p.alto, duracion_s: p.duracionS,
        semilla: p.semilla, parametros: p.parametros,
        fotograma: p.fotograma ? { sha256: p.fotograma.sha256, b64: readFileSync(p.fotograma.ruta).toString('base64') } : null,
      };
      o.red.exige(`el pod de ${o.id}`); // dry-run: no es un fallo del proveedor, detiene la corrida
      const r = await pide('/trabajos', { method: 'POST', body: JSON.stringify(cuerpo) }).catch((err: unknown) => {
        throw new FalloProveedor(`el pod no recibió el trabajo: ${err instanceof Error ? err.message : String(err)}`, { costo: costoDe((reloj() - inicio) / 1000, null), gpuSegundos: 0 });
      });
      // Rechazado antes de crear el trabajo: la GPU no trabajó (0 s); el pod encendido sin clip lo cuenta el conductor aparte.
      if (!r.ok) throw new FalloProveedor(`el pod rechazó el trabajo (${r.status})`, { costo: costoDe((reloj() - inicio) / 1000, null), gpuSegundos: 0 });
      const { id } = (await r.json()) as { id: string };
      const e = await espera(id, inicio);
      const costo = costoDe(e.pared_s ?? null, id);
      if (e.estado === 'fallo' || !e.sha256) throw new FalloProveedor(e.motivo ?? 'el pod no entregó clip', { costo, refOrigen: id, gpuSegundos: e.gpu_s ?? null });
      await trae(id, destino, e.sha256);
      return {
        refOrigen: id, sha256Origen: e.sha256, gpuSegundos: e.gpu_s ?? null, vramMaxMb: e.vram_max_mb ?? null, esperaS: null, costo,
        ...(e.parametros ? { parametrosEfectivos: e.parametros } : {}),
      };
    },
  };
}
