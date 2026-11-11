/** Lo que comparten las rutas JSON de la galería: responder y leer un cuerpo con tope. */
import type { IncomingMessage, ServerResponse } from 'node:http';

export const TOPE_CUERPO = 16_384;

export function responde(res: ServerResponse, status: number, cuerpo: unknown): void {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(cuerpo));
}

/** El cuerpo como JSON, o `null` si pasa del tope o no es JSON: quien llama lo valida con Zod. */
export async function leeJson(req: IncomingMessage): Promise<unknown> {
  const partes: Buffer[] = [];
  let largo = 0;
  for await (const p of req) {
    largo += (p as Buffer).length;
    if (largo > TOPE_CUERPO) return null;
    partes.push(p as Buffer);
  }
  try { return JSON.parse(Buffer.concat(partes).toString('utf8')); } catch { return null; }
}
