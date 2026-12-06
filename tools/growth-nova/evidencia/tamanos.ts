/**
 * Los sintéticos del p95 (PRP-024, fase 6) con el tamaño que fijó el laboratorio el 2026-12-06 (pregunta 3 del PRP).
 * Los generadores de `sinteticos/` dan 1 anuncio × 3 títulos y 2 conjuntos; aquí se replican con otras semillas y otros
 * ids hasta el tamaño pedido, con la misma forma de Meta. Sirven para medir tiempo: su verdad plantada ya no es la de
 * las pruebas, y los generadores de las pruebas no se tocan.
 */
import { respuestaDePruebaAB, respuestaDeTitulos, TITULOS_PLANTADOS, ventasPlantadas } from '../dist/sinteticos/index.js';

export const TAMANOS = {
  componentes: { anuncios: 30, titulos: 5, dias: 90 },
  prueba_ab: { celdas: 3, dias: 14 },
  conciliacion: { conjuntos: 20, dias: 90 },
} as const;

const id = (prefijo: string, n: number) => `${prefijo}${String(n).padStart(18 - prefijo.length, '0')}`;

/** Insights por anuncio, título y día: `anuncios × titulos × dias` filas desglosadas por `title_asset`. */
export function componentesDeTamano(t: { anuncios: number; titulos: number; dias: number }): { data: Record<string, unknown>[] } {
  const porLlamada = TITULOS_PLANTADOS.length;
  const data: Record<string, unknown>[] = [];
  for (let a = 0; a < t.anuncios; a++) {
    for (let k = 0; k * porLlamada < t.titulos; k++) {
      for (const f of respuestaDeTitulos({ semilla: 1 + a * 100 + k, entrega: 'al-azar', dias: t.dias }).data) {
        const titulo = 3 * k + TITULOS_PLANTADOS.findIndex((x) => x.id === (f.title_asset as { id: string }).id);
        if (titulo >= t.titulos) continue;
        data.push({ ...f, ad_id: id('12021', a + 1), ad_name: `Anuncio sintético ${a + 1}`, title_asset: { text: `Título sintético ${titulo + 1}`, id: id('12022', titulo + 1) } });
      }
    }
  }
  return { data };
}

/** Las celdas del estudio y sus Insights diarios: el generador ya da las 3 celdas de la propuesta. */
export function pruebaABDeTamano(t: { celdas: number; dias: number }) {
  const r = respuestaDePruebaAB({ semilla: 1, dias: t.dias });
  if (r.celdas.data.length !== t.celdas) throw new Error(`el generador da ${r.celdas.data.length} celdas, no ${t.celdas}`);
  return r;
}

/** Gasto, compras y valor por conjunto y día, y el registro de ventas de todos los conjuntos. `conjuntos` va de 2 en 2. */
export function conciliacionDeTamano(t: { conjuntos: number; dias: number }) {
  if (t.conjuntos % 2 !== 0) throw new Error('el generador de ventas da los conjuntos de 2 en 2');
  const data: Record<string, unknown>[] = [];
  const ventas: { fecha: string; total: number; pedidos: number }[] = [];
  const ids = new Map<string, number>();
  let periodo = { desde: '', hasta: '' };
  for (let k = 0; k < t.conjuntos / 2; k++) {
    const v = ventasPlantadas({ semilla: 1 + k, dias: t.dias });
    for (const f of v.insights.data) {
      const propio = `${k}/${String(f.adset_id)}`;
      if (!ids.has(propio)) ids.set(propio, ids.size + 1);
      const c = ids.get(propio)!;
      data.push({ ...f, adset_id: id('12020', c), adset_name: `Conjunto sintético ${c}` });
    }
    ventas.push(...v.registro.ventas); // cada semilla suma su día: el registro trae varias ventas por fecha
    periodo = { desde: v.registro.desde, hasta: v.registro.hasta }; // el mismo periodo con cualquier semilla
  }
  return { insights: { data }, registro: { ...periodo, ventas } };
}
