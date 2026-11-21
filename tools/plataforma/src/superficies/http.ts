/** Lo mínimo de HTTP que comparten las superficies (sin dependencias): cuerpo, respuestas, cookies, escapes. */
import type { IncomingMessage, ServerResponse } from 'node:http'

export const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Un manejador que NUNCA tumba el proceso: cualquier excepción es un 500 (o se cierra la respuesta si ya empezó). En el
 * laboratorio el IdP, el MCP, el A2A y la web comparten proceso: una petición mala no puede apagar los cuatro (revisor).
 */
export function aguanta(fn: (req: IncomingMessage, res: ServerResponse) => Promise<void>): (req: IncomingMessage, res: ServerResponse) => void {
  return (req, res) => { fn(req, res).catch(() => { if (!res.headersSent) json(res, 500, { error: 'fallo interno' }); else res.end() }) }
}

export async function cuerpo(req: IncomingMessage, tope = 64 * 1024): Promise<string> {
  let s = ''
  for await (const c of req) { s += c; if (s.length > tope) throw new Error('cuerpo demasiado grande') }
  return s
}

export const formulario = (s: string): Record<string, string> => Object.fromEntries(new URLSearchParams(s))

export function json(res: ServerResponse, estado: number, d: unknown, cabeceras: Record<string, string> = {}): void {
  res.writeHead(estado, { 'content-type': 'application/json', 'cache-control': 'no-store', ...cabeceras })
  res.end(JSON.stringify(d))
}

export function html(res: ServerResponse, estado: number, d: string, cabeceras: Record<string, string> = {}): void {
  res.writeHead(estado, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'content-security-policy': "default-src 'self'; style-src 'unsafe-inline'; form-action 'self' http://127.0.0.1:7401 http://127.0.0.1:7430", ...cabeceras })
  res.end(d)
}

export const redirige = (res: ServerResponse, a: string, cabeceras: Record<string, string> = {}) => { res.writeHead(302, { location: a, ...cabeceras }); res.end() }

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function cookies(req: IncomingMessage): Record<string, string> {
  return Object.fromEntries((req.headers.cookie ?? '').split(';').map((c) => c.trim().split('=')).filter((p) => p.length === 2).map(([k, v]) => [k!, decodeURIComponent(v!)]))
}

export const cookie = (n: string, v: string, segundos: number) => `${n}=${encodeURIComponent(v)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${segundos}`

export const ESTILO = `<style>
:root{--fondo:#f6f5f2;--tinta:#1d1d1b;--suave:#6b6a66;--linea:#dedcd6;--acento:#0f6b5c;--alerta:#a3381e;--tarjeta:#fff}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,sans-serif;background:var(--fondo);color:var(--tinta)}
header{display:flex;justify-content:space-between;align-items:center;padding:14px 24px;border-bottom:1px solid var(--linea);background:var(--tarjeta)}
header b{font-size:16px}header small{color:var(--suave)}main{max-width:1080px;margin:0 auto;padding:24px}
nav a{margin-right:14px;color:var(--acento);text-decoration:none;font-weight:600}nav a.activa{text-decoration:underline}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
.tarjeta{background:var(--tarjeta);border:1px solid var(--linea);border-radius:10px;padding:16px}
.cifra{font-size:26px;font-weight:700}.etq{color:var(--suave);font-size:13px}
table{border-collapse:collapse;width:100%;background:var(--tarjeta)}td,th{border-bottom:1px solid var(--linea);padding:7px 9px;text-align:left;font-size:14px}
th{color:var(--suave);font-weight:600}.chip{display:inline-block;padding:2px 8px;border-radius:99px;background:#e7f2ef;color:var(--acento);font-size:12px;margin-right:4px}
.negado{color:var(--alerta)}button,input[type=submit]{background:var(--acento);color:#fff;border:0;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer}
input[type=text],select{padding:7px;border:1px solid var(--linea);border-radius:8px;min-width:320px}pre{white-space:pre-wrap;background:#fbfaf7;border:1px solid var(--linea);padding:10px;border-radius:8px;font-size:12px}
</style>`
