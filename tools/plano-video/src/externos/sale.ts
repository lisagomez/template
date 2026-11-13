/**
 * El tamiz de lo que sale a un servicio externo (RF-80). La primera defensa es de diseño: el agente del video no tiene
 * los datos de los visitantes (su material es la versión aprobada, la marca y el brief). Este tamiz es la segunda, en la
 * puerta: un correo, un teléfono o una dirección web no salen, aunque sean del negocio. Entonces la estación se hace con
 * lo local y se dice por qué.
 */

const CORREO = /[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/i;
/** Ocho dígitos o más, con espacios, puntos, guiones o paréntesis entre ellos: un teléfono o un documento. */
const TELEFONO = /(?:\+?\d[\s().-]{0,2}){8,}/;
const DIRECCION = /\bhttps?:\/\/|\bwww\.|\b[a-z0-9-]+\.(?:com|net|org|mx|ar|cl|co|uy|pe|es|io|app)\b/i;
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

/** `null` si puede salir; si no, por qué. */
export function revisaLoQueSale(texto: string, maximo: number): string | null {
  if (typeof texto !== 'string' || texto.trim().length === 0) return 'no hay texto';
  if (texto.length > maximo) return `el texto pasa de ${maximo} caracteres`;
  if (CONTROL.test(texto)) return 'el texto lleva caracteres de control';
  if (CORREO.test(texto)) return 'el texto lleva un correo';
  if (TELEFONO.test(texto)) return 'el texto lleva un número de ocho dígitos o más (un teléfono o un documento)';
  if (DIRECCION.test(texto)) return 'el texto lleva una dirección web';
  return null;
}
