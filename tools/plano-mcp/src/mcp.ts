/**
 * El servidor MCP de Plano (spec 016, fase 8, RF-58): las herramientas de `herramientas.ts` por stdio, en JSON-RPC 2.0
 * de una línea por mensaje (`initialize`, `ping`, `tools/list`, `tools/call`). Sin dependencias más que zod, como el
 * puente MCP del extractor documental.
 *
 * Lo que tiene: la dirección de la app y la credencial de un agente de un negocio, del entorno. Lo que no tiene: ninguna
 * llave de la galería, de la base ni del trío. Todo lo decide Plano con esa credencial; un error de Plano vuelve como un
 * resultado con `isError`, con su motivo en palabras, para que el agente decida qué sigue.
 *
 * La salida estándar es del protocolo: lo demás va a la de errores, y nunca la credencial.
 */
import { createInterface } from 'node:readline';
import { ErrorPlano, creaCliente, type ClientePlano } from './cliente.ts';
import { HERRAMIENTAS, esquemaJson, porNombre, validaEntrada } from './herramientas.ts';

export const VERSIONES = ['2025-06-18', '2025-03-26', '2024-11-05'] as const;
const SERVIDOR = { name: 'plano', title: 'Plano: landings y videos por agente', version: '0.1.0' };
const INSTRUCCIONES = 'Plano genera, ajusta y revisa landing pages y videos del negocio de esta credencial. Un agente propone: aprobar, publicar y descargar un video lo hace una persona con el permiso. Empieza con plano_paginas.';

interface Peticion { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown }
type Respuesta = Record<string, unknown> | null;

const resultado = (id: unknown, result: unknown) => ({ jsonrpc: '2.0', id, result });
const fallo = (id: unknown, code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
const texto = (datos: unknown, isError = false) => ({ content: [{ type: 'text', text: typeof datos === 'string' ? datos : JSON.stringify(datos, null, 2) }], ...(isError ? { isError: true } : {}) });

/** Una herramienta llamada: su resultado, o el motivo de Plano (o de la entrada) como resultado con error. */
export async function llama(cliente: ClientePlano, nombre: unknown, argumentos: unknown) {
  const h = typeof nombre === 'string' ? porNombre.get(nombre) : undefined;
  if (!h) return texto(`No existe la herramienta ${String(nombre)}. Las que hay: ${HERRAMIENTAS.map((x) => x.nombre).join(', ')}.`, true);
  const e = validaEntrada(h, argumentos);
  if (!e.ok) return texto(`Entrada de ${h.nombre}: ${e.motivo}`, true);
  try {
    return texto(await h.ejecuta(cliente, e.datos));
  } catch (x) {
    if (x instanceof ErrorPlano) return texto(`Plano dijo que no (${x.estado || 'sin conexión'}): ${x.message}`, true);
    return texto(`No se pudo: ${x instanceof Error ? x.message : String(x)}`, true);
  }
}

/** Un mensaje del cliente MCP. `null`: era una notificación, no se contesta. */
export async function atiende(cliente: ClientePlano, p: Peticion): Promise<Respuesta> {
  const notificacion = p.id === undefined;
  if (p.jsonrpc !== '2.0' || typeof p.method !== 'string') return notificacion ? null : fallo(p.id, -32600, 'petición JSON-RPC inválida');
  const params = (p.params ?? {}) as { protocolVersion?: unknown; name?: unknown; arguments?: unknown };
  switch (p.method) {
    case 'initialize': {
      const pedida = typeof params.protocolVersion === 'string' ? params.protocolVersion : '';
      const version = (VERSIONES as readonly string[]).includes(pedida) ? pedida : VERSIONES[0];
      return resultado(p.id, { protocolVersion: version, capabilities: { tools: { listChanged: false } }, serverInfo: SERVIDOR, instructions: INSTRUCCIONES });
    }
    case 'ping': return resultado(p.id, {});
    case 'tools/list':
      return resultado(p.id, { tools: HERRAMIENTAS.map((h) => ({ name: h.nombre, description: h.descripcion, inputSchema: esquemaJson(h) })) });
    case 'tools/call': return resultado(p.id, await llama(cliente, params.name, params.arguments));
    default:
      if (p.method.startsWith('notifications/')) return null;
      return notificacion ? null : fallo(p.id, -32601, `método no soportado: ${p.method}`);
  }
}

/** Escucha por stdin y contesta por stdout, una línea por mensaje, en orden. */
export function sirve(cliente: ClientePlano, entrada: NodeJS.ReadableStream = process.stdin, salida: NodeJS.WritableStream = process.stdout): Promise<void> {
  const lineas = createInterface({ input: entrada, crlfDelay: Infinity });
  let cola = Promise.resolve();
  lineas.on('line', (linea) => {
    if (!linea.trim()) return;
    cola = cola.then(async () => {
      let p: Peticion;
      try { p = JSON.parse(linea) as Peticion; } catch { salida.write(`${JSON.stringify(fallo(null, -32700, 'JSON inválido'))}\n`); return; }
      const r = await atiende(cliente, p).catch((e: unknown) => fallo(p.id, -32603, e instanceof Error ? e.message : String(e)));
      if (r) salida.write(`${JSON.stringify(r)}\n`);
    });
  });
  return new Promise((ok) => { lineas.on('close', () => { void cola.then(() => { ok(); }); }); });
}

export { creaCliente };
