/**
 * El BSP propio (N-02): dar de alta una pyme en NUESTRA plataforma por Embedded Signup, sin pasar por
 * un BSP ajeno. Sigue la documentación consultada el 2026-09-30 y puesta al día el 2026-12-27 (v5):
 *  - el evento de sesión `WA_EMBEDDED_SIGNUP` (FINISH, FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING, CANCEL con
 *    `current_step`, ERROR) trae `messaging_account_ids`, `primary_waac_ids`, `is_on_biz_app`,
 *    `phone_number_id`, `business_id` y, si la pyme los eligió, `dataset_ids` y `catalog_ids` (`liga.ts`);
 *  - el flujo empieza por el número: ya no hay alta sin número (FINISH_ONLY_WABA). Un número del pool
 *    (N-01) se reserva ANTES, con la liga, y la pyme lo escribe en la ventana de Meta;
 *  - el código canjeable vive **5 minutos** (eran 30 s en septiembre): `GET /oauth/access_token`
 *    (client_id, client_secret, code) devuelve el token de negocio (…/embedded-signup/implementation);
 *  - después: `POST /{waba_id}/subscribed_apps` y `POST /{phone_number_id}/register` con PIN de 6 dígitos;
 *  - **Tech Provider**: la pyme pone su método de pago en WhatsApp Manager y Meta le cobra a ella;
 *  - **Solution Partner**: se comparte nuestra línea de crédito
 *    (`POST /{extended_credit_line_id}/whatsapp_credit_sharing_and_attach`, `waba_currency` en AUD, EUR,
 *    GBP, IDR, INR o USD: **MXN no está**) y nosotros le cobramos (…/onboarding-customers-as-a-solution-partner).
 *
 * El token de negocio vale por toda la WABA: vive en la bóveda (P-02) y NUNCA en el inquilino, el
 * almacén ni una traza.
 */
import { DIA, type Reloj, type Resultado } from '../comun/base.js';
import type { Almacen } from '../almacen/almacen.js';
import type { Inquilino } from '../modelo.js';
import { emiteLigaAlta, filtraMensajeSignup, leeLigaAlta, type EventoSignup } from './liga.js';
import type { GestorNumeros, Modalidad } from '../dominios/numeros.js';

export type ModalidadBsp = 'tech_provider' | 'solution_partner';
/** Vida del código de Embedded Signup: 5 minutos (…/embedded-signup/implementation, leída el 2026-12-27). */
export const VIDA_CODIGO_SIGNUP_MS = 5 * 60_000;
export const MONEDAS_CREDITO = ['AUD', 'EUR', 'GBP', 'IDR', 'INR', 'USD'] as const;
/**
 * RF-104: Meta deja dar de alta 10 cuentas de WhatsApp nuevas en 7 días móviles, y 200 con la verificación del
 * negocio y la revisión de la app aprobadas (lista del alta en Meta, verificada el 2026-12-13).
 */
export const LIMITE_ALTAS_META = { cantidad: 10, ventanaMs: 7 * DIA } as const;

/**
 * Las llamadas del alta. Donde dice `token`, con el custodio (P-02, `custodio/`) va su REFERENCIA (`custodio:…`):
 * el canje devuelve una referencia y el custodio la cambia por el token solo dentro de él, al llamar a Meta.
 */
export interface GraphBsp {
  canjeaCodigo(code: string): Promise<{ ok: true; token: string } | { ok: false; error: string }>;
  suscribe(wabaId: string, token: string): Promise<{ ok: boolean; error?: string }>;
  desuscribe(wabaId: string, token: string): Promise<{ ok: boolean }>;
  comparteCredito(lineaId: string, wabaId: string, moneda: string): Promise<{ ok: true; allocationConfigId: string } | { ok: false; error: string }>;
  registra(phoneNumberId: string, pin: string, token: string): Promise<{ ok: true } | { ok: false; codigo: number; error: string }>;
  /** `GET /{phone_number_id}?fields=display_phone_number`: qué número escribió la pyme en la ventana. */
  telefonoDe(phoneNumberId: string, token: string): Promise<string | undefined>;
}

/** Solo los dígitos: Meta muestra el número con espacios y guiones, el pool lo guarda en E.164. */
const digitos = (t: string) => t.replace(/\D/g, '');

/**
 * Dónde viven los tokens de negocio (P-02). La implementación en memoria es de las pruebas; la de la app es el
 * custodio (`custodio/`), que guarda el token y devuelve referencias: `lee` nunca entrega el token a la app.
 */
export interface BovedaTokens {
  guarda(wabaId: string, token: string): Promise<void>;
  lee(wabaId: string): Promise<string | undefined>;
  revoca(wabaId: string): Promise<void>;
  /** Qué números y datasets usan el token de esa WABA: el custodio los necesita para enviar en su nombre. */
  asocia?(wabaId: string, recursos: string[]): Promise<void>;
}

export function bovedaEnMemoria(): BovedaTokens & { cuantos(): number } {
  const m = new Map<string, string>();
  return { async guarda(w, t) { m.set(w, t); }, async lee(w) { return m.get(w); }, async revoca(w) { m.delete(w); }, cuantos: () => m.size };
}

export interface PasoAlta { paso: string; ok: boolean; detalle?: string }
export interface AltaBsp {
  wabaId: string;
  inquilinoId?: string;
  modalidad: ModalidadBsp;
  estado: 'activa' | 'falta_metodo_pago' | 'fallida' | 'baja';
  pasos: PasoAlta[];
  allocationConfigId?: string;
  monedaCredito?: string;
  /** La línea de crédito no admite MXN: cobramos en pesos lo que Meta nos cobra en dólares. */
  riesgoCambiario?: boolean;
  numeroDelPool?: string;
  /** El portafolio de Meta del que viene la cuenta (RF-97: en el modo agencia, uno por cliente). */
  businessId?: string;
  /** Alta de un cliente del modo agencia (la liga lo dice, firmada). */
  agencia?: boolean;
  creadaEn: number;
}

export interface OpcionesBsp {
  graph: GraphBsp;
  boveda: BovedaTokens;
  almacen: Almacen;
  reloj: Reloj;
  modalidad: ModalidadBsp;
  lineaCredito?: { id: string; monedaPreferida: string };
  /** PIN de dos pasos por número (6 dígitos); nunca se guarda en el alta ni en una traza. */
  pin: (phoneNumberId: string) => string;
  /** N-01: si la pyme no trae número, sale del pool. */
  numeros?: GestorNumeros;
  /** Dónde viven las altas, el embudo y los nonces de las ligas (en memoria si no se da). */
  registro?: RegistroAltas;
  /** Firma las ligas de alta (`ligaDeAlta`, `recibe`). */
  secretoLigas?: string;
  /** RF-104: cuántas altas nuevas deja Meta en su ventana (`LIMITE_ALTAS_META`). Sin esto no se cuenta. */
  limiteAltas?: { cantidad: number; ventanaMs: number };
  /** RF-97: el portafolio de la propia agencia, donde ningún cliente se da de alta. */
  portafolioAgencia?: string;
}

export interface RegistroAltas {
  lee(wabaId: string): Promise<AltaBsp | undefined>;
  guarda(a: AltaBsp): Promise<void>;
  lista(): Promise<AltaBsp[]>;
  anota(e: { instante: number; resultado: string }): Promise<void>;
  embudo(): Promise<Array<{ instante: number; resultado: string }>>;
  /** Aparta el nonce de una liga: `false` si ya estaba apartado (la liga sirve una vez). */
  apartaNonce(nonce: string): Promise<boolean>;
  liberaNonce(nonce: string): Promise<void>;
}

export interface VolcadoAltas { altas: Record<string, AltaBsp>; embudo: Array<{ instante: number; resultado: string }>; nonces: string[] }

export function registroAltasEnMemoria(inicial?: VolcadoAltas, alGuardar?: (v: VolcadoAltas) => void): RegistroAltas {
  const v: VolcadoAltas = inicial ? structuredClone(inicial) : { altas: {}, embudo: [], nonces: [] };
  const persiste = () => alGuardar?.(v);
  return {
    async lee(w) { const a = v.altas[w]; return a ? structuredClone(a) : undefined; },
    async guarda(a) { v.altas[a.wabaId] = structuredClone(a); persiste(); },
    async lista() { return Object.values(v.altas).map((a) => structuredClone(a)); },
    async anota(e) { v.embudo.push(e); persiste(); },
    async embudo() { return [...v.embudo]; },
    async apartaNonce(n) { if (v.nonces.includes(n)) return false; v.nonces.push(n); persiste(); return true; },
    async liberaNonce(n) { v.nonces = v.nonces.filter((x) => x !== n); persiste(); },
  };
}

export interface SolicitudAlta {
  /** A quién dimos la liga de alta: el inquilino se crea con este id. */
  inquilinoId: string;
  code: string;
  /** Cuándo emitió Meta el código (lo marca nuestra página al recibirlo). */
  recibidoEn: number;
  evento: EventoSignup;
  perfil: (canal: Inquilino['canal']) => Inquilino;
  telefonoVisible: string;
  /** Sin número propio: el número del pool que se le reservó antes de abrir la ventana (`reservaNumero`). */
  delPool?: { e164: string };
  /** Cliente del modo agencia: Tech Provider siempre (RF-98) y las comprobaciones de RF-97. */
  agencia?: boolean;
}

export function creaBsp(o: OpcionesBsp) {
  const registro = o.registro ?? registroAltasEnMemoria();
  const anota = (resultado: string) => registro.anota({ instante: o.reloj(), resultado });
  const falla = async (a: AltaBsp, paso: string, detalle: string): Promise<AltaBsp> => {
    const r: AltaBsp = { ...a, estado: 'fallida', pasos: [...a.pasos, { paso, ok: false, detalle }] };
    // Una WABA que no se pudo suscribir no es nuestra: su fallo no pisa el alta buena de otra pyme.
    const previa = await registro.lee(a.wabaId);
    if (!previa || previa.estado === 'fallida' || previa.estado === 'baja') await registro.guarda(r);
    await anota(`fallida en ${paso}`);
    return r;
  };

  /** Solution Partner: comparte la línea de crédito. MXN no se admite: se usa USD y se marca el riesgo. */
  async function credito(a: AltaBsp): Promise<AltaBsp | string> {
    if (a.modalidad !== 'solution_partner') return a;
    if (!o.lineaCredito) return 'Solution Partner sin línea de crédito configurada';
    const preferida = o.lineaCredito.monedaPreferida;
    const moneda = (MONEDAS_CREDITO as readonly string[]).includes(preferida) ? preferida : 'USD';
    const c = await o.graph.comparteCredito(o.lineaCredito.id, a.wabaId, moneda);
    if (!c.ok) return c.error;
    return { ...a, allocationConfigId: c.allocationConfigId, monedaCredito: moneda, riesgoCambiario: moneda !== preferida, pasos: [...a.pasos, { paso: 'compartir_credito', ok: true, detalle: moneda === preferida ? moneda : `${preferida} no se admite: ${moneda}` }] };
  }

  /**
   * El número que la pyme escribió en la ventana (v5 empieza por él). Si es del pool (N-01), tiene que ser
   * el que se le reservó: se pregunta a Meta cuál es antes de registrarlo, porque al darlo de baja se
   * desregistra, y desregistrar el número propio de una pyme la deja sin WhatsApp.
   */
  async function numero(a: AltaBsp, s: SolicitudAlta, token: string): Promise<{ alta: AltaBsp; phoneNumberId: string; telefono: string } | string> {
    if (s.evento.tipo !== 'fin') return 'evento sin fin';
    const { phoneNumberId, coexistencia } = s.evento;
    if (s.delPool) {
      if (!o.numeros) return 'número del pool sin gestor de números (N-01)';
      if (coexistencia) return 'un número del pool no viene de la app de WhatsApp Business';
      const visto = await o.graph.telefonoDe(phoneNumberId, token);
      if (!visto || digitos(visto) !== digitos(s.delPool.e164)) return 'el número de la ventana no es el que se reservó del pool';
    }
    let alta = a;
    // SUPUESTO: con coexistencia el número ya vive en la app y no se registra (verificar en el primer alta real).
    if (coexistencia) alta = { ...a, pasos: [...a.pasos, { paso: 'registrar', ok: true, detalle: 'coexistencia: sin registro' }] };
    else {
      const r = await o.graph.registra(phoneNumberId, o.pin(phoneNumberId), token);
      if (!r.ok) return `${r.codigo}: ${r.error}`;
      alta = { ...a, pasos: [...a.pasos, { paso: 'registrar', ok: true }] };
    }
    if (!s.delPool || !o.numeros) return { alta, phoneNumberId, telefono: s.telefonoVisible };
    const vinculado = await o.numeros.vinculaDeAlta(s.delPool.e164, s.inquilinoId, phoneNumberId);
    if (!vinculado.ok) return vinculado.error;
    return { alta: { ...alta, numeroDelPool: vinculado.valor.e164, pasos: [...alta.pasos, { paso: 'numero_del_pool', ok: true, detalle: `${vinculado.valor.modalidad}, ${vinculado.valor.estado}` }] }, phoneNumberId, telefono: vinculado.valor.e164 };
  }

  /**
   * RF-104: las altas nuevas que quedan en la ventana de Meta y, si no queda ninguna, cuándo se libera la siguiente.
   * Cuenta toda alta que canjeó el código: qué cuenta Meta exactamente no se verificó, y contar de más solo hace esperar.
   */
  async function lugaresDeAlta(): Promise<{ libres: number | null; siguienteEn?: number }> {
    const l = o.limiteAltas;
    if (!l) return { libres: null };
    const desde = o.reloj() - l.ventanaMs;
    const usadas = (await registro.lista()).filter((x) => x.creadaEn > desde && x.pasos[0]?.paso === 'canjear_codigo' && x.pasos[0].ok)
      .map((x) => x.creadaEn).sort((x, y) => x - y);
    const libres = Math.max(0, l.cantidad - usadas.length);
    return libres > 0 ? { libres } : { libres, siguienteEn: usadas[usadas.length - l.cantidad]! + l.ventanaMs };
  }
  const sinLugar = (en?: number) => `Meta deja ${o.limiteAltas?.cantidad ?? 0} altas nuevas en ${Math.round((o.limiteAltas?.ventanaMs ?? 0) / DIA)} días móviles y ya se usaron: el siguiente lugar se libera el ${en ? new Date(en).toISOString() : '¿?'} (RF-104)`;

  /** RF-97: en el modo agencia, cada cliente con su portafolio, su cuenta y su número. La cuenta ya la cuida `completa`. */
  async function revisaAgencia(s: SolicitudAlta): Promise<string | null> {
    if (s.evento.tipo !== 'fin') return null;
    if (s.delPool) return 'en el modo agencia el número es del cliente: no sale del pool (RF-97)';
    const { businessId, phoneNumberId } = s.evento;
    if (o.portafolioAgencia && businessId === o.portafolioAgencia) return 'el alta quedó en el portafolio de la agencia: cada cliente usa el suyo (RF-97)';
    const otras = (await registro.lista()).filter((x) => x.inquilinoId !== s.inquilinoId && (x.estado === 'activa' || x.estado === 'falta_metodo_pago'));
    if (otras.some((x) => x.businessId === businessId)) return 'ese portafolio ya es de otro cliente: cada cliente usa el suyo (RF-97)';
    const deOtro = await o.almacen.inquilinoPorTelefono(phoneNumberId);
    if (deOtro && deOtro !== s.inquilinoId) return 'ese número ya es de otro cliente (RF-97)';
    return null;
  }

  async function completa(s: SolicitudAlta): Promise<AltaBsp | { rechazo: string }> {
    if (s.evento.tipo === 'abandono') { await anota(`abandono en ${s.evento.paso}`); return { rechazo: `la pyme abandonó en ${s.evento.paso}` }; }
    if (s.evento.tipo === 'error') { await anota('error en la ventana'); return { rechazo: s.evento.mensaje }; }
    const vigente = (x: AltaBsp) => x.estado === 'activa' || x.estado === 'falta_metodo_pago';
    const previa = await registro.lee(s.evento.wabaId);
    if (previa && vigente(previa)) return previa.inquilinoId === s.inquilinoId ? previa : { rechazo: 'esa WABA ya está dada de alta con otra pyme' };
    if ((await registro.lista()).some((x) => x.inquilinoId === s.inquilinoId && vigente(x))) return { rechazo: 'esta pyme ya tiene una WABA dada de alta: primero la baja' };
    if (o.reloj() - s.recibidoEn > VIDA_CODIGO_SIGNUP_MS) return { rechazo: 'el código de Embedded Signup vive 5 min: se canjea al recibirlo, servidor a servidor' };
    // RF-104: con el cupo de altas de Meta lleno no se intenta otra; ni siquiera se canjea el código.
    const lugar = await lugaresDeAlta();
    if (lugar.libres === 0) return { rechazo: sinLugar(lugar.siguienteEn) };
    const ajena = s.agencia ? await revisaAgencia(s) : null;
    if (ajena) { await anota('rechazada en el modo agencia'); return { rechazo: ajena }; }
    // RF-98: un cliente de la agencia es Tech Provider aunque el BSP opere otros como Solution Partner.
    const modalidad: ModalidadBsp = s.agencia ? 'tech_provider' : o.modalidad;
    let a: AltaBsp = { wabaId: s.evento.wabaId, modalidad, estado: 'fallida', pasos: [], creadaEn: o.reloj(), businessId: s.evento.businessId, ...(s.agencia ? { agencia: true } : {}) };
    const canje = await o.graph.canjeaCodigo(s.code);
    if (!canje.ok) return falla(a, 'canjear_codigo', canje.error);
    a = { ...a, pasos: [{ paso: 'canjear_codigo', ok: true }] };
    // El token entra a la bóveda solo cuando Meta acepta que es de ESA WABA: un mensaje con la WABA de
    // otro y un código propio no deja un token guardado a nombre ajeno.
    const sus = await o.graph.suscribe(a.wabaId, canje.token);
    if (!sus.ok) return falla(a, 'suscribir_webhooks', sus.error ?? 'sin detalle');
    await o.boveda.guarda(a.wabaId, canje.token);
    a = { ...a, pasos: [...a.pasos, { paso: 'suscribir_webhooks', ok: true, detalle: 'token en la bóveda' }] };
    const conCredito = await credito(a);
    if (typeof conCredito === 'string') return falla(a, 'compartir_credito', conCredito);
    const n = await numero(conCredito, s, canje.token);
    if (typeof n === 'string') return falla(conCredito, 'registrar', n);
    return cierra(n.alta, s, n.phoneNumberId, n.telefono);
  }

  async function cierra(a: AltaBsp, s: SolicitudAlta, phoneNumberId: string, telefono: string): Promise<AltaBsp> {
    if (s.evento.tipo !== 'fin') return a;
    const { cuentaWhatsappId, coexistencia, datasetIds, catalogIds } = s.evento;
    const canal: Inquilino['canal'] = { wabaId: a.wabaId, phoneNumberId, telefonoVisible: telefono, datasetId: datasetIds[0] ?? '', catalogoId: catalogIds[0] ?? '', flows: {}, coexistencia, ...(cuentaWhatsappId ? { cuentaWhatsappId } : {}) };
    const base = { ...s.perfil(canal), id: s.inquilinoId };
    await o.boveda.asocia?.(a.wabaId, [phoneNumberId, ...datasetIds]);
    const tp = a.modalidad === 'tech_provider';
    // Modo agencia: sin tarjeta, Meta le entrega el cupo de servicio (RF-105), así que no se pausa por eso. El bot
    // queda apagado hasta que la agencia lo encienda con todos sus requisitos (`agencia/encendido.ts`).
    if (a.agencia) await o.almacen.guardaInquilino({ ...base, estado: 'pausado', motivoPausa: 'sin encender: faltan los requisitos del modo agencia', agencia: { metodoPago: false } });
    // Tech Provider: hasta que la pyme ponga su método de pago en WhatsApp Manager, el canal no envía.
    else await o.almacen.guardaInquilino(tp ? { ...base, estado: 'pausado', motivoPausa: 'falta el método de pago en WhatsApp Manager (Tech Provider: Meta le cobra a la pyme)' } : base);
    const final: AltaBsp = { ...a, inquilinoId: base.id, estado: tp ? 'falta_metodo_pago' : 'activa', pasos: [...a.pasos, { paso: 'inquilino', ok: true, detalle: base.id }] };
    await registro.guarda(final);
    await anota(final.estado);
    return final;
  }

  return {
    completa,
    /** La pyme confirmó su método de pago (Tech Provider): el canal ya envía. */
    async confirmaMetodoPago(wabaId: string): Promise<AltaBsp | undefined> {
      const a = await registro.lee(wabaId);
      if (!a?.inquilinoId || a.estado !== 'falta_metodo_pago') return a;
      const i = await o.almacen.inquilino(a.inquilinoId);
      // En el modo agencia, la tarjeta no enciende el bot: eso lo decide la lista de requisitos.
      if (i?.agencia) await o.almacen.guardaInquilino({ ...i, agencia: { ...i.agencia, metodoPago: true } });
      else if (i) { const activo: Inquilino = { ...i, estado: 'activo' }; delete activo.motivoPausa; await o.almacen.guardaInquilino(activo); }
      const r: AltaBsp = { ...a, estado: 'activa', pasos: [...a.pasos, { paso: 'metodo_de_pago', ok: true }] };
      await registro.guarda(r);
      return r;
    },
    /**
     * Baja (la pyme se va, o llegó PARTNER_REMOVED): se desuscribe, se revoca el token y se pausa. Un
     * número del pool vuelve a N-01 (se lo lleva o entra a cuarentena). Retirar la línea de crédito
     * queda como paso manual: su endpoint no se verificó.
     */
    async baja(wabaId: string, motivo: string): Promise<AltaBsp | undefined> {
      const a = await registro.lee(wabaId);
      if (!a || a.estado === 'baja') return a;
      const token = await o.boveda.lee(wabaId);
      if (token) await o.graph.desuscribe(wabaId, token);
      await o.boveda.revoca(wabaId);
      const pasos: PasoAlta[] = [...a.pasos, { paso: 'desuscribir_y_revocar', ok: true, detalle: motivo }];
      if (a.monedaCredito) pasos.push({ paso: 'retirar_credito', ok: false, detalle: 'manual en Business Manager (endpoint no verificado)' });
      if (a.numeroDelPool && o.numeros) {
        const l = await o.numeros.libera(a.numeroDelPool, motivo);
        pasos.push({ paso: 'numero_del_pool', ok: l.ok, detalle: l.ok ? l.valor.estado : l.error });
      }
      const i = a.inquilinoId ? await o.almacen.inquilino(a.inquilinoId) : undefined;
      if (i) await o.almacen.guardaInquilino({ ...i, estado: 'pausado', motivoPausa: `baja del BSP: ${motivo}` });
      const r: AltaBsp = { ...a, estado: 'baja', pasos };
      await registro.guarda(r);
      return r;
    },
    altas: () => registro.lista(),
    /** Cuántas pymes empiezan el alta y dónde se caen. */
    embudo: () => registro.embudo(),
    /** La liga privada que se le da a UNA pyme para su alta (firmada, vence, sirve una vez). */
    ligaDeAlta(inquilinoId: string, opciones: { agencia?: boolean } = {}): string {
      if (!o.secretoLigas) throw new Error('sin secreto de ligas');
      return emiteLigaAlta(o.secretoLigas, inquilinoId, o.reloj(), undefined, opciones.agencia === true);
    },
    lugaresDeAlta,
    /**
     * Sin número propio (N-01): reserva uno del pool para la pyme de ESA liga ANTES de abrir la ventana de
     * Meta, que desde v5 no termina sin número. La pyme lo escribe en la ventana y el código de verificación
     * llega a la SIM o al buzón del proveedor. Con la misma liga devuelve el mismo número, no otro.
     */
    async reservaNumero(liga: string, modalidad: Modalidad): Promise<Resultado<{ e164: string }>> {
      if (!o.secretoLigas) return { ok: false, error: 'sin secreto de ligas' };
      const l = leeLigaAlta(o.secretoLigas, liga, o.reloj());
      if (!l) return { ok: false, error: 'liga inválida o vencida' };
      if (l.agencia) return { ok: false, error: 'en el modo agencia el número es del cliente: no sale del pool (RF-97)' };
      if (!o.numeros) return { ok: false, error: 'sin gestor de números (N-01)' };
      const altas = await registro.lista();
      if (altas.some((x) => x.inquilinoId === l.inquilinoId && (x.estado === 'activa' || x.estado === 'falta_metodo_pago'))) return { ok: false, error: 'esta pyme ya tiene una WABA dada de alta' };
      const ya = (await o.numeros.lista()).find((n) => n.estado === 'reservado' && n.inquilinoId === l.inquilinoId && n.modalidad === modalidad);
      if (ya) return { ok: true, valor: { e164: ya.e164 } };
      const r = await o.numeros.reserva(l.inquilinoId, modalidad);
      return r.ok ? { ok: true, valor: { e164: r.valor.e164 } } : { ok: false, error: r.error };
    },
    /**
     * Lo que manda nuestra página: la liga con la que entró la pyme, el `code` y el mensaje de la
     * ventana con su origen. El inquilino sale de la liga, nunca del navegador.
     */
    async recibe(r: { liga: string; code: string; origen: string; mensaje: unknown } & Omit<SolicitudAlta, 'inquilinoId' | 'code' | 'recibidoEn' | 'evento'>): Promise<AltaBsp | { rechazo: string }> {
      if (!o.secretoLigas) return { rechazo: 'sin secreto de ligas' };
      const evento = filtraMensajeSignup(r.origen, r.mensaje);
      if (!evento) { await anota('mensaje que no viene de Meta'); return { rechazo: 'el mensaje no viene de Meta o no es de Embedded Signup' }; }
      const liga = leeLigaAlta(o.secretoLigas, r.liga, o.reloj());
      if (!liga) return { rechazo: 'liga inválida o vencida' };
      if (!await registro.apartaNonce(liga.nonce)) return { rechazo: 'esta liga ya se usó' };
      const a = await completa({
        inquilinoId: liga.inquilinoId, code: r.code, recibidoEn: o.reloj(), evento, perfil: r.perfil, telefonoVisible: r.telefonoVisible,
        ...(r.delPool ? { delPool: r.delPool } : {}), ...(liga.agencia ? { agencia: true } : {}),
      });
      // Un abandono o un fallo dejan reintentar con la misma liga; un alta lograda la gasta.
      if ('rechazo' in a || a.estado === 'fallida') await registro.liberaNonce(liga.nonce);
      return a;
    },
  };
}

export type Bsp = ReturnType<typeof creaBsp>;
