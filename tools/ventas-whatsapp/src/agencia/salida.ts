/**
 * La salida de un cliente de la agencia (RF-142 y RF-143), en tres pasos que da una persona asignada:
 *  1. **La baja.** El bot deja de contestar y no vuelve a encender. La agencia se desuscribe y revoca su token: el número,
 *     la cuenta y el portafolio son del cliente y se quedan con él (RF-97). El cliente recibe el aviso por el canal
 *     fuera del chat, así que una baja que él no pidió no pasa sin que lo sepa (O10 y O11 en el C3).
 *  2. **El archivo.** Sus fichas vigentes y sus cifras (informes del mes, cifras por versión, pedidos y citas por mes),
 *     con su huella SHA-256. Solo con la baja registrada.
 *  3. **La entrega.** La persona confirma que entregó ESE archivo a quien firmó el contrato de encargado. Si algo cambió
 *     desde que se generó, la huella no cuadra y hay que generar otro. Con la entrega se borra el cliente entero: su
 *     registro, sus datos, sus casos, sus conversaciones y su cadena. Queda una constancia firmada (Ed25519, como las
 *     anclas) fuera de su almacén, sin datos personales. Los casos comunes se quedan: no son suyos (RF-127).
 * Saber que quien pide la baja es el cliente es un procedimiento del contrato de encargado, no código (C3).
 */
import type { Reloj, Resultado } from '../comun/base.js';
import type { Almacen } from '../almacen/almacen.js';
import { mesDeFacturacion, TARJETA_LABORATORIO, type TarjetaDeTarifas } from '../meta/tarifas.js';
import type { Contacto, DatosAgencia } from '../modelo.js';
import { canonico, sha256, type Trazabilidad } from '../trazabilidad/cadena.js';
import { conPlazos } from './guardado.js';
import type { InformeMes } from './informe.js';
import { cifrasPorVersion, creaEntrada, type Acceso, type CifrasVersion, type Personal } from './revision.js';
import type { Avisos } from './vigilancia.js';

export interface ArchivoSalida {
  v: 1;
  cliente: { id: string; nombre: string };
  /** Cuándo se generó: lo que había hasta ese instante. */
  corte: string;
  /** Las fichas vigentes: las vencidas ya no existen (RF-133). */
  fichas: Contacto[];
  cifras: {
    informes: InformeMes[];
    porVersion: CifrasVersion[];
    pedidosPorMes: Record<string, { pagados: number; totalCentavos: number }>;
    citasPorMes: Record<string, number>;
  };
}

/** Lo único que queda de un cliente que salió. Ids, huellas y conteos: ningún nombre, teléfono ni texto. */
export interface ConstanciaBorrado {
  v: 1;
  cliente: string;
  /** Las personas de la agencia que registraron la baja y la entrega. */
  pidio: string;
  entrego: string;
  entregadoA: 'quien firmó el contrato de encargado';
  /** La huella del contrato de encargado registrado (RF-101), si lo había. */
  contrato: string | null;
  /** La huella del archivo que se entregó. */
  archivo: string;
  /** Cuántos documentos se borraron, por colección. */
  borrado: Record<string, number>;
  /** La cadena del cliente justo antes de borrarla: quien guarde sus anclas puede comprobar qué se borró. */
  cadena: { eslabones: number; integra: boolean; cabeza?: string; motivo?: string };
  en: string;
  firma: string;
}

/** Donde viven las constancias: fuera del almacén de los clientes, como las anclas. */
export interface AlmacenConstancias {
  agrega(c: ConstanciaBorrado): Promise<void>;
  todas(): Promise<ConstanciaBorrado[]>;
}

export function constanciasEnMemoria(): AlmacenConstancias {
  const todas: ConstanciaBorrado[] = [];
  return { async agrega(c) { todas.push(structuredClone(c)); }, async todas() { return structuredClone(todas); } };
}

export const verificaConstancia = (c: ConstanciaBorrado, verificaFirma: (sinFirma: Omit<ConstanciaBorrado, 'firma'>, firma: string) => boolean) => {
  const { firma, ...sinFirma } = c;
  return verificaFirma(sinFirma, firma);
};

export interface OpcionesSalida {
  /** El almacén crudo: las fichas se leen a través de los plazos y el borrado va al crudo. */
  almacen: Almacen;
  personal: Personal;
  traza: Trazabilidad | null;
  reloj: Reloj;
  constancias: AlmacenConstancias;
  /** La firma de la plataforma (Ed25519 en la app), la misma clase de llave que firma las anclas. */
  firmar: (c: Omit<ConstanciaBorrado, 'firma'>) => string;
  /** La baja ante Meta: desuscribir y revocar el token (`creaBsp().baja`). */
  bsp?: { baja(wabaId: string, motivo: string): Promise<unknown> };
  avisos?: Avisos;
  tarjeta?: TarjetaDeTarifas;
}

const MOTIVO = 'el cliente deja la agencia';
const falla = <T>(error: string): Resultado<T> => ({ ok: false, error });

export function creaSalida(o: OpcionesSalida) {
  const { entra, registra } = creaEntrada({ almacen: conPlazos(o.almacen, o.reloj), personal: o.personal, traza: o.traza });
  const tarjeta = o.tarjeta ?? TARJETA_LABORATORIO;
  const mes = (t: number) => mesDeFacturacion(t, tarjeta);

  /** El archivo, igual cada vez que se arma con el mismo corte y los mismos datos. */
  async function arma(a: Acceso, corte: number): Promise<{ contenido: string; huella: string }> {
    const [fichas, informes, mensajes, casos, pedidos, citas] = await Promise.all([
      a.datos.lista('contactos'), a.datos.lista('informes'), a.datos.lista('mensajes'), a.datos.lista('casos'), a.datos.lista('pedidos'), a.datos.lista('citas'),
    ]);
    const pedidosPorMes: ArchivoSalida['cifras']['pedidosPorMes'] = {};
    for (const p of pedidos) {
      if (p.estado !== 'pagado') continue;
      const m = (pedidosPorMes[mes(p.creadoEn)] ??= { pagados: 0, totalCentavos: 0 });
      m.pagados++;
      m.totalCentavos += p.totalCentavos;
    }
    const citasPorMes: Record<string, number> = {};
    for (const c of citas) if (c.estado === 'confirmada') citasPorMes[mes(c.inicio)] = (citasPorMes[mes(c.inicio)] ?? 0) + 1;
    const archivo: ArchivoSalida = {
      v: 1, cliente: { id: a.i.id, nombre: a.i.nombre }, corte: new Date(corte).toISOString(), fichas,
      cifras: { informes: informes.sort((x, y) => x.mes.localeCompare(y.mes)), porVersion: cifrasPorVersion(mensajes, casos), pedidosPorMes, citasPorMes },
    };
    const contenido = JSON.stringify(archivo, null, 2);
    return { contenido, huella: sha256(contenido) };
  }

  const avisa = async (id: string, texto: string) => {
    await o.avisos?.alCliente(id, { tipo: 'baja', texto });
    await o.avisos?.aLaAgencia(id, { tipo: 'baja', texto });
  };

  return {
    /** RF-142: la baja. El bot calla, la agencia suelta el canal y el cliente se entera. */
    async pideBaja(persona: string, clienteId: string): Promise<Resultado<{ en: number }>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      if (a.i.agencia?.baja) return falla('la baja ya está registrada');
      if (o.bsp) await o.bsp.baja(a.i.canal.wabaId, MOTIVO);
      const i = (await o.almacen.inquilino(clienteId)) ?? a.i;
      const en = o.reloj();
      const agencia: DatosAgencia = { ...i.agencia!, baja: { por: persona, en }, pausa: { motivo: 'baja', detalle: MOTIVO, en } };
      delete agencia.encendido;
      await o.almacen.guardaInquilino({ ...i, estado: 'pausado', motivoPausa: MOTIVO, agencia });
      await registra(a, persona, 'baja', clienteId);
      await avisa(clienteId, `Se registró la baja de ${i.nombre} de la agencia. El asistente ya no contesta: tus clientes te escriben a la app de WhatsApp Business de tu teléfono. El número, la cuenta y el portafolio de Meta son tuyos y se quedan contigo. Quien firmó el contrato de encargado recibirá un archivo con tus fichas y tus cifras, y al entregarlo se borra todo lo demás.`);
      return { ok: true, valor: { en } };
    },

    /** RF-142: el archivo de salida y su huella. Generar otro reemplaza al anterior. */
    async archivo(persona: string, clienteId: string): Promise<Resultado<{ contenido: string; huella: string }>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      const baja = a.i.agencia?.baja;
      if (!baja) return falla('el archivo de salida solo se genera con la baja registrada');
      const en = o.reloj();
      const r = await arma(a, en);
      await o.almacen.guardaInquilino({ ...a.i, agencia: { ...a.i.agencia!, baja: { ...baja, archivo: { huella: r.huella, en, por: persona } } } });
      await registra(a, persona, 'archivo_salida', clienteId, { huella: r.huella });
      return { ok: true, valor: r };
    },

    /** RF-143: la entrega del archivo, el borrado del cliente entero y la constancia firmada. No tiene vuelta atrás. */
    async confirmaEntrega(persona: string, clienteId: string, huella: string): Promise<Resultado<ConstanciaBorrado>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      const baja = a.i.agencia?.baja;
      if (!baja?.archivo) return falla('primero se genera el archivo de salida');
      if (baja.archivo.huella !== huella) return falla('esa no es la huella del archivo generado');
      if ((await arma(a, baja.archivo.en)).huella !== huella) return falla('los datos cambiaron desde que se generó el archivo: genera otro y entrega ese');
      await registra(a, persona, 'entrega', clienteId, { huella });
      await a.traza.drena();
      const v = await a.traza.verifica(clienteId);
      const borrado = (await o.almacen.borraInquilino(clienteId)) ?? {};
      a.traza.olvida(clienteId);
      const sinFirma: Omit<ConstanciaBorrado, 'firma'> = {
        v: 1, cliente: clienteId, pidio: baja.por, entrego: persona, entregadoA: 'quien firmó el contrato de encargado',
        contrato: a.i.agencia?.contrato?.huella ?? null, archivo: huella, borrado,
        cadena: v.ok ? { eslabones: v.n, integra: true, cabeza: v.cabeza } : { eslabones: v.n, integra: false, motivo: v.motivo },
        en: new Date(o.reloj()).toISOString(),
      };
      const c: ConstanciaBorrado = { ...sinFirma, firma: o.firmar(sinFirma) };
      await o.constancias.agrega(c);
      const total = Object.values(borrado).reduce((s, n) => s + n, 0);
      await o.avisos?.aLaAgencia(clienteId, { tipo: 'baja', texto: `Se entregó el archivo de salida y se borraron ${total} documentos del cliente. Queda su constancia firmada (${sha256(canonico(c)).slice(0, 12)}).` });
      return { ok: true, valor: c };
    },
  };
}

export type Salida = ReturnType<typeof creaSalida>;
