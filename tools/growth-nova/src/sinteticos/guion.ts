/**
 * El guion OBSERVABLE de la dueña sintética: lo que contestaría en la entrevista, con sus «no sé». Los conteos que da
 * (interesados y compras por canal en 90 días) se sortean desde la verdad plantada con semilla: ella reporta lo que
 * observó, nunca los parámetros. La entrevista solo recibe estas respuestas por A2A; la verdad no viaja.
 */
import { generador } from '../../../crecimiento-demostrado/dist/index.js';
import { VERDAD, type CanalPlantado } from './verdad.js';

export interface Respuesta { readonly texto: string; readonly valor: unknown }

/** Poisson (Knuth) y Binomial (suma de Bernoulli): bastan para conteos de decenas. */
export function sorteador(semilla: number) {
  const u = generador(semilla);
  const poisson = (lambda: number): number => {
    const limite = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do { k += 1; p *= u(); } while (p > limite);
    return k - 1;
  };
  const binomial = (n: number, p: number): number => {
    let x = 0;
    for (let i = 0; i < n; i++) if (u() < p) x += 1;
    return x;
  };
  return { poisson, binomial };
}

export interface CanalVisto { readonly canal: string; readonly nombre: string; readonly gastoCentavos: number; readonly leads: number; readonly clientes: number; readonly segmento: string }

/** A qué segmento le llega cada canal: lo sabe la dueña, es observable. */
const SEGMENTO_DEL_CANAL: Readonly<Record<string, string>> = { muestras: 'CAF', referidos: 'CAF', pauta: 'SUS', ferias: 'SUS' };

export function observaCanales(semilla: number): CanalVisto[] {
  const s = sorteador(semilla);
  return (Object.entries(VERDAD.canales) as [string, CanalPlantado][]).map(([canal, c]) => {
    const leads = s.poisson((c.leadsPorMil * c.gasto90dCentavos) / 100_000);
    return { canal, nombre: c.nombre, gastoCentavos: c.gasto90dCentavos, leads, clientes: s.binomial(leads, c.conversion), segmento: SEGMENTO_DEL_CANAL[canal]! };
  });
}

/** Bajas en `meses` meses de exposición, por segmento con churn plantado. */
export function observaBajas(semilla: number, meses: number): Record<'CAF' | 'SUS', { exposicion: number; bajas: number }> {
  const s = sorteador(semilla ^ 0x5bd1e995);
  const de = (seg: 'CAF' | 'SUS') => {
    const exposicion = VERDAD.activos[seg] * meses;
    return { exposicion, bajas: s.binomial(exposicion, VERDAD.churn[seg]) };
  };
  return { CAF: de('CAF'), SUS: de('SUS') };
}

const pesos = (c: number) => `${Math.round(c / 100).toLocaleString('es-MX')} pesos`;

export function guionDeLaDuena(semilla = VERDAD.semilla): Readonly<Record<string, Respuesta>> {
  const canales = observaCanales(semilla);
  const bajas = observaBajas(semilla, 1);
  return {
    'negocio.usuario': { texto: 'El último fue Café Ámbar, una cafetería de especialidad del centro; nos lo recomendó otro cliente.', valor: 'El último fue Café Ámbar, una cafetería de especialidad del centro; nos lo recomendó otro cliente.' },
    'negocio.dolor': { texto: 'Tardamos en entregar las suscripciones: llegan dos o tres días tarde y muchos cancelan al tercer mes.', valor: 'Tardamos en entregar las suscripciones: llegan dos o tres días tarde y muchos cancelan al tercer mes.' },
    'negocio.costo': { texto: 'Cada suscriptor que se va eran 390 pesos al mes.', valor: 'Cada suscriptor que se va eran 390 pesos al mes.' },
    'negocio.flujo': { texto: 'Le llevamos muestra, la probó el barista, le mandamos precios por WhatsApp y a la semana hizo su primer pedido.', valor: 'Le llevamos muestra, la probó el barista, le mandamos precios por WhatsApp y a la semana hizo su primer pedido.' },
    'negocio.solucion': { texto: 'Café de especialidad tostado cada semana y entregado listo para servir.', valor: 'Café de especialidad tostado cada semana y entregado listo para servir.' },
    'negocio.kpi': { texto: 'Las bolsas que vendemos al mes; no tenemos control de cuánto nos deja cada cliente.', valor: 'Las bolsas que vendemos al mes; no tenemos control de cuánto nos deja cada cliente.' },
    'negocio.destino': { texto: 'Por ruta propia dos veces por semana y por paquetería para las suscripciones.', valor: 'Por ruta propia dos veces por semana y por paquetería para las suscripciones.' },
    'nicho.segmentos': {
      texto: `Cafeterías: ${VERDAD.activos.CAF} activas, unos 6,800 al mes cada una, ${bajas.CAF.bajas} se fue el mes pasado, pagan a 30 días. Suscriptores: ${VERDAD.activos.SUS}, 390 al mes, ${bajas.SUS.bajas} cancelaron. Restaurantes por la Distribuidora Altiplano: ${VERDAD.activos.RES}, unos 1,750 al mes cada uno, nos paga a 45 días.`,
      valor: [
        { id: 'CAF', nombre: 'Cafeterías de especialidad', activos: VERDAD.activos.CAF, ticketMensualCentavos: VERDAD.ticketMensualCentavos.CAF, bajasMes: bajas.CAF.bajas, pagador: 'empresa', diasDeCobro: 30, aliado: null },
        { id: 'SUS', nombre: 'Suscriptores en casa', activos: VERDAD.activos.SUS, ticketMensualCentavos: VERDAD.ticketMensualCentavos.SUS, bajasMes: bajas.SUS.bajas, pagador: 'cliente', diasDeCobro: 0, aliado: null },
        { id: 'RES', nombre: 'Restaurantes por la distribuidora', activos: VERDAD.activos.RES, ticketMensualCentavos: VERDAD.ticketMensualCentavos.RES, bajasMes: 0, pagador: 'distribuidor', diasDeCobro: 45, aliado: 'A1' },
      ],
    },
    'oferta.promesas': { texto: 'Café tostado hace menos de 7 días al entregarlo; lo demostramos con la fecha de tueste impresa en cada bolsa.', valor: 'Café tostado hace menos de 7 días al entregarlo; lo demostramos con la fecha de tueste impresa en cada bolsa.' },
    'oferta.garantia': { texto: 'No sé; nunca nos ha tocado devolver un lote.', valor: null },
    'adquisicion.canales': {
      texto: canales.map((c) => `${c.nombre}: ${pesos(c.gastoCentavos)}, ${c.leads} interesados, ${c.clientes} compraron`).join('; '),
      valor: canales,
    },
    'finanzas.margenBruto': { texto: 'Como el 42 % se nos va en grano verde, tueste y empaque.', valor: 0.42 },
    'finanzas.caja': { texto: 'Unos 210 mil pesos entre caja y banco.', valor: 21_000_000 },
    'red.eslabones': {
      texto: 'Somos dos socias: yo opero y Teresa puso el capital. La Distribuidora Altiplano se queda con el 18 % de lo de restaurantes y le dejaría unos 6 mil vender otra marca, según su propia cotización. Agencia Lumbre nos cobra 9 mil al mes; su tarifa de lista para una cuenta chica es de 8 mil.',
      valor: [
        { id: 'C1', nombre: 'Mariana Vela (sintética)', tipo: 'socio_interno', rol: 'Opera el tostador y vende', enLaMesa: true, horasMes: 200, segmento: null, recibeMensualCentavos: 3_000_000, alternativaMensualCentavos: 3_800_000, fuenteAlternativa: 'entrevista: lo que ganaba como gerente de cafetería en 2024', aportaCapitalCentavos: 15_000_000 },
        { id: 'C2', nombre: 'Teresa Ruiz (sintética)', tipo: 'socio_interno', rol: 'Socia capitalista', enLaMesa: true, horasMes: 12, segmento: null, recibeMensualCentavos: 0, alternativaMensualCentavos: null, fuenteAlternativa: null, aportaCapitalCentavos: 60_000_000 },
        { id: 'A1', nombre: 'Distribuidora Altiplano (sintética)', tipo: 'aliado_vertical', rol: 'Revende a restaurantes', enLaMesa: false, horasMes: 40, segmento: 'RES', recibeMensualCentavos: Math.round(0.18 * VERDAD.activos.RES * VERDAD.ticketMensualCentavos.RES), alternativaMensualCentavos: 600_000, fuenteAlternativa: 'entrevista: su propia cotización por vender otra marca', aportaCapitalCentavos: 0 },
        { id: 'AT1', nombre: 'Agencia Lumbre (ficticia)', tipo: 'aliado_transversal', rol: 'Marketing y crecimiento', enLaMesa: false, horasMes: 16, segmento: null, recibeMensualCentavos: 900_000, alternativaMensualCentavos: 800_000, fuenteAlternativa: 'entrevista: su tarifa de lista para una cuenta chica', aportaCapitalCentavos: 0 },
      ],
    },
    'plan.objetivos': {
      texto: 'Yo necesito 30 mil al mes hoy y 60 mil en tres años, quiero 6 millones de patrimonio a diez y salir en doce años; riesgo medio. Teresa quiere su dinero de vuelta con crecimiento, riesgo alto, salida a ocho años.',
      valor: [
        { parte: 'C1', objetivoHoyCentavos: 3_000_000, objetivo3aCentavos: 6_000_000, patrimonio10aCentavos: 600_000_000, salidaAnios: 12, riesgo: 'medio', prioridad: 'equilibrio', dedicacion: 'completa' },
        { parte: 'C2', objetivoHoyCentavos: 0, objetivo3aCentavos: 2_000_000, patrimonio10aCentavos: 300_000_000, salidaAnios: 8, riesgo: 'alto', prioridad: 'crecimiento', dedicacion: 'parcial' },
      ],
    },
    'escenarios.premortem': {
      texto: 'En el mes 8 la Distribuidora Altiplano se fue con otro tostador y perdimos la ruta de restaurantes. Desde el mes 10 las cafeterías nos pagaban a 60 días.',
      valor: 'En el mes 8 la Distribuidora Altiplano se fue con otro tostador y perdimos la ruta de restaurantes. Desde el mes 10 las cafeterías nos pagaban a 60 días.',
    },
    'escenarios.eslabonesFuturos': {
      texto: 'Quiero sumar a Lucía, una barista que capacite a las cafeterías, desde el mes 4; le ofrezco 10 mil al mes y en otra tostadora le pagan 12 mil por lo mismo.',
      valor: [{ id: 'E1', nombre: 'Lucía Paz (sintética)', tipo: 'aliado_transversal', rol: 'Capacita baristas en molienda', enLaMesa: false, horasMes: 30, segmento: null, recibeMensualCentavos: 1_000_000, alternativaMensualCentavos: 1_200_000, fuenteAlternativa: 'entrevista: lo que le paga otra tostadora por lo mismo', aportaCapitalCentavos: 0, desdeMes: 4 }],
    },
    'escenarios.topeCaja': { texto: 'Hasta 150 mil pesos frente a la mejor opción.', valor: 15_000_000 },
  };
}

/**
 * Los pesos los da ella, sobre los escenarios que le presentaron y por lo que cada uno dice (no por su id): el base,
 * el de la distribuidora que se va y el de los pagos tarde. Un escenario que no reconoce no lo pesa.
 */
export function pesosDeLaDuena(escenarios: readonly { id: string; tipos: readonly string[] }[]): Respuesta {
  const peso = (e: { id: string; tipos: readonly string[] }): number | null =>
    e.id === 'base' ? 0.5 : e.tipos.includes('sale-aliado') ? 0.3 : e.tipos.includes('paga-tarde') ? 0.2 : null;
  const valor = Object.fromEntries(escenarios.flatMap((e) => { const p = peso(e); return p === null ? [] : [[e.id, p] as const]; }));
  return { texto: 'Base 50, que se vaya la distribuidora 30, que paguen tarde 20.', valor };
}

/** La dueña elige con su regla: el escenario que se lee como «se va la distribuidora» es el que nombra al aliado vertical. */
export const ESCENARIO_QUE_TEME = (escenarios: readonly { id: string; tipos: readonly string[] }[]): string | null =>
  escenarios.find((e) => e.tipos.includes('sale-aliado'))?.id ?? null;

export const CONFIRMA_CHOQUES: Respuesta = { texto: 'Sí, así fue.', valor: true };

/**
 * Su regla para escoger, que es de ella: entre las opciones recomendables, la que menos pierde si se va la
 * distribuidora. La cita textual va con su elección.
 */
export function eligeLaDuena(opciones: readonly { opcion: string; recomendable: boolean; perdidaEn: Readonly<Record<string, number>> }[], teme: string): Respuesta {
  const candidatas = opciones.filter((o) => o.recomendable);
  const lista = candidatas.length ? candidatas : opciones;
  const elegida = [...lista].sort((a, b) => (a.perdidaEn[teme] ?? 0) - (b.perdidaEn[teme] ?? 0))[0]!;
  return { texto: `Escojo «${elegida.opcion}»: prefiero la que aguanta si se va la distribuidora.`, valor: { opcion: elegida.opcion } };
}

/**
 * El MUNDO responde a un reparto: lo que la operación observaría una semana si invierte `asignacion` en cada canal.
 * Es del lado del generador (lee la verdad plantada); el kernel solo ve los conteos.
 */
export function eventosDeLaSemana(semilla: number, asignacion: readonly { canal: string; asignacionCentavos: number }[], periodo: string) {
  const s = sorteador(semilla);
  return asignacion.map((a) => {
    const c = (VERDAD.canales as Record<string, CanalPlantado>)[a.canal]!;
    const leads = s.poisson((c.leadsPorMil * a.asignacionCentavos) / 100_000);
    return { canal: a.canal, gastoCentavos: a.asignacionCentavos, leads, clientes: s.binomial(leads, c.conversion), periodo };
  });
}
