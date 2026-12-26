// http:// y www.turno25.com → https://turno25.com (301); todo lo demás lo entregan los archivos estáticos.
// Solo redirige en los dominios reales, para que la vista local (wrangler dev) funcione igual.
const DOMINIOS = new Set(['turno25.com', 'www.turno25.com']);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (DOMINIOS.has(url.hostname) && (url.protocol === 'http:' || url.hostname === 'www.turno25.com')) {
      url.protocol = 'https:';
      url.hostname = 'turno25.com';
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
