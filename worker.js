// www.turno25.com → turno25.com (301); todo lo demás lo entregan los archivos estáticos.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.turno25.com') {
      url.hostname = 'turno25.com';
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
