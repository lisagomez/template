/**
 * Lo que ve el proveedor de IA (RF-138). El orquestador arma la petición con lo que tiene a mano y, antes de que salga,
 * esta vista la recorta. Dos reglas:
 *  - del resultado de una herramienta, el modelo ve solo los campos que esa herramienta declara aquí; lo no declarado
 *    no sale. Hasta la fase 1 del modo agencia, tras `crear_pedido` la segunda llamada llevaba el pedido entero, con
 *    el teléfono de quien escribe (`waId`), y el adaptador real lo serializaba al proveedor;
 *  - el número de quien escribe, si aparece en un texto (lo tecleó, o quedó en el historial), va reemplazado.
 * Lo que la persona escribe de sí misma (su nombre, su dirección) sí va: lo cubre el compromiso de no entrenar (RF-103),
 * no este código. Un teléfono AJENO que alguien teclee tampoco se toca: RF-138 habla del de quien escribe.
 */
import type { MensajeModelo, PeticionModelo } from './modelos.js';

/** Por herramienta, los campos de su resultado que ve el modelo. `motivo` sale siempre: es lo que queda sin datos. */
export const CAMPOS_PARA_EL_MODELO: Readonly<Record<string, readonly string[]>> = {
  buscar_producto: ['consulta', 'productos'],
  ver_catalogo: ['productos'],
  responder_politica: ['id', 'pregunta', 'respuesta'],
  // El pedido sin `waId`, `entrega` (la dirección) ni `facturacion` (el RFC); `retailerIds` y `productos`, si faltaron.
  crear_pedido: ['id', 'items', 'subtotalCentavos', 'envioCentavos', 'totalCentavos', 'moneda', 'estado', 'notas', 'retailerIds', 'productos'],
};

export const SU_NUMERO = '[su número]';

/**
 * Reemplaza el número de `waId` en `texto`, con o sin lada ni código de país, y con espacios, guiones, puntos o
 * paréntesis. Un tramo de cifras que contiene los últimos 7 dígitos de `waId` sale entero: si se lleva una cifra
 * vecina, se pierde de más, nunca de menos.
 */
export function sinSuNumero(texto: string, waId: string): string {
  const firma = waId.replace(/\D/g, '').slice(-7);
  if (firma.length < 7) return texto;
  return texto.replace(/\+?\(?\d[\d\s().-]*\d/g, (tramo) => (tramo.replace(/\D/g, '').includes(firma) ? SU_NUMERO : tramo));
}

const recorta = (herramienta: string | undefined, datos: Record<string, unknown>) => {
  const campos = new Set([...(CAMPOS_PARA_EL_MODELO[herramienta ?? ''] ?? []), 'motivo']);
  return Object.fromEntries(Object.entries(datos).filter(([k]) => campos.has(k)));
};

const limpia = (v: unknown, waId: string): unknown =>
  typeof v === 'string' ? sinSuNumero(v, waId)
    : Array.isArray(v) ? v.map((x) => limpia(x, waId))
      : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, limpia(x, waId)]))
        : v;

/** La petición tal como sale al proveedor: resultados recortados por herramienta y sin el número de quien escribe. */
export function vistaParaModelo(p: PeticionModelo, waId: string): PeticionModelo {
  const mensajes = p.mensajes.map((m): MensajeModelo => ({
    ...m, texto: sinSuNumero(m.texto, waId),
    ...(m.datos ? { datos: limpia(recorta(m.herramienta, m.datos), waId) as Record<string, unknown> } : {}),
  }));
  return { ...p, mensajes };
}
