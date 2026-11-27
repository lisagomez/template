/**
 * La limpieza (RF-24) con el lazo `l-sincronizado`: en RunPod no se borra NADA que no esté aquí con su
 * huella verificada. Un clip del pod se borra solo si su intento lo trajo y la huella de la copia local
 * es la misma que la de origen; si no, se queda, el pod se APAGA pero no se termina (terminar borraría
 * su volumen con el clip dentro), y se dice cuál quedó. Los pesos se borran siempre: se pueden volver a
 * bajar. Al final se pide a la API el inventario de la prueba: tiene que dar 0 pods y 0 volúmenes.
 */
import { basename } from 'node:path';
import type { NubeGpu } from './proveedores/tipos.js';
import type { Leido } from './registro.js';

export interface ResultadoLimpieza {
  readonly borrados: readonly string[];
  readonly conservados: readonly { readonly ruta: string; readonly motivo: string }[];
  readonly pod: 'terminado' | 'apagado';
  readonly inventario: { readonly pods: number; readonly volumenes: number };
  readonly limpio: boolean;
}

/** ¿Este clip remoto está aquí, con la misma huella? Se busca por su job (el nombre del archivo en el pod). */
export function verificadoAqui(l: Leido, ruta: string, shaRemoto: string | null): string | null {
  const job = basename(ruta).replace(/\.mp4$/, '');
  const i = l.intentos.find((x) => x.ref_origen === job);
  if (!i) return 'ningún intento del registro trajo este clip';
  if (!shaRemoto) return 'el pod no dio la huella de este clip';
  if (!i.sha256_local) return 'el intento no dejó copia local';
  if (i.sha256_origen !== shaRemoto) return `la huella de origen registrada (${i.sha256_origen ?? 'ninguna'}) no es la del archivo del pod`;
  if (i.sha256_local !== shaRemoto) return 'la copia local no tiene la huella de origen';
  return null;
}

export async function limpia(o: { nube: NubeGpu; podId: string; prefijo: string; leido: Leido }): Promise<ResultadoLimpieza> {
  const borrados: string[] = [];
  const conservados: { ruta: string; motivo: string }[] = [];
  for (const a of await o.nube.archivos(o.podId)) {
    const motivo = a.clase === 'clip' ? verificadoAqui(o.leido, a.ruta, a.sha256) : null;
    if (motivo) { conservados.push({ ruta: a.ruta, motivo }); continue; }
    await o.nube.borraArchivo(o.podId, a.ruta);
    borrados.push(a.ruta);
  }
  let pod: ResultadoLimpieza['pod'];
  if (conservados.length) {
    await o.nube.apaga(o.podId);
    pod = 'apagado';
  } else {
    await o.nube.borra(o.podId);
    pod = 'terminado';
  }
  const inventario = await o.nube.inventario(o.prefijo);
  return { borrados, conservados, pod, inventario, limpio: conservados.length === 0 && inventario.pods === 0 && inventario.volumenes === 0 };
}
