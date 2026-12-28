/**
 * El modo agencia, fase 2: el alta del cliente y el encendido de su bot (RF-97 a RF-104 y RF-107). Un cliente es un
 * `Inquilino` con `agencia` (plan, «Decisiones»). El encendido no es un estado que alguien pone: `faltanParaEncender`
 * revisa los requisitos y el bot enciende solo con la lista vacía. Cada requisito es una constancia con quién, cuándo y
 * la huella del documento, nunca el documento.
 */
import type { Reloj, Resultado } from '../comun/base.js';
import type { Almacen } from '../almacen/almacen.js';
import type { ModeloLenguaje } from '../agente/modelos.js';
import type { Bsp } from '../bsp/alta.js';
import type { Constancia, FranjaAtencion, Inquilino } from '../modelo.js';
import { validaHorario } from './horario.js';
import { validaVocabulario } from './ficha.js';
import { creaVersion, fotoDe } from './versiones.js';
import type { Vigilancia } from './vigilancia.js';

/** El giro que el cliente declara al pedir su alta. Lista cerrada: un texto libre («clínica») esquivaría RF-99. */
export const GIROS_DECLARABLES = ['restaurante', 'tienda', 'servicios', 'salud', 'finanzas', 'alcohol'] as const;
export type GiroDeclarado = (typeof GIROS_DECLARABLES)[number];
/** RF-99: lo que el modo agencia no da de alta. */
export const GIROS_RECHAZADOS: readonly GiroDeclarado[] = ['salud', 'finanzas', 'alcohol'];

export type Requisito = 'alta' | 'coexistencia' | 'contrato' | 'aviso_privacidad' | 'horario' | 'compromiso_no_entrenar' | 'baja';
export interface Falta { requisito: Requisito; motivo: string }

/** Lo que le falta a un cliente para encender su bot (RF-100 a RF-103 y RF-157). Vacía: puede encender. */
export function faltanParaEncender(i: Inquilino, modelo: Pick<ModeloLenguaje, 'simulado'>, compromisoNoEntrenar?: Constancia): Falta[] {
  const f: Falta[] = [];
  if (!i.agencia) f.push({ requisito: 'alta', motivo: 'no se dio de alta como cliente del modo agencia' });
  if (i.agencia?.baja) f.push({ requisito: 'baja', motivo: 'el cliente dejó la agencia: su bot no vuelve a encender (RF-142)' });
  if (i.canal.coexistencia !== true) f.push({ requisito: 'coexistencia', motivo: 'el número no tiene la app de WhatsApp Business en coexistencia: los traspasos no tendrían dónde contestarse' });
  if (!i.agencia?.contrato) f.push({ requisito: 'contrato', motivo: 'falta registrar el contrato de encargado firmado con el cliente' });
  if (!i.agencia?.avisoPrivacidad) f.push({ requisito: 'aviso_privacidad', motivo: 'falta registrar que el aviso de privacidad del cliente nombra al asistente con IA, la revisión de la agencia y la ficha por contacto' });
  if (!i.agencia?.horario?.length) f.push({ requisito: 'horario', motivo: 'falta registrar el horario de atención del cliente, con su zona: sin él no se le puede decir a quien escribe a qué hora le contestan' });
  if (!modelo.simulado && !compromisoNoEntrenar) f.push({ requisito: 'compromiso_no_entrenar', motivo: 'el proveedor de IA no tiene registrado el compromiso de no entrenar con los datos: ningún bot enciende con el modelo real' });
  return f;
}

const HUELLA = /^[0-9a-f]{64}$/;
/** Lo que una persona registra: quién y la huella SHA-256 del documento firmado. */
export interface Registro { por: string; huella: string }
/** RF-102: lo que el aviso de privacidad tiene que nombrar. Cada casilla la marca una persona que lo leyó. */
export interface NombraElAviso { asistenteIA: boolean; revisionAgencia: boolean; fichaPorContacto: boolean }

export interface OpcionesAgencia {
  bsp: Bsp;
  almacen: Almacen;
  reloj: Reloj;
  /** El modelo del vendedor, el mismo objeto: RF-103 depende de si es el real. */
  modelo: Pick<ModeloLenguaje, 'simulado'>;
  /** RF-103: el compromiso del proveedor de IA de no entrenar con los datos. Uno para toda la plataforma. */
  compromisoNoEntrenar?: Constancia;
  vigilancia: Vigilancia;
}

export function creaAgencia(o: OpcionesAgencia) {
  /** Un inquilino que no es del modo agencia no existe para la agencia. */
  const cliente = async (id: string) => { const i = await o.almacen.inquilino(id); return i?.agencia ? i : undefined; };
  const constancia = (r: Registro): Resultado<Constancia> => {
    if (!r.por.trim()) return { ok: false, error: 'falta quién lo registra' };
    if (!HUELLA.test(r.huella)) return { ok: false, error: 'la huella es el SHA-256 del documento en hexadecimal: el documento no se guarda' };
    return { ok: true, valor: { por: r.por, en: o.reloj(), huella: r.huella } };
  };
  const guarda = async (id: string, campo: 'contrato' | 'avisoPrivacidad', r: Registro): Promise<Resultado<Constancia>> => {
    const i = await cliente(id);
    if (!i?.agencia) return { ok: false, error: 'no existe' };
    const c = constancia(r);
    if (c.ok) await o.almacen.guardaInquilino({ ...i, agencia: { ...i.agencia, [campo]: c.valor } });
    return c;
  };

  return {
    /** RF-99 y RF-104: la liga del alta, o por qué no. La liga dice que es de la agencia, firmada (RF-97 y RF-98). */
    async solicitaAlta(clienteId: string, giro: string): Promise<Resultado<{ liga: string }>> {
      if (!(GIROS_DECLARABLES as readonly string[]).includes(giro)) return { ok: false, error: `giro no reconocido: ${giro}` };
      if (GIROS_RECHAZADOS.includes(giro as GiroDeclarado)) return { ok: false, error: `el modo agencia no da de alta clientes de ${giro} (RF-99)` };
      const lugar = await o.bsp.lugaresDeAlta();
      if (lugar.libres === 0) return { ok: false, error: `Meta no deja otra alta nueva todavía: el siguiente lugar se libera el ${new Date(lugar.siguienteEn!).toISOString()} (RF-104)` };
      return { ok: true, valor: { liga: o.bsp.ligaDeAlta(clienteId, { agencia: true }) } };
    },
    /** RF-101. */
    registraContrato: (clienteId: string, r: Registro) => guarda(clienteId, 'contrato', r),
    /** RF-102: sin las tres casillas no se registra, y se dice cuál falta. */
    async registraAvisoPrivacidad(clienteId: string, r: Registro, nombra: NombraElAviso): Promise<Resultado<Constancia>> {
      const faltan = (Object.entries(nombra) as Array<[keyof NombraElAviso, boolean]>).filter(([, si]) => !si).map(([k]) => k);
      if (faltan.length) return { ok: false, error: `el aviso de privacidad no nombra: ${faltan.join(', ')}` };
      return guarda(clienteId, 'avisoPrivacidad', r);
    },
    /** RF-110 y RF-111: el horario que declara el cliente, con su zona IANA, que pasa a ser la del inquilino. */
    async registraHorario(clienteId: string, zona: string, franjas: FranjaAtencion[]): Promise<Resultado<null>> {
      const i = await cliente(clienteId);
      if (!i?.agencia) return { ok: false, error: 'no existe' };
      const mal = validaHorario(zona, franjas);
      if (mal) return { ok: false, error: mal };
      await o.almacen.guardaInquilino({ ...i, zonaHoraria: zona, agencia: { ...i.agencia, horario: franjas } });
      return { ok: true, valor: null };
    },
    /** RF-131 y RF-132: las preferencias que la ficha de los contactos de este cliente puede guardar. */
    async registraVocabulario(clienteId: string, palabras: string[]): Promise<Resultado<null>> {
      const i = await cliente(clienteId);
      if (!i?.agencia) return { ok: false, error: 'no existe' };
      const mal = validaVocabulario(palabras);
      if (mal) return { ok: false, error: mal };
      await o.almacen.guardaInquilino({ ...i, agencia: { ...i.agencia, vocabulario: [...new Set(palabras.map((p) => p.trim()))] } });
      return { ok: true, valor: null };
    },
    async faltan(clienteId: string): Promise<Falta[] | null> {
      const i = await cliente(clienteId);
      return i ? faltanParaEncender(i, o.modelo, o.compromisoNoEntrenar) : null;
    },
    /** Enciende el bot solo con la lista vacía. Si no, lo deja apagado y dice qué falta. */
    async enciende(clienteId: string, por: string): Promise<{ ok: true } | { ok: false; faltan: Falta[] } | { ok: false; error: string }> {
      const i = await cliente(clienteId);
      if (!i?.agencia) return { ok: false, error: 'no existe' };
      const faltan = faltanParaEncender(i, o.modelo, o.compromisoNoEntrenar);
      if (faltan.length) {
        await o.almacen.guardaInquilino({ ...i, estado: 'pausado', motivoPausa: `sin encender: ${faltan.map((f) => f.motivo).join('; ')}` });
        return { ok: false, faltan };
      }
      // RF-117: el primer encendido guarda la versión 1 del bot, la foto de lo que sabe hoy del negocio.
      const datos = o.almacen.de(clienteId);
      const version = i.agencia.version ?? (await creaVersion(datos, await fotoDe(i, datos), por, o.reloj())).id;
      const agencia = { ...i.agencia, version, encendido: { por, en: o.reloj() } };
      delete agencia.pausa;
      const encendido: Inquilino = { ...i, estado: 'activo', agencia };
      delete encendido.motivoPausa;
      await o.almacen.guardaInquilino(encendido);
      return { ok: true };
    },
    /** Una persona de la agencia pausa el bot; el cliente recibe el aviso de contestar desde su teléfono (RF-107). */
    async pausa(clienteId: string, por: string, detalle: string): Promise<Resultado<null>> {
      const i = await cliente(clienteId);
      if (!i) return { ok: false, error: 'no existe' };
      await o.vigilancia.pausa(i, { motivo: 'agencia', detalle: `${detalle} (lo pausó ${por})`, en: o.reloj() });
      return { ok: true, valor: null };
    },
  };
}

export type Agencia = ReturnType<typeof creaAgencia>;
