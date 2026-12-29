/**
 * La configuración del canal, leída del entorno UNA vez y validada con Zod. Sin ella completa, el
 * canal no arranca (503): no hay valores por defecto para secretos.
 *
 * Guarda de gobierno (AGENTS.md, canales de chat externos): apuntar el transporte a algo que no sea
 * el simulador local (la Graph API o un BSP con su dominio) exige declarar que C3 y C4 están firmados.
 * La decisión vive en el núcleo (`guardaCanalReal`) y su prueba importa este archivo.
 */
import { z } from 'zod';
// Ruta relativa y no `@/`: la prueba de la guarda (tools/ventas-whatsapp/pruebas/agencia-fugas.ts) importa este archivo con node.
import { guardaCanalReal, guardaCustodio } from '../../../../../tools/ventas-whatsapp/dist/meta/guarda.js';

/** Un secreto del entorno: largo mínimo y sin valor por omisión. */
const secreto = z.string().min(16);
const opcional = secreto.optional();
const texto = (minimo: number) => z.string().min(minimo);
/** Una lista que se valida elemento por elemento al leerla (cada token, con su propio mínimo). */
const lista = z.string().optional();
/** Un JSON `{recurso: token}`, solo contra el simulador: se valida al leerlo. El nombre corto es por `audita:secretos`. */
const mapa = z.string().default('{}');
/** La credencial con la que la app le habla al custodio (P-02): 32 caracteres como mínimo, como pide el custodio. */
const credencialCustodio = z.string().min(32).optional();

const esquema = z.object({
  VENTAS_WA_APP_SECRET: secreto,
  VENTAS_WA_VERIFY_TOKEN: secreto,
  VENTAS_WA_FLOW_SECRET: secreto,
  /** Llave privada RSA del endpoint de Flows, PEM en base64. */
  VENTAS_WA_FLOWS_LLAVE: z.string().min(100),
  VENTAS_WA_GRAPH_URL: z.string().url(),
  /**
   * `{"<phone_number_id o dataset_id>": "<token>"}`, SOLO contra el simulador local: los siembra el custodio del
   * laboratorio. Contra Meta va vacío, porque los tokens viven en el custodio (P-02, `guardaCustodio`).
   */
  VENTAS_WA_TOKENS: mapa,
  /** El custodio de los tokens (P-02, el Worker de Cloudflare). Contra Meta es obligatorio. */
  VENTAS_WA_CUSTODIO_URL: z.string().url().optional(),
  VENTAS_WA_CUSTODIO_CREDENCIAL: credencialCustodio,
  VENTAS_WA_PAGOS_URL: z.string().url(),
  VENTAS_WA_PAGOS_SECRETO: secreto,
  /** `pyme_x:<token>,pyme_y:<token>`: el token del panel decide el inquilino. */
  VENTAS_WA_PANEL_TOKENS: texto(3),
  VENTAS_WA_DOMINIOS_LIGA: z.string().default('pagos.simulado.test'),
  VENTAS_WA_LABORATORIO: z.enum(['0', '1']).default('0'),
  VENTAS_WA_C3_C4_FIRMADOS: z.enum(['0', '1']).default('0'),
  VENTAS_WA_A2A_LLAVE: z.string().optional(),
  VENTAS_WA_A2A_SECRETO: z.string().min(16).optional(),
  /** Llave de las huellas de la cadena de hashes (HMAC). Sin ella, no hay cadena y el panel lo dice. */
  VENTAS_WA_TRAZA_LLAVE: z.string().min(16).optional(),
  /** Llave Ed25519 (PEM en base64) que firma las anclas de la cadena. */
  VENTAS_WA_ANCLA_LLAVE: z.string().min(40).optional(),
  /** Token de quien opera la plataforma (altas por BSP, números, factura). Sin él, la página no abre. */
  VENTAS_WA_PLATAFORMA_TOKEN: opcional,
  /**
   * Modo agencia, solo en el laboratorio: `persona:<token>:pyme_a|pyme_b,…`. El token decide la persona, y la lista,
   * los clientes que tiene asignados. En producción la asignación es la de la plataforma t25, no una variable.
   */
  VENTAS_WA_AGENCIA_TOKENS: lista,
});

export interface PersonaAgencia { persona: string; clientes: string[] }
export type Configuracion = z.infer<typeof esquema> & { tokens: Record<string, string>; panel: Map<string, string>; agencia: Map<string, PersonaAgencia> };

let cache: { ok: true; valor: Configuracion } | { ok: false; error: string } | null = null;

export function configuracion(): { ok: true; valor: Configuracion } | { ok: false; error: string } {
  if (cache) return cache;
  const r = esquema.safeParse(process.env);
  if (!r.success) return (cache = { ok: false, error: `canal sin configurar: ${r.error.issues.map((i) => i.path.join('.')).join(', ')}` });
  const guarda = guardaCanalReal(r.data.VENTAS_WA_GRAPH_URL, r.data.VENTAS_WA_C3_C4_FIRMADOS === '1');
  if (guarda) return (cache = { ok: false, error: guarda });
  let tokens: Record<string, string>;
  try { tokens = z.record(z.string(), z.string().min(8)).parse(JSON.parse(r.data.VENTAS_WA_TOKENS)); } catch { return (cache = { ok: false, error: 'VENTAS_WA_TOKENS no es un JSON válido' }); }
  const sinCustodio = guardaCustodio(r.data.VENTAS_WA_GRAPH_URL, { url: r.data.VENTAS_WA_CUSTODIO_URL, credencial: r.data.VENTAS_WA_CUSTODIO_CREDENCIAL }, Object.keys(tokens).length);
  if (sinCustodio) return (cache = { ok: false, error: sinCustodio });
  const panel = new Map<string, string>();
  for (const par of r.data.VENTAS_WA_PANEL_TOKENS.split(',')) {
    const [inquilino, token] = par.split(':');
    if (inquilino && token && token.length >= 16) panel.set(token, inquilino);
  }
  const agencia = new Map<string, PersonaAgencia>();
  for (const trio of (r.data.VENTAS_WA_AGENCIA_TOKENS ?? '').split(',')) {
    const [persona, token, clientes] = trio.split(':');
    if (persona && /^[a-z][a-z0-9_-]{1,30}$/.test(persona) && token && token.length >= 16) agencia.set(token, { persona, clientes: (clientes ?? '').split('|').filter(Boolean) });
  }
  return (cache = { ok: true, valor: { ...r.data, tokens, panel, agencia } });
}
