/**
 * Lo que necesita un proceso del trío para vivir: servir en 127.0.0.1 y leer su configuración del
 * entorno. Los secretos llegan por entorno y no se imprimen nunca.
 */
import { createPrivateKey, createPublicKey, type KeyObject } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { verifyAgentCardSignature, type AgentCardSignatureVerifier } from '@a2a-js/sdk';

async function aRequest(req: IncomingMessage, base: string): Promise<Request> {
  const partes: Buffer[] = [];
  for await (const p of req) partes.push(p as Buffer);
  const cuerpo = partes.length ? Buffer.concat(partes) : undefined;
  const cabeceras = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') cabeceras.set(k, v);
  return new Request(new URL(req.url ?? '/', base), { method: req.method ?? 'GET', headers: cabeceras, ...(cuerpo ? { body: cuerpo } : {}) });
}

async function escribe(res: ServerResponse, r: Response): Promise<void> {
  res.statusCode = r.status;
  r.headers.forEach((v, k) => { res.setHeader(k, v); });
  res.end(Buffer.from(await r.arrayBuffer()));
}

export interface Servidor { readonly puerto: number; cierra(): Promise<void> }

/** Sirve un manejador web. Si el cliente cuelga, la respuesta se pierde y lo demás sigue. */
export function sirve(atiende: (r: Request) => Promise<Response>, puerto = 0): Promise<Servidor> {
  const servidor = createServer((req, res) => {
    const base = `http://127.0.0.1:${(servidor.address() as { port: number }).port}`;
    aRequest(req, base).then(atiende).then((r) => escribe(res, r)).catch((e: unknown) => {
      console.error(`[http] ${e instanceof Error ? e.message : String(e)}`);
      res.statusCode = 500;
      res.end();
    });
  });
  return new Promise((ok, no) => {
    servidor.once('error', no);
    servidor.listen(puerto, '127.0.0.1', () => {
      ok({
        puerto: (servidor.address() as { port: number }).port,
        cierra: () => new Promise((fin) => { servidor.close(() => { fin(); }); servidor.closeAllConnections(); }),
      });
    });
  });
}

export function exigeEntorno(nombre: string): string {
  const v = process.env[nombre];
  if (!v) throw new Error(`falta la variable de entorno ${nombre}`);
  return v;
}

export const llavePrivada = (pem: string): KeyObject => createPrivateKey(pem);

/** Verifica Agent Cards contra las llaves públicas conocidas: `{ kid: pem }`. */
export function verificadorDe(publicas: Readonly<Record<string, string>>): AgentCardSignatureVerifier {
  return verifyAgentCardSignature(async (kid) => {
    const pem = publicas[kid];
    if (!pem) throw new Error('llave desconocida');
    return createPublicKey(pem);
  });
}
