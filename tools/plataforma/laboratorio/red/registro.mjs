// El registro privado del laboratorio, como servicio: sirve `releases/` y `canales/` de solo lectura y recibe los
// reportes de estado de los tenants (solo conteos y huellas). Sin dependencias. Vive en la red `salida`, que tampoco
// tiene internet: en el laboratorio el «afuera» del tenant es solo esto.
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, normalize } from 'node:path'
const RAIZ = process.env.T25_REGISTRO ?? '/srv/registro'
const REPORTES = process.env.T25_REPORTES ?? '/srv/reportes'
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://registro')
  if (req.method === 'GET' && /^\/(releases|canales|celdas)\//.test(url.pathname)) {
    const ruta = normalize(join(RAIZ, url.pathname))
    if (!ruta.startsWith(RAIZ) || !existsSync(ruta) || !statSync(ruta).isFile()) { res.writeHead(404); res.end(); return }
    res.writeHead(200, { 'content-type': 'application/octet-stream' }); res.end(readFileSync(ruta)); return
  }
  if (req.method === 'POST' && url.pathname === '/reportes') {
    let c = ''; for await (const x of req) c += x
    if (c.length > 16384) { res.writeHead(413); res.end(); return }
    const r = JSON.parse(c)
    mkdirSync(REPORTES, { recursive: true })
    writeFileSync(join(REPORTES, `${Date.now()}-${String(r.tenant).replace(/[^\w-]/g, '')}.json`), c)
    res.writeHead(204); res.end(); return
  }
  res.writeHead(404); res.end()
}).listen(7402, '0.0.0.0', () => console.log('registro en :7402'))
