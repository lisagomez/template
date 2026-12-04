/**
 * Entradas fijas para L10 (sin cambio silencioso): el tablero del dueño sobre un inquilino con dos campañas (una sin
 * ventas, otra sin gasto), orgánico y directo, y sobre uno sin conversaciones (las divisiones entre cero). La foto
 * ANTES de importar el glosario está en `glosario-antes.json`; `pruebas/glosario.ts` exige que toda diferencia esté
 * listada, con su porqué, en `tools/glosario-meta/fuentes/cambios.json`.
 */
import { tableroDelDueno, TARJETA_LABORATORIO } from '../../dist/index.js';

type Col = Record<string, unknown[]>;
const almacen = (c: Col) => ({ inquilinoId: 'fijo', lista: async (n: string) => c[n] ?? [], lee: async () => undefined, guarda: async () => {} });
const origen = (tipo: string, extra: Record<string, unknown> = {}) => ({ tipo, registradoEn: 0, ...extra });
const conv = (id: string, o: Record<string, unknown>) => ({ id, origen: o, historialOrigenes: [o] });

function inquilino(): Col {
  const c1 = origen('anuncio', { campanaId: 'k1', anuncioId: 'a1' });
  const c2 = origen('anuncio', { campanaId: 'k2', anuncioId: 'a2' });
  const c3 = origen('anuncio', { campanaId: 'k3', anuncioId: 'a3' });
  const conversaciones = [conv('v1', c1), conv('v2', c1), conv('v3', c1), conv('v4', c2), conv('v5', c3), conv('v6', origen('organico', { etiqueta: 'QR-MESA' })), conv('v7', origen('directo'))];
  return {
    conversaciones, origenes: [],
    pedidos: [
      { conversacionId: 'v1', estado: 'pagado', totalCentavos: 45_000, creadoEn: 10 },
      { conversacionId: 'v2', estado: 'pagado', totalCentavos: 33_333, creadoEn: 10 },
      { conversacionId: 'v3', estado: 'pendiente', totalCentavos: 99_999, creadoEn: 10 },
      { conversacionId: 'v5', estado: 'pagado', totalCentavos: 12_000, creadoEn: 10 },
      { conversacionId: 'v6', estado: 'pagado', totalCentavos: 20_000, creadoEn: 10 },
    ],
    gastoAnuncios: [
      { campanaId: 'k1', nombre: 'Campaña con ventas', gastoCentavos: 30_000, anuncios: ['a1'] },
      { campanaId: 'k2', nombre: 'Campaña sin ventas', gastoCentavos: 15_000, anuncios: ['a2'] },
      { campanaId: 'k3', nombre: 'Campaña sin gasto', gastoCentavos: 0, anuncios: ['a3'] },
    ],
    mensajes: [
      { conversacionId: 'v1', direccion: 'saliente', costoMicros: 39_700 }, { conversacionId: 'v1', direccion: 'saliente' },
      { conversacionId: 'v4', direccion: 'saliente', costoMicros: 8_500 }, { conversacionId: 'v6', direccion: 'saliente' },
    ],
    usoIa: [{ conversacionId: 'v1', costoMicros: 1_200 }, { conversacionId: 'v2', costoMicros: null }],
    eventos: [{ conversacionId: 'v1', estado: 'aceptado' }],
  };
}

export async function salidas() {
  const t = (c: Col) => tableroDelDueno(almacen(c) as never, TARJETA_LABORATORIO);
  return JSON.parse(JSON.stringify({ inquilino: await t(inquilino()), vacio: await t({}) })) as Record<string, unknown>;
}
