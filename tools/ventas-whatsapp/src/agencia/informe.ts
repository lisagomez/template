/**
 * El informe del mes a cada cliente de la agencia (RF-140 y RF-147). Al cerrar un mes de facturación de Meta, el `tic`
 * cuenta los mensajes que mandó el bot, lo que salió gratis y por qué, y lo que cobrará Meta. Marca cada cifra que
 * depende de algo no verificado: la tarjeta de tarifas, el precio que Meta todavía no confirmó y cómo marca Meta los
 * mensajes del cupo. Suma los ajustes encendidos en el mes. Solo cifras y nombres de campo: ningún texto de una
 * conversación ni un teléfono.
 * El informe se guarda en el cliente, uno por mes, y sale por los avisos fuera del chat. Se cuenta en dólares, la moneda
 * de la tarjeta.
 */
import { HORA } from '../comun/base.js';
import type { Almacen, AlmacenInquilino } from '../almacen/almacen.js';
import { mesDeFacturacion, type TarjetaDeTarifas } from '../meta/tarifas.js';
import type { Inquilino, Mensaje } from '../modelo.js';
import { diferencias, type DiferenciaVersion } from './cambios.js';
import type { Avisos } from './vigilancia.js';

export interface AjusteDelMes { version: string; encendidoEn: number; diferencias: DiferenciaVersion[] }

export interface InformeMes {
  /** El mes de facturación de Meta: `2026-12`. */
  mes: string;
  generadoEn: number;
  /** Los mensajes que salieron por la API en nombre del cliente: los del bot, las plantillas y los del panel. */
  enviados: number;
  porCategoria: Record<string, number>;
  gratis: { cupo: number; atencion: number; anuncio: number };
  cobrados: number;
  /** Lo que cobrará Meta, en micro-dólares. */
  costoMicros: number;
  /** Cuántos traen el precio que dijo Meta en su webhook; los demás llevan lo que se estimó al enviar. */
  conPrecioDeMeta: number;
  tarjeta: string;
  /** Por qué una cifra no está verificada. Vacía: todo lo que el informe dice lo confirmó Meta o una fuente verificada. */
  noVerificado: string[];
  /** RF-147. */
  ajustes: AjusteDelMes[];
}

/** El primer y el último instante (exclusivo) de un mes de facturación. */
export function limitesDelMes(mes: string, tarjeta: TarjetaDeTarifas): { desde: number; hasta: number } {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  const inicio = (y: number, n: number) => Date.UTC(y, n - 1, 1) - tarjeta.desfaseMesHoras * HORA;
  return { desde: inicio(a, m), hasta: m === 12 ? inicio(a + 1, 1) : inicio(a, m + 1) };
}

export const mesSiguiente = (mes: string) => {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
};

/** RF-147: los ajustes que se encendieron en el periodo, con lo que cambiaron. */
export async function ajustesEncendidosEn(datos: AlmacenInquilino, desde: number, hasta: number): Promise<AjusteDelMes[]> {
  const salida: AjusteDelMes[] = [];
  for (const c of await datos.lista('cambios')) {
    if (c.estado !== 'encendido' || !c.version || !c.desde || !c.tipos.includes('ajuste') || c.encendidoEn === undefined || c.encendidoEn < desde || c.encendidoEn >= hasta) continue;
    const [v, b] = await Promise.all([datos.lee('versiones', c.version), datos.lee('versiones', c.desde)]);
    if (v && b) salida.push({ version: c.version, encendidoEn: c.encendidoEn, diferencias: diferencias(b.contenido, v.contenido).filter((d) => d.tipo === 'ajuste') });
  }
  return salida.sort((x, y) => x.encendidoEn - y.encendidoEn);
}

/** Cómo quedó un mensaje: el precio de Meta manda; sin él, lo que se estimó al enviar. */
function clase(m: Mensaje): 'cobrado' | 'cupo' | 'atencion' | 'anuncio' {
  const cobrado = m.precio ? m.precio.billable : (m.costoEstimadoMicros ?? 0) > 0;
  if (cobrado) return 'cobrado';
  if ((m.precio?.tipo ?? m.tipoPrecio) === 'free_entry_point') return 'anuncio';
  return m.usaCupo ? 'cupo' : 'atencion';
}

/** El informe de un mes, con lo que hay en el almacén del cliente. */
export async function calculaInforme(datos: AlmacenInquilino, mes: string, tarjeta: TarjetaDeTarifas, ahora: number): Promise<InformeMes> {
  const enviados = (await datos.lista('mensajes')).filter((m) => m.direccion === 'saliente' && mesDeFacturacion(m.instante, tarjeta) === mes);
  const porCategoria: Record<string, number> = {};
  const gratis = { cupo: 0, atencion: 0, anuncio: 0 };
  let cobrados = 0;
  let costoMicros = 0;
  let anuncioEstimado = 0;
  for (const m of enviados) {
    const c = m.precio?.categoria ?? m.categoria ?? 'service';
    porCategoria[c] = (porCategoria[c] ?? 0) + 1;
    const k = clase(m);
    if (k === 'cobrado') { cobrados++; costoMicros += (m.precio ? m.costoMicros : m.costoEstimadoMicros) ?? 0; } else gratis[k]++;
    if (k === 'anuncio' && !m.precio) anuncioEstimado++;
  }
  const conPrecioDeMeta = enviados.filter((m) => m.precio).length;
  const noVerificado: string[] = [];
  if (cobrados && !tarjeta.verificada) noVerificado.push(`las tarifas salen de la tarjeta ${tarjeta.id}, que no está verificada contra la de Meta: el monto es una estimación`);
  if (conPrecioDeMeta < enviados.length) noVerificado.push(`${enviados.length - conPrecioDeMeta} mensajes no traen todavía el precio de Meta: su tipo y su costo son los que se estimaron al enviar`);
  if (anuncioEstimado) noVerificado.push('la ventana gratis por anuncio se supuso abierta su tope entero; Meta puede cerrarla antes');
  if (gratis.cupo) noVerificado.push('los gratis del cupo los cuenta este sistema: no se ha visto cómo los marca Meta');
  const { desde, hasta } = limitesDelMes(mes, tarjeta);
  return {
    mes, generadoEn: ahora, enviados: enviados.length, porCategoria, gratis, cobrados, costoMicros, conPrecioDeMeta,
    tarjeta: tarjeta.id, noVerificado, ajustes: await ajustesEncendidosEn(datos, desde, hasta),
  };
}

const usd = (micros: number) => `${(micros / 1e6).toFixed(2)} USD`;
const nombreDelMes = (mes: string) => {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  return new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(a, m - 1, 15));
};

/** Lo que lee el cliente: cifras, sin texto de conversaciones. */
export function textoDelInforme(i: Inquilino, inf: InformeMes, cupo: number): string {
  const libres = inf.gratis.cupo + inf.gratis.atencion + inf.gratis.anuncio;
  const partes = [
    `Informe de ${nombreDelMes(inf.mes)} de ${i.nombre}: se enviaron ${inf.enviados} mensajes en tu nombre.`,
    `Gratis: ${libres} (${inf.gratis.cupo} del cupo de ${cupo.toLocaleString('es-MX')} al mes, ${inf.gratis.anuncio} por anuncio y ${inf.gratis.atencion} en la ventana de atención). Con costo: ${inf.cobrados}.`,
    `Meta te cobrará ${inf.noVerificado.length ? 'cerca de ' : ''}${usd(inf.costoMicros)}.`,
    ...(inf.noVerificado.length ? [`No verificado: ${inf.noVerificado.join('; ')}.`] : []),
    inf.ajustes.length
      ? `Ajustes encendidos este mes: ${inf.ajustes.map((a) => a.diferencias.map((d) => d.campo).join(', ')).join('; ')}.`
      : 'Este mes no se encendió ningún ajuste.',
  ];
  return partes.join(' ');
}

export interface OpcionesInformes {
  almacen: Almacen;
  reloj: () => number;
  tarjeta: TarjetaDeTarifas;
  avisos?: Avisos;
}

/** El cierre de mes en el `tic`: cada mes cerrado desde el contrato tiene su informe, y sale una sola vez. */
export function creaInformes(o: OpcionesInformes) {
  return {
    async tic(): Promise<number> {
      const ahora = o.reloj();
      const actual = mesDeFacturacion(ahora, o.tarjeta);
      let n = 0;
      for (const i of await o.almacen.inquilinos()) {
        if (!i.agencia?.contrato || i.agencia.baja) continue;
        const datos = o.almacen.de(i.id);
        for (let mes = mesDeFacturacion(i.agencia.contrato.en, o.tarjeta); mes < actual; mes = mesSiguiente(mes)) {
          if (await datos.lee('informes', mes)) continue;
          const inf = await calculaInforme(datos, mes, o.tarjeta, ahora);
          await datos.guarda('informes', mes, inf);
          const aviso = { tipo: 'informe_mes' as const, texto: textoDelInforme(i, inf, o.tarjeta.cupoServicioMensual.cantidad) };
          await o.avisos?.alCliente(i.id, aviso);
          await o.avisos?.aLaAgencia(i.id, aviso);
          n++;
        }
      }
      return n;
    },
  };
}
