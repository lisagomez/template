/**
 * A dónde se vuelve después de entrar. Solo rutas internas del reel, del sistema integrado (`/sgi`) y de las landings (Plano): un `siguiente` que apunte a otro
 * sitio (`//evil.com`, `https://…`, `/\evil`) se ignora y se va a `/reel`. Sin esto el formulario de
 * cuentas sería una redirección abierta.
 */
export const DESTINO_POR_DEFECTO = '/reel';

export function destinoSeguro(siguiente: unknown): string {
  if (typeof siguiente !== 'string' || siguiente.length > 200) return DESTINO_POR_DEFECTO;
  if (!siguiente.startsWith('/') || siguiente.startsWith('//') || siguiente.includes('\\')) return DESTINO_POR_DEFECTO;
  return /^\/(reel|cuenta|buzon|sgi|landing-pages)(\/|\?|$)/.test(siguiente) ? siguiente : DESTINO_POR_DEFECTO;
}

/** Rutas que exigen sesión. Todo lo demás del template sigue como estaba. */
export const esRutaProtegida = (ruta: string): boolean => /^\/(reel|cuenta|buzon|sgi|landing-pages)(\/|$)/.test(ruta);
export const esApiProtegida = (ruta: string): boolean => /^\/api\/(reel|sgi|landing-pages)(\/|$)/.test(ruta);
export const esRutaDeCuentas = (ruta: string): boolean => /^\/(login|signup)(\/|$)/.test(ruta);

/** Para qué es la cuenta, según a dónde se vuelve: lo primero que lee quien entra. Plano no habla de reels. */
export function paraQueEsLaCuenta(destino: string, modo: 'entrar' | 'crear'): string {
  if (destino.startsWith('/landing-pages')) {
    return modo === 'entrar' ? 'Para revisar, aprobar y publicar las landing pages de tu negocio.' : 'Con ella revisas y apruebas las landing pages de tu negocio, y queda constancia de quién hizo qué.';
  }
  if (modo === 'crear') return 'Con ella apruebas tus reels y queda constancia de qué aprobaste.';
  return destino.startsWith('/sgi') ? 'Para tu sistema de gestión ISO 9001 + ISO/IEC 42001.' : 'Para revisar y aprobar tus reels desde el celular.';
}
