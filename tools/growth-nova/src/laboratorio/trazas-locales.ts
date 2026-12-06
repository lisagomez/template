/**
 * Las trazas de un comando del CLI de anuncios (PRP-024, fase 5): el colector de la plataforma en `127.0.0.1`, con un
 * secreto efímero que no se imprime ni se guarda, y el JSONL en `GROWTH_NOVA_HOME/trazas/`, fuera del repo.
 *
 * Dos trazadores, el del CLI y el del agente, cada uno con su contexto asíncrono: el span del agente solo cuelga del
 * CLI si el `traceparent` cruzó por HTTP. Con un trazador compartido, el contexto del proceso lo uniría aunque la
 * cabecera no viajara, y la prueba del árbol no vería nada.
 */
import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { servidorColector, trazador } from '../../../plataforma/dist/obs/index.js';
import { acotado, type ObsAcotado } from '../anuncios/trazas.js';

export interface TrazasLocales {
  readonly archivo: string;
  /** Dónde escucha el colector: siempre `127.0.0.1`. */
  readonly url: string;
  readonly cli: ObsAcotado;
  readonly agente: ObsAcotado;
  /** Todo lo que se tiró por el camino: la lista cerrada, la de la plataforma y la del colector. */
  descartados(): number;
  /** Manda lo pendiente y apaga el colector. */
  cierra(): Promise<void>;
}

export const ARCHIVO_DE_TRAZAS = 'anuncios.jsonl';

export async function levantaTrazas(dir: string): Promise<TrazasLocales> {
  const archivo = join(dir, ARCHIVO_DE_TRAZAS);
  const secreto = randomBytes(24).toString('base64url');
  const colector = servidorColector({ archivo, secreto });
  await new Promise<void>((ok, no) => { colector.once('error', no); colector.listen(0, '127.0.0.1', () => ok()); });
  const enSocket = colector.address() as AddressInfo; // la dirección del socket, no un literal: la prueba lee lo real
  const url = `http://${enSocket.address}:${enSocket.port}`;
  const crudos = [trazador({ servicio: 'growth-nova-cli', colector: url, secreto }), trazador({ servicio: 'growth-nova-agente', colector: url, secreto })] as const;
  const [cli, agente] = [acotado(crudos[0]), acotado(crudos[1])];
  return {
    archivo, url, cli, agente,
    descartados: () => cli.descartados() + agente.descartados() + crudos[0].descartados() + crudos[1].descartados() + colector.descartados(),
    async cierra() {
      for (const t of crudos) await t.vacia();
      await new Promise<void>((ok) => { colector.close(() => ok()); colector.closeAllConnections(); });
    },
  };
}
