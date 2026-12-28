/**
 * La ficha por contacto del modo agencia (RF-131 y RF-132): su nombre, sus preferencias y la referencia a su último
 * pedido o cita, sin texto de las conversaciones. Las preferencias salen de una lista cerrada que declara la agencia
 * por cliente (de su catálogo y sus políticas: «sin cebolla», «entrega a domicilio»): lo que no está en la lista no
 * tiene dónde guardarse, y un «soy diabético» no cabe en la ficha de un restaurante. La lista misma pasa por un filtro
 * de datos sensibles y de pago; es defensa de más, porque la cerradura real es que la lista es cerrada.
 */
import { pliega } from '../comun/base.js';
import type { AlmacenInquilino } from '../almacen/almacen.js';
import type { Contacto } from '../modelo.js';

/**
 * Lo sensible según la ley de datos personales (salud, origen étnico, creencias, afiliación sindical, opiniones
 * políticas, preferencia sexual, datos genéticos o biométricos) y lo de pago. Léxico y, por eso, incompleto.
 */
const SENSIBLE = /\b(diabet|embaraz|enferm|salud|medic|alergi|discapac|vih|cancer|hipertens|depresi|ansiedad|religi|catolic|cristian|evangel|musulm|ateo|indigen|etni|raza|sindica|partido politic|opinion politic|gay|lesbi|bisex|transexual|transgener|orientacion sexual|preferencia sexual|genetic|huella digital|biometr|clabe|cvv|nip)/;
const NUMERO_DE_PAGO = /(\d[ -]?){12,}/;

/** RF-132: `null` si la lista sirve; si no, qué preferencia no puede estar en una ficha. */
export function validaVocabulario(palabras: string[]): string | null {
  if (!palabras.length) return 'el vocabulario necesita al menos una preferencia';
  for (const p of palabras) {
    if (!p.trim() || [...p].length > 40) return 'cada preferencia es una frase corta, de hasta 40 caracteres';
    if (SENSIBLE.test(pliega(p)) || NUMERO_DE_PAGO.test(p)) return `«${p}» es un dato sensible o de pago: no puede ir en una ficha (RF-132)`;
  }
  return null;
}

/** Las preferencias del vocabulario que aparecen en lo que escribió la persona. Nada fuera de la lista. */
export function preferenciasEn(texto: string, vocabulario: string[]): string[] {
  const t = ` ${pliega(texto).replace(/[^a-z0-9ñ]+/g, ' ')} `;
  return vocabulario.filter((v) => t.includes(` ${pliega(v).replace(/[^a-z0-9ñ]+/g, ' ').trim()} `));
}

/**
 * RF-131 y RF-132: anota una preferencia en la ficha. Rechaza lo que no está en el vocabulario del cliente, aunque lo
 * proponga el bot o una persona.
 */
export function anotaPreferencia(c: Contacto, preferencia: string, vocabulario: string[]): { ok: true; valor: Contacto } | { ok: false; error: string } {
  const dentro = vocabulario.find((v) => pliega(v) === pliega(preferencia));
  if (!dentro) return { ok: false, error: `«${preferencia}» no está en el vocabulario de la ficha de este cliente: no se guarda` };
  return { ok: true, valor: { ...c, preferencias: [...new Set([...(c.preferencias ?? []), dentro])] } };
}

/** Lo que el turno deja en la ficha: las preferencias que la persona nombró y su último pedido o cita. */
export async function anotaFicha(datos: AlmacenInquilino, c: Contacto, conversacionId: string, texto: string, vocabulario: string[]): Promise<Contacto> {
  let ficha = c;
  for (const p of preferenciasEn(texto, vocabulario)) { const r = anotaPreferencia(ficha, p, vocabulario); if (r.ok) ficha = r.valor; }
  const [pedidos, citas] = await Promise.all([datos.lista('pedidos'), datos.lista('citas')]);
  const candidatos = [
    ...pedidos.filter((p) => p.conversacionId === conversacionId).map((p) => ({ tipo: 'pedido' as const, id: p.id, en: p.creadoEn })),
    ...citas.filter((x) => x.conversacionId === conversacionId && x.estado === 'confirmada').map((x) => ({ tipo: 'cita' as const, id: x.id, en: x.inicio })),
  ].sort((a, b) => b.en - a.en);
  return candidatos[0] && candidatos[0].id !== ficha.ultimo?.id ? { ...ficha, ultimo: candidatos[0] } : ficha;
}
