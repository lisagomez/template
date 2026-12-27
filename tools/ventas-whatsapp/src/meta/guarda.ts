/**
 * La guarda del canal real (TAR-26, fase 1 del modo agencia). La app no habla con un transporte real sin declarar que
 * C3 y C4 están firmados. Es una lista de lo permitido, no de lo prohibido: solo el simulador local habla sin la
 * declaración, y todo lo demás (la Graph API, un BSP con su propio dominio, una IP pública) cuenta como real.
 * La de antes buscaba `facebook.com` al final del host, y dejaba pasar dos cosas: `https://graph.facebook.com./`
 * (con punto final, el host queda en `graph.facebook.com.`) y un BSP como `waba-v2.360dialog.io`, que entrega a Meta
 * igual. Sigue siendo una declaración en el entorno, no la verificación de una firma: eso sigue abierto en TAR-26.
 */

/** `true` si `url` apunta a esta máquina (`localhost`, `127.0.0.0/8` o `::1`), por http o https. */
export function esSimuladorLocal(url: string): boolean {
  let u: URL;
  try { u = new URL(url); } catch { return false; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
  const host = u.hostname.toLowerCase().replace(/\.+$/, '');
  return host === 'localhost' || host === '[::1]' || /^127(?:\.\d{1,3}){3}$/.test(host);
}

/** El motivo para no arrancar, o `null` si el canal puede arrancar contra `url`. */
export function guardaCanalReal(url: string, c3c4Firmados: boolean): string | null {
  if (esSimuladorLocal(url) || c3c4Firmados) return null;
  return 'un transporte real (Meta o un BSP) exige C3 y C4 firmados y gate humano: el canal solo habla con el simulador local';
}
