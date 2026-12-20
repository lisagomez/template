// http:// y www.turno25.com → https://turno25.com (301); todo lo demás lo entregan los archivos estáticos.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === 'http:' || url.hostname === 'www.turno25.com') {
      url.protocol = 'https:';
      url.hostname = 'turno25.com';
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
