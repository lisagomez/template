/**
 * Los patrones que comparten los supervisores de Growth NOVA: el de la estrategia (`supervisor.ts`) y el de las
 * propuestas del cerebro de anuncios (`cerebro/supervisa.ts`). Viven aquí para que el cerebro no cargue el motor del trío.
 */

/** Una promesa: garantía, superlativo o resultado prometido. */
export const PROMESA = /(?<![\p{L}\p{N}_])(garantiza\p{L}*|te prometemos|le prometemos|asegura\p{L}*|el mejor|la mejor|único|única|sin riesgo|duplica\p{L}*|triplica\p{L}*)(?![\p{L}\p{N}_])/iu;

/** Lo que identifica a una persona o una empresa: RFC, correo, teléfono de diez dígitos o con lada de México. */
export const IDENTIFICADORES: readonly RegExp[] = [/\b[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}\b/, /[\w.+-]+@[\w-]+\.[\w.]+/, /\b\d{10}\b/, /\+52\s?\d/];
