#!/usr/bin/env node
/**
 * `t25`: el CLI de la plataforma. En seco por defecto: lo que escribe fuera de `dist/` pide `--aplicar`.
 * Subcomandos: genera-contratos [--aplicar] · ayuda <producto> · y uno por cada herramienta del contrato de la
 * plataforma que declara su comando (`jira-estado`, `jira-metricas <agrupacion>`…).
 *
 * Las herramientas van por el MCP remoto, como las de cualquier agente: `T25_MCP` (por defecto el del laboratorio) y
 * `T25_TOKEN`, que se lee del entorno y no se imprime nunca. Los argumentos salen del contrato: los posicionales en su
 * orden, el resto como `--campo valor` (`--confirmada-por` es `confirmadaPor`), y la entrada se valida aquí con el
 * mismo esquema antes de salir. Un `jira-*` que no existe responde que la fuente es de solo lectura (RF-27).
 */
import { aAyuda, esquemaEntrada } from './contrato/generadores.js'
import type { HerramientaContrato } from './contrato/tipos.js'
import { CONTRATOS } from './contratos/index.js'
import { generaContratos } from './contratos/genera.js'
import { CONTRATO_PLATAFORMA } from './contratos/plataforma.js'
import { revisaEntrada, SOLO_LECTURA } from './fuentes/jira/reglas.js'

const MCP_LAB = 'http://127.0.0.1:7410/mcp'
const camello = (s: string) => s.replace(/-([a-z])/g, (_, l: string) => l.toUpperCase())

/** Los argumentos de la línea de órdenes, con el tipo que pide el esquema de la herramienta. */
function argumentos(h: HerramientaContrato, resto: readonly string[]): Record<string, unknown> {
  const tipos = (esquemaEntrada(h)['properties'] ?? {}) as Record<string, { type?: string }>
  const valor = (campo: string, v: string): unknown => {
    const t = tipos[campo]?.type
    return t === 'array' ? v.split(',').map((x) => x.trim()).filter(Boolean) : t === 'number' || t === 'integer' ? Number(v) : v
  }
  const args: Record<string, unknown> = {}
  const posicionales = [...(h.cli.posicionales ?? [])]
  for (let i = 0; i < resto.length; i += 1) {
    const x = resto[i]!
    if (x.startsWith('--')) {
      const campo = camello(x.slice(2))
      if (tipos[campo]?.type === 'boolean') args[campo] = true
      else args[campo] = valor(campo, resto[(i += 1)] ?? '')
    } else {
      const campo = posicionales.shift()
      args[campo ?? `posicional_${i}`] = campo ? valor(campo, x) : x
    }
  }
  return args
}

async function herramienta(h: HerramientaContrato, resto: readonly string[]): Promise<number> {
  const e = revisaEntrada(h, argumentos(h, resto))
  if (!e.ok) { console.error(e.mensaje); return 1 }
  const token = process.env['T25_TOKEN'] ?? ''
  if (!token) { console.error('Falta T25_TOKEN: el token del IdP para el MCP remoto (no se imprime).'); return 2 }
  let r: Response
  try {
    r = await fetch(process.env['T25_MCP'] ?? MCP_LAB, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: h.nombre, arguments: e.args } }) })
  } catch {
    console.error('El MCP remoto no respondió.'); return 2
  }
  const j = (await r.json().catch(() => ({}))) as { result?: { content?: { text: string }[]; isError?: boolean }; error?: { message: string } }
  if (j.error || !j.result) { console.error(j.error?.message ?? `El MCP remoto respondió ${r.status}.`); return 1 }
  const texto = j.result.content?.[0]?.text ?? ''
  if (j.result.isError) { console.error(texto); return 1 }
  console.log(texto)
  return 0
}

async function main(argv: string[]): Promise<number> {
  const [sub, ...resto] = argv
  if (sub === 'genera-contratos') {
    const aplicar = resto.includes('--aplicar')
    const r = generaContratos(aplicar ? 'escribe' : 'comprueba')
    for (const x of r) console.log(`${x.igual ? '✓ igual' : aplicar ? '✎ escrito' : '✗ difiere'}  ${x.ruta}`)
    return r.every((x) => x.igual) || aplicar ? 0 : 1
  }
  if (sub === 'ayuda') {
    const c = CONTRATOS[resto[0] ?? '']
    if (!c) { console.error(`productos: ${Object.keys(CONTRATOS).join(', ')}`); return 2 }
    console.log(aAyuda(c))
    return 0
  }
  const h = CONTRATO_PLATAFORMA.herramientas.find((x) => x.cli.comando !== null && x.cli.comando === sub)
  if (h) return herramienta(h, resto)
  if (sub?.startsWith('jira-')) { console.error(SOLO_LECTURA); return 2 }
  const comandos = CONTRATO_PLATAFORMA.herramientas.flatMap((x) => (x.cli.comando ? [x.cli.comando] : []))
  console.log(`t25 genera-contratos [--aplicar] · ayuda <producto> · ${comandos.join(' · ')}`)
  return sub ? 2 : 0
}

process.exitCode = await main(process.argv.slice(2))
