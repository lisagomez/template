/**
 * Las fuentes OBSERVABLES de la pyme sintética, sembradas con semilla desde la verdad plantada: CFDI 4.0 (con el
 * escritor de crecimiento-demostrado, `comprobanteXml`), la hoja de costos y el documento de políticas. Lo que la pyme
 * tendría en su carpeta; nunca la verdad misma.
 */
import { comprobanteXml, type ComprobanteXml } from '../../../crecimiento-demostrado/dist/sinteticos/index.js';
import { generador } from '../../../crecimiento-demostrado/dist/index.js';
import { VERDAD } from './verdad.js';

export const RFC_PROPIO = 'TBR250101S10';
export const NOMBRE_PROPIO = 'Tostadora Bruma (sintética)';
export const MESES = ['2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10'] as const;

export interface Documento { readonly nombre: string; readonly texto: string }

const fecha = (mes: string, dia: number): string => {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(a, m - 1, dia, 12, 0, 0)).toISOString().slice(0, 19);
};
const masMeses = (mes: string, n: number): string => {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  const t = a * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
};

function uuidDe(azar: () => number): string {
  const h = Array.from({ length: 32 }, () => Math.floor(azar() * 16).toString(16)).join('').toUpperCase();
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-A${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export interface ClienteB2B { readonly rfc: string; readonly nombre: string; readonly segmento: 'CAF' | 'RES' }

/** 18 cafeterías y la distribuidora: RFC con la forma de una persona moral, sintéticos. */
export function clientesB2B(): ClienteB2B[] {
  const cafes = Array.from({ length: VERDAD.activos.CAF }, (_, i) => ({
    rfc: `CAF2501${String(10 + i).padStart(2, '0')}S${String(i).padStart(2, '0')}`, nombre: `Cafetería ${i + 1} (sintética)`, segmento: 'CAF' as const,
  }));
  return [...cafes, { rfc: 'DAL240301S77', nombre: 'Distribuidora Altiplano (sintética)', segmento: 'RES' }];
}

function factura(azar: () => number, mes: string, folio: number, c: { rfc: string; nombre: string }, importe: number, metodo: 'PUE' | 'PPD', global = false): ComprobanteXml {
  return {
    uuid: uuidDe(azar), tipo: 'I', fecha: fecha(mes, global ? 28 : 5), folio: String(folio), emisor: { rfc: RFC_PROPIO, nombre: NOMBRE_PROPIO },
    receptor: c, moneda: 'MXN', metodo, conceptos: [{ descripcion: global ? 'Suscripciones de café (público en general)' : 'Café de especialidad tostado', importe, descuento: 0 }],
    ...(global ? { global: { mes: mes.slice(5, 7), anio: mes.slice(0, 4) } } : {}),
  };
}

function pago(azar: () => number, mes: string, folio: number, c: { rfc: string; nombre: string }, uuid: string, monto: number): ComprobanteXml {
  return {
    uuid: uuidDe(azar), tipo: 'P', fecha: fecha(mes, 10), folio: `P${folio}`, emisor: { rfc: RFC_PROPIO, nombre: NOMBRE_PROPIO }, receptor: c, moneda: 'XXX', conceptos: [],
    pagos: [{ fecha: fecha(mes, 10), documentos: [{ uuid, pagado: monto + Math.floor((monto * 16 + 50) / 100), saldoAnterior: monto + Math.floor((monto * 16 + 50) / 100), parcialidad: 1 }] }],
  };
}

/** Un año de CFDI: cada cafetería y la distribuidora facturan al mes (PPD, cobro a 30 y 45 días) y una global de suscripciones (PUE). */
export function cfdiDeLaPyme(semilla = VERDAD.semilla): Documento[] {
  const azar = generador(semilla);
  const docs: Documento[] = [];
  let folio = 1000;
  const clientes = clientesB2B();
  for (const mes of MESES) {
    for (const c of clientes) {
      const base = c.segmento === 'CAF' ? VERDAD.ticketMensualCentavos.CAF : VERDAD.ticketMensualCentavos.RES * VERDAD.activos.RES;
      const importe = base + Math.round((azar() - 0.5) * base * 0.1);
      const f = factura(azar, mes, folio++, c, importe, 'PPD');
      docs.push({ nombre: `ingreso-${f.uuid}.xml`, texto: comprobanteXml(f) });
      const cobro = masMeses(mes, c.segmento === 'CAF' ? 1 : 2);
      if (cobro <= VERDAD.corte) {
        const p = pago(azar, cobro, folio++, c, f.uuid, importe);
        docs.push({ nombre: `pago-${p.uuid}.xml`, texto: comprobanteXml(p) });
      }
    }
    const subs = VERDAD.activos.SUS * VERDAD.ticketMensualCentavos.SUS;
    const g = factura(azar, mes, folio++, { rfc: 'XAXX010101000', nombre: 'PUBLICO EN GENERAL' }, subs, 'PUE', true);
    docs.push({ nombre: `ingreso-${g.uuid}.xml`, texto: comprobanteXml(g) });
  }
  return docs;
}

export const catalogoCsv = (): string => ['rfc,segmento', ...clientesB2B().map((c) => `${c.rfc},${c.segmento}`)].join('\n');

/** La hoja de costos fijos de la dueña (centavos al mes). */
export const COSTOS_FIJOS: readonly (readonly [string, number])[] = [
  ['renta del tostador', 1_800_000], ['sueldos (4 personas)', 4_400_000], ['energía y gas', 650_000], ['camioneta de ruta', 600_000], ['empaque y etiquetas', 400_000],
];
export const costosCsv = (): string => ['concepto,centavos_mes', ...COSTOS_FIJOS.map(([c, m]) => `${c},${m}`)].join('\n');

/** Las políticas de la casa, en el formato del Oráculo (`[COD-nn] VEREDICTO …`). */
export const POLITICAS = [
  '# Políticas de Tostadora Bruma (sintéticas)',
  '',
  '[COD-01] PROHIBIDO dar crédito de más de 30 días a una cafetería nueva.',
  '[COD-02] PROHIBIDO prometer tostado de menos de 7 días si la ruta no sale esa semana.',
  '[COD-03] PERMITIDO dar una bolsa de muestra por cafetería visitada.',
  '',
].join('\n');
