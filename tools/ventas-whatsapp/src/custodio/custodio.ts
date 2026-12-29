/**
 * El custodio de los tokens (P-02, TAR-29; decidido por el laboratorio el 2026-12-28: Cloudflare, el custodio envía y
 * el token del usuario de sistema vence a los 60 días). Es el único que abre el token de negocio de un cliente, y el
 * que llama a Meta con él. La app le pide envíos y nunca recibe un token:
 *  - del canje del código de alta recibe una REFERENCIA (`custodio:p:…`), que sirve el resto del alta;
 *  - de la bóveda, otra (`custodio:waba:…`), que no abre nada fuera del custodio.
 * Cada apertura queda en el registro: qué compartimento, qué operación, quién la pidió y cuándo. Ni el token ni el
 * contenido del mensaje entran al registro.
 *
 * El mismo núcleo corre en el laboratorio (en memoria, contra el simulador) y en el Worker de Cloudflare
 * (`custodio/worker.mjs`, un Durable Object por cliente). Las llaves maestras, el lado de Meta, los compartimentos y
 * el registro se inyectan.
 *
 * La PUERTA DE PRUEBA (decidida por el laboratorio el 2026-12-29) es la única vía por la que un token entra por HTTP:
 * el token temporal del número de prueba de Meta, sembrado por administración, para la prueba que autoriza el
 * Anexo A de la AISIA del borde. Viene cerrada; abierta, el custodio no acepta ningún cliente real (ni canje ni
 * guarda), y no se usa si ya guarda uno. Lo sembrado por ella vence a las 24 h, como el token temporal de Meta.
 */
import { DIA, type Reloj } from '../comun/base.js';
import type { ClienteGraph } from '../meta/graph.js';
import type { BovedaTokens, GraphBsp } from '../bsp/alta.js';
import { abre, aleatorioBase64url, cierra, llaveMaestraNueva, type LlavesMaestras, type Sobre } from './cifrado.js';

export const PREFIJO_REFERENCIA = 'custodio:';
/** La referencia de un canje sirve el resto del alta: el código vive 5 min y el alta sigue unos pasos más. */
export const VIDA_REFERENCIA_CANJE_MS = 15 * 60_000;
/** Decisión del laboratorio (2026-12-28): el token del usuario de sistema vence a los 60 días, no es permanente. */
export const VIDA_TOKEN_SISTEMA_MS = 60 * DIA;
/** El aviso para renovarlo llega una semana antes. */
export const AVISO_TOKEN_SISTEMA_MS = 7 * DIA;
/** Los compartimentos de la puerta de prueba: nunca chocan con los de un cliente (`waba:`). */
export const PREFIJO_PRUEBA = 'prueba:';
/** Lo sembrado por la puerta de prueba dura lo que el token temporal de Meta: 24 h. */
export const VIDA_SIEMBRA_PRUEBA_MS = DIA;

export interface Compartimento { sobre?: Sobre; alias?: string; venceEn?: number; creadoEn: number }

export interface Compartimentos {
  lee(id: string): Promise<Compartimento | undefined>;
  guarda(id: string, c: Compartimento): Promise<void>;
  borra(id: string): Promise<void>;
  ids(): Promise<string[]>;
  /** El índice: qué compartimento usa un número (`phone_number_id`) o un dataset. */
  dueno(recurso: string): Promise<string | undefined>;
  asocia(recurso: string, id: string): Promise<void>;
  /** Quita del índice todo lo que apunta a `id`. */
  desasocia(id: string): Promise<void>;
}

export interface Apertura { instante: number; compartimento: string; operacion: string; solicitante: string; ok: boolean }

export interface RegistroAperturas {
  anota(a: Apertura): Promise<void>;
  lista(compartimento?: string): Promise<Apertura[]>;
}

/** Lo que el custodio usa del lado de Meta: un cliente de Graph por token y las llamadas del alta. */
export interface LadoMeta {
  graph(token: string): ClienteGraph;
  bsp: GraphBsp;
}

export interface OpcionesCustodio {
  llaves: LlavesMaestras;
  meta: LadoMeta;
  reloj: Reloj;
  compartimentos?: Compartimentos;
  aperturas?: RegistroAperturas;
  /** Cuándo vence el token del usuario de sistema, si el lado de Meta usa uno. Sin fecha no se acepta. */
  tokenSistemaVenceEn?: number;
  /** El sufijo aleatorio de las referencias de canje (por omisión, 18 bytes de Web Crypto). */
  aleatorio?: () => string;
  /**
   * La llave de los seudónimos (32 bytes en base64), aparte de las maestras: condición 2 de la AISIA del modo agencia.
   * La app pide el seudónimo y nunca recibe la llave; rotarla cambia todos los seudónimos.
   */
  llaveSeudonimos?: string;
  /** La puerta de prueba, abierta (por omisión, cerrada). Ver la cabecera de este archivo. */
  puertaDePrueba?: boolean;
}

export function compartimentosEnMemoria(): Compartimentos {
  const m = new Map<string, Compartimento>();
  const indice = new Map<string, string>();
  return {
    async lee(id) { const c = m.get(id); return c ? structuredClone(c) : undefined; },
    async guarda(id, c) { m.set(id, structuredClone(c)); },
    async borra(id) { m.delete(id); },
    async ids() { return [...m.keys()]; },
    async dueno(r) { return indice.get(r); },
    async asocia(r, id) { indice.set(r, id); },
    async desasocia(id) { for (const [r, d] of indice) if (d === id) indice.delete(r); },
  };
}

export function aperturasEnMemoria(): RegistroAperturas {
  const l: Apertura[] = [];
  return {
    async anota(a) { l.push({ ...a }); },
    async lista(c) { return l.filter((a) => c === undefined || a.compartimento === c).map((a) => ({ ...a })); },
  };
}

const idDeWaba = (wabaId: string) => `waba:${wabaId}`;
const referencia = (id: string) => `${PREFIJO_REFERENCIA}${id}`;
const idDeReferencia = (ref: string) => (ref.startsWith(PREFIJO_REFERENCIA) ? ref.slice(PREFIJO_REFERENCIA.length) : undefined);
const SIN_TOKENS = 'el custodio no recibe tokens: solo sus referencias';
const CON_PUERTA = 'con la puerta de prueba abierta no entra ningún cliente real: ciérrala antes';

type Abierto = { id: string; token: string } | { error: string };

export function creaCustodio(o: OpcionesCustodio) {
  if (o.tokenSistemaVenceEn !== undefined && o.tokenSistemaVenceEn - o.reloj() > VIDA_TOKEN_SISTEMA_MS + DIA) {
    throw new Error('el token del usuario de sistema vence a los 60 días como mucho (decisión del laboratorio, 2026-12-28)');
  }
  const comp = o.compartimentos ?? compartimentosEnMemoria();
  const aper = o.aperturas ?? aperturasEnMemoria();
  const aleatorio = o.aleatorio ?? (() => aleatorioBase64url(18));
  const anota = (compartimento: string, operacion: string, solicitante: string, ok: boolean) =>
    aper.anota({ instante: o.reloj(), compartimento, operacion, solicitante, ok });

  /** Sigue un alias una sola vez y tira lo vencido. */
  async function resuelve(id: string, saltos = 0): Promise<{ id: string; c: Compartimento } | undefined> {
    const c = await comp.lee(id);
    if (!c) return undefined;
    if (c.venceEn !== undefined && c.venceEn <= o.reloj()) { await comp.borra(id); return undefined; }
    if (c.alias) return saltos === 0 ? resuelve(c.alias, 1) : undefined;
    return { id, c };
  }

  async function abreToken(id: string, operacion: string, solicitante: string): Promise<Abierto> {
    const r = await resuelve(id);
    const token = r?.c.sobre ? await abre(o.llaves, r.id, r.c.sobre) : undefined;
    await anota(r?.id ?? id, operacion, solicitante, token !== undefined);
    return token !== undefined && r ? { id: r.id, token } : { error: `el custodio no tiene un token para ${id}` };
  }

  let hmacSeudonimos: Promise<CryptoKey> | undefined;
  /** `cliente:<8 hex>`, el formato de siempre, con la llave que solo el custodio tiene. Se anota sin el teléfono. */
  async function seudonimo(solicitante: string, inquilino: string, waId: string): Promise<string> {
    if (!o.llaveSeudonimos) throw new Error('el custodio no tiene la llave de los seudónimos');
    const b64 = o.llaveSeudonimos;
    hmacSeudonimos ??= globalThis.crypto.subtle.importKey('raw', Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const firma = new Uint8Array(await globalThis.crypto.subtle.sign('HMAC', await hmacSeudonimos, new TextEncoder().encode(`contacto|${inquilino}|${waId}`)));
    await anota(`seudonimos:${inquilino}`, 'seudonimo', solicitante, true);
    return `cliente:${[...firma.slice(0, 4)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
  }

  function para(solicitante: string) {
    const porRecurso = async (recurso: string, operacion: string): Promise<Abierto> => {
      const id = await comp.dueno(recurso);
      if (id) return abreToken(id, operacion, solicitante);
      await anota(`recurso:${recurso}`, operacion, solicitante, false);
      return { error: `el recurso ${recurso} no tiene compartimento en el custodio` };
    };
    const porReferencia = async (ref: string, operacion: string): Promise<Abierto> => {
      const id = idDeReferencia(ref);
      return id ? abreToken(id, operacion, solicitante) : { error: SIN_TOKENS };
    };
    return {
      graph: graphPorCustodio(o.meta, porRecurso),
      bsp: bspPorCustodio(o, porReferencia, async (id, token) => {
        await comp.guarda(id, { sobre: await cierra(o.llaves, id, token), venceEn: o.reloj() + VIDA_REFERENCIA_CANJE_MS, creadoEn: o.reloj() });
        await anota(id, 'canjea_codigo', solicitante, true);
      }, aleatorio),
      boveda: bovedaPorCustodio(o, comp, resuelve, abreToken, anota, solicitante),
      seudonimo: (inquilino: string, waId: string) => seudonimo(solicitante, inquilino, waId),
    };
  }

  /** Un compartimento que no es de la puerta de prueba y sigue vivo: un cliente real (o su alta a medias). */
  async function hayClienteReal(): Promise<boolean> {
    for (const id of await comp.ids()) if (!id.startsWith(PREFIJO_PRUEBA) && (await resuelve(id))) return true;
    return false;
  }

  return {
    para,
    /**
     * La puerta de prueba: siembra el token temporal del número de prueba de Meta, por administración. Se niega si la
     * puerta está cerrada, si el custodio ya guarda un cliente real, si esa WABA ya tiene token de prueba o si el número
     * ya es de otro compartimento. Devuelve dónde quedó y cuándo vence, nunca el token.
     */
    async siembraDePrueba(solicitante: string, wabaId: string, phoneNumberId: string, token: string): Promise<{ compartimento: string; venceEn: number }> {
      if (!o.puertaDePrueba) throw new Error('la puerta de prueba está cerrada');
      if (!wabaId || !phoneNumberId || !token) throw new Error('la siembra de prueba pide wabaId, phoneNumberId y token');
      if (token.startsWith(PREFIJO_REFERENCIA)) throw new Error('eso es una referencia del custodio, no un token de Meta');
      if (await hayClienteReal()) throw new Error('el custodio ya guarda un cliente real: la puerta de prueba no se usa');
      const id = `${PREFIJO_PRUEBA}${wabaId}`;
      if (await resuelve(id)) throw new Error(`ya hay un token de prueba para ${wabaId}: retíralo antes`);
      const dueno = await comp.dueno(phoneNumberId);
      if (dueno && (await resuelve(dueno))) throw new Error(`el número ${phoneNumberId} ya es de otro compartimento`);
      const venceEn = o.reloj() + VIDA_SIEMBRA_PRUEBA_MS;
      await comp.guarda(id, { sobre: await cierra(o.llaves, id, token), venceEn, creadoEn: o.reloj() });
      await comp.asocia(phoneNumberId, id);
      await anota(id, 'siembra_prueba', solicitante, true);
      return { compartimento: id, venceEn };
    },
    /** Retira lo sembrado por la puerta de prueba. Funciona aunque ya esté cerrada: limpiar siempre se puede. */
    async retiraPrueba(solicitante: string, wabaId: string): Promise<boolean> {
      const id = `${PREFIJO_PRUEBA}${wabaId}`;
      const habia = (await comp.lee(id)) !== undefined;
      await comp.desasocia(id);
      await comp.borra(id);
      await anota(id, 'retira_prueba', solicitante, habia);
      return habia;
    },
    /**
     * El laboratorio siembra los tokens del simulador, dentro del proceso. Por HTTP solo entra el token del número de
     * prueba, por `siembraDePrueba`.
     */
    async siembra(compartimento: string, token: string, recursos: string[]): Promise<void> {
      await comp.guarda(compartimento, { sobre: await cierra(o.llaves, compartimento, token), creadoEn: o.reloj() });
      for (const r of recursos) await comp.asocia(r, compartimento);
    },
    /**
     * Vuelve a cerrar con la llave activa los sobres que siguen cerrados con una vieja. Así se rota: se despliega el
     * juego nuevo (la activa nueva más las viejas), se llama a `recierra` y después se quitan las viejas.
     */
    async recierra(): Promise<{ recerrados: number; sinAbrir: string[] }> {
      let recerrados = 0;
      const sinAbrir: string[] = [];
      for (const id of await comp.ids()) {
        const c = await comp.lee(id);
        if (!c?.sobre || c.sobre.v === o.llaves.activa) continue;
        const claro = await abre(o.llaves, id, c.sobre);
        if (claro === undefined) { sinAbrir.push(id); continue; }
        await comp.guarda(id, { ...c, sobre: await cierra(o.llaves, id, claro) });
        recerrados++;
      }
      return { recerrados, sinAbrir };
    },
    aperturas: (compartimento?: string) => aper.lista(compartimento),
    /**
     * Cuántos clientes tienen token y cuánto le queda al token del usuario de sistema. Con la puerta de prueba abierta,
     * lo dice, y cuenta aparte lo sembrado por ella.
     */
    async estado(): Promise<{ compartimentos: number; tokenSistema?: { venceEn: number; dias: number; aviso: boolean }; puertaDePrueba?: true; pruebas?: number }> {
      const todos = (await comp.ids()).filter((id) => !id.startsWith('p:'));
      const pruebas = todos.filter((id) => id.startsWith(PREFIJO_PRUEBA)).length;
      const e = {
        compartimentos: todos.length - pruebas,
        ...(o.puertaDePrueba ? { puertaDePrueba: true as const } : {}),
        ...(pruebas > 0 ? { pruebas } : {}),
      };
      if (o.tokenSistemaVenceEn === undefined) return e;
      const resta = o.tokenSistemaVenceEn - o.reloj();
      return { ...e, tokenSistema: { venceEn: o.tokenSistemaVenceEn, dias: Math.floor(resta / DIA), aviso: resta <= AVISO_TOKEN_SISTEMA_MS } };
    },
  };
}

export type Custodio = ReturnType<typeof creaCustodio>;
export type FachadaCustodio = ReturnType<Custodio['para']>;

/**
 * El custodio del laboratorio: dentro del proceso, con una llave maestra que muere con él, sembrado con los tokens del
 * simulador (`VENTAS_WA_TOKENS`). La configuración solo deja armarlo contra el simulador local (`guardaCustodio`).
 */
export function custodioDelLaboratorio(o: { tokens: Record<string, string>; meta: LadoMeta; reloj: Reloj }): FachadaCustodio {
  const c = creaCustodio({ llaves: { activa: 'lab', llaves: { lab: llaveMaestraNueva() } }, llaveSeudonimos: llaveMaestraNueva(), meta: o.meta, reloj: o.reloj });
  const listo = Promise.all(Object.entries(o.tokens).map(([recurso, token]) => c.siembra(`lab:${recurso}`, token, [recurso])));
  const f = c.para('app');
  return { graph: trasSembrar(f.graph, listo), bsp: trasSembrar(f.bsp, listo), boveda: trasSembrar(f.boveda, listo), seudonimo: f.seudonimo };
}

/** Cada método espera a que la siembra termine: el primer mensaje puede llegar antes. */
function trasSembrar<T extends object>(obj: T, listo: Promise<unknown>): T {
  return new Proxy(obj, {
    get(objetivo, clave) {
      const v: unknown = Reflect.get(objetivo, clave);
      return typeof v === 'function' ? async (...args: unknown[]) => { await listo; return (v as (...a: unknown[]) => unknown).apply(objetivo, args); } : v;
    },
  });
}

/** Los envíos de la app: el custodio busca el compartimento del número o del dataset y llama a Meta con su token. */
function graphPorCustodio(meta: LadoMeta, porRecurso: (recurso: string, operacion: string) => Promise<Abierto>): ClienteGraph {
  return {
    async enviaMensaje(recurso, cuerpo) {
      const t = await porRecurso(recurso, 'envia_mensaje');
      return 'error' in t ? { ok: false, codigo: 0, error: t.error } : meta.graph(t.token).enviaMensaje(recurso, cuerpo);
    },
    async marcaLeido(recurso, wamid) {
      const t = await porRecurso(recurso, 'marca_leido');
      return 'error' in t ? false : meta.graph(t.token).marcaLeido(recurso, wamid);
    },
    async creaQr(recurso, mensaje, formato) {
      const t = await porRecurso(recurso, 'crea_qr');
      return 'error' in t ? { ok: false, error: t.error } : meta.graph(t.token).creaQr(recurso, mensaje, formato);
    },
    async enviaEventos(recurso, eventos) {
      const t = await porRecurso(recurso, 'envia_eventos');
      return 'error' in t ? { ok: false, codigo: 0, error: t.error } : meta.graph(t.token).enviaEventos(recurso, eventos);
    },
  };
}

/** Las llamadas del alta, con referencias donde Meta pide el token. */
function bspPorCustodio(
  o: OpcionesCustodio, porReferencia: (ref: string, operacion: string) => Promise<Abierto>,
  guardaCanje: (id: string, token: string) => Promise<void>, aleatorio: () => string,
): GraphBsp {
  return {
    async canjeaCodigo(code) {
      // Con la puerta de prueba abierta ni siquiera se pide el token a Meta.
      if (o.puertaDePrueba) return { ok: false, error: CON_PUERTA };
      const r = await o.meta.bsp.canjeaCodigo(code);
      if (!r.ok) return r;
      const id = `p:${aleatorio()}`;
      await guardaCanje(id, r.token);
      return { ok: true, token: referencia(id) };
    },
    async suscribe(wabaId, ref) {
      const t = await porReferencia(ref, 'suscribe');
      return 'error' in t ? { ok: false, error: t.error } : o.meta.bsp.suscribe(wabaId, t.token);
    },
    async desuscribe(wabaId, ref) {
      const t = await porReferencia(ref, 'desuscribe');
      return 'error' in t ? { ok: false } : o.meta.bsp.desuscribe(wabaId, t.token);
    },
    comparteCredito: (lineaId, wabaId, moneda) => o.meta.bsp.comparteCredito(lineaId, wabaId, moneda),
    // El número y los datasets quedan asociados al cerrar el alta (`boveda.asocia`), también con coexistencia.
    async registra(phoneNumberId, pin, ref) {
      const t = await porReferencia(ref, 'registra');
      return 'error' in t ? { ok: false, codigo: 0, error: t.error } : o.meta.bsp.registra(phoneNumberId, pin, t.token);
    },
    async telefonoDe(phoneNumberId, ref) {
      const t = await porReferencia(ref, 'telefono_de');
      return 'error' in t ? undefined : o.meta.bsp.telefonoDe(phoneNumberId, t.token);
    },
  };
}

/** La bóveda vista desde la app: guarda ata una referencia a su WABA, lee devuelve otra referencia, revoca borra. */
function bovedaPorCustodio(
  o: OpcionesCustodio, comp: Compartimentos,
  resuelve: (id: string) => Promise<{ id: string; c: Compartimento } | undefined>,
  abreToken: (id: string, operacion: string, solicitante: string) => Promise<Abierto>,
  anota: (compartimento: string, operacion: string, solicitante: string, ok: boolean) => Promise<void>, solicitante: string,
): BovedaTokens {
  return {
    async guarda(wabaId, ref) {
      if (o.puertaDePrueba) throw new Error(CON_PUERTA);
      const id = idDeReferencia(ref);
      if (!id) throw new Error(SIN_TOKENS);
      const t = await abreToken(id, 'guarda', solicitante);
      if ('error' in t) throw new Error(t.error);
      const destino = idDeWaba(wabaId);
      if (t.id === destino) return;
      await comp.guarda(destino, { sobre: await cierra(o.llaves, destino, t.token), creadoEn: o.reloj() });
      // La referencia del canje sigue sirviendo el resto del alta (registrar el número), ya como alias.
      const previo = await comp.lee(t.id);
      await comp.guarda(t.id, { alias: destino, venceEn: previo?.venceEn ?? o.reloj() + VIDA_REFERENCIA_CANJE_MS, creadoEn: o.reloj() });
    },
    async lee(wabaId) {
      const r = await resuelve(idDeWaba(wabaId));
      return r?.c.sobre ? referencia(r.id) : undefined;
    },
    async revoca(wabaId) {
      const id = idDeWaba(wabaId);
      await comp.desasocia(id);
      await comp.borra(id);
      await anota(id, 'revoca', solicitante, true);
    },
    async asocia(wabaId, recursos) {
      for (const r of recursos.filter(Boolean)) await comp.asocia(r, idDeWaba(wabaId));
    },
  };
}
