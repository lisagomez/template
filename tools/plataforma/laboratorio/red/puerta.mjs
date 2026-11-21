// La ÚNICA salida de la red del tenant: un proxy que deja pasar exactamente dos cosas hacia el registro —leer
// releases y canales (GET) y mandar un reporte (POST /reportes)— y niega todo lo demás, registrándolo. El tenant no
// puede resolver ni alcanzar nada más: su red es `internal: true`.
import { createServer } from 'node:http'
const DESTINO = process.env.T25_DESTINO ?? 'http://registro:7402'
const permitido = (m, p) => (m === 'GET' && /^\/(releases\/\d+\.\d+\.\d+\/[\w.@+-]+|canales\/[a-z]+\.json(\.sig)?|celdas\/[a-z0-9-]+\.json(\.sig)?)$/.test(p)) || (m === 'POST' && p === '/reportes')
createServer(async (req, res) => {
  const p = new URL(req.url, 'http://puerta').pathname
  if (!permitido(req.method, p)) {
    console.log(JSON.stringify({ en: new Date().toISOString(), puerta: 'NEGADO', metodo: req.method, ruta: p.slice(0, 120), origen: req.socket.remoteAddress }))
    res.writeHead(403); res.end('negado por la puerta'); return
  }
  let cuerpo = null
  if (req.method === 'POST') { let c = ''; for await (const x of req) c += x; cuerpo = c }
  const r = await fetch(`${DESTINO}${p}`, { method: req.method, body: cuerpo, headers: cuerpo ? { 'content-type': 'application/json' } : {}, redirect: 'error' }).catch(() => null)
  console.log(JSON.stringify({ en: new Date().toISOString(), puerta: 'paso', metodo: req.method, ruta: p, estado: r?.status ?? 'sin_destino' }))
  if (!r) { res.writeHead(502); res.end(); return }
  res.writeHead(r.status); res.end(Buffer.from(await r.arrayBuffer()))
}).listen(7403, '0.0.0.0', () => console.log('puerta en :7403'))
