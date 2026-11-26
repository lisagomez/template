/**
 * Lector de transcripts para el mapa de tokens (goal optimiza-tokens). Corre EN LOCAL y devuelve
 * solo FORMA: cuantos caracteres de cada fuente entraron entre dos llamadas al modelo, el `usage`
 * real de cada llamada y la forma de la peticion (bloques de system y numero de herramientas).
 * Nunca devuelve texto de un mensaje, ni un comando, ni una ruta de usuario, ni un identificador.
 *
 * La unidad es el INTERVALO: lo que se anadio al contexto entre la llamada k-1 y la k. El delta
 * real (entrada total de k menos la de k-1) lo da el `usage`; aqui solo se dice de QUE estaba
 * hecho ese delta, en caracteres por pieza, para repartirlo despues (ver optimiza-tokens-mide.mjs).
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, basename } from 'node:path'
import { homedir } from 'node:os'

const IMAGEN_CHARS = 6000 // ~1 600 tokens: reparto dentro del intervalo, el total lo fija el delta real

/** Comando de Bash -> clase de tarea. Solo sale la clase, nunca el comando. */
export function claseBash(comando) {
  const c = String(comando ?? '')
  const base = c.replace(/^\s*((export\s+)?[A-Za-z_][A-Za-z0-9_]*=("[^"]*"|'[^']*'|[^\s;&]*)\s*(;|&&)\s*|cd\s+[^;&|]+(&&|;)\s*)+/, '')
    .replace(/^\s*([A-Z_]+=\S+\s+)+/, '').replace(/^\s*taskset\s+-c\s+\S+\s+/, '')
  const reglas = [
    ['lectura-bitacora', /BITACORA-CDC|bitacora-cdc\//],
    ['lectura-de-log', /^(cat|tail|head|grep|sed -n|wc|awk)\b[^|]*(\.log\b|\/tmp\/|tool-results|\.output\b)/],
    ['validate', /corre-gates\.mjs\s+validate|npm run validate\b/],
    ['gh-pr-checks-o-ci', /gh (pr checks|run (view|watch|list))|gh pr view[^|]*--json[^|]*statusCheck/],
    ['gh-otro', /^gh\s/],
    ['npm-ci-o-install', /^npm (ci|install|i)\b/],
    ['gate-suelto', /^npm run (verify|verifica|prueba|regresion|typecheck|lint|build|mide|gates|audita|revisa|inventario|trayectorias|vigila|sincroniza|proyecta|empaqueta)/],
    ['npm-otro', /^(npm|npx|pnpm|yarn)\s/],
    ['git-diff', /^git( -C \S+)? (diff|show)\b/],
    ['git-log-status', /^git( -C \S+)? (log|status|branch|rev-parse|ls-files|worktree list|fetch)\b/],
    ['git-escritura', /^git( -C \S+)? (add|commit|push|merge|rebase|reset|checkout|switch|worktree|tag|cherry-pick|restore|rm|mv)\b/],
    ['espera-o-vigilante', /^(sleep|until|while|watch|timeout)\b|^for\s.*sleep/],
    ['lectura-archivo-entera', /^cat\s[^|<>]*$/],
    ['lectura-por-rango', /^(cat|sed -n|head|tail|less|wc|jq|nl|awk)\b/],
    ['edicion-por-shell', /^(sed -i|sed\s|perl|mkdir|rm|cp|mv|touch|chmod|ln|tee|python3? - <<|cat\s*>)/],
    ['bucle-o-eco', /^(for|echo|printf|set|exec|\[|test|true)\b/],
    ['busqueda', /^(grep|rg|find|ls|bfs|fd|tree|du|stat|file|command (find|du))\b/],
    ['node-o-script', /^(node|tsx|bash|sh|\.\/|python3?)\b/],
    ['red', /^(curl|wget)\b/],
    ['procesos', /^(ps|pgrep|kill|pkill|free|top|nproc|uptime|df)\b/],
    ['docker', /^docker\b/],
  ]
  for (const [nombre, re] of reglas) if (re.test(base) || (nombre === 'lectura-bitacora' && re.test(c))) return nombre
  return 'otro'
}

/** Nombre de herramienta -> categoria de su salida. */
function categoriaHerramienta(nombre, entrada) {
  if (nombre === 'Bash') return 'bash:' + claseBash(entrada?.command)
  if (nombre.startsWith('mcp__')) return 'mcp:' + nombre.split('__')[1]
  if (nombre === 'Agent' || nombre === 'Task' || nombre === 'SendMessage') return 'subagente'
  return 'herramienta:' + nombre
}

/** Texto de un mensaje de usuario -> fuente, por su etiqueta de apertura (nunca por su contenido). */
function fuenteDeTexto(o, txt) {
  if (o.isCompactSummary) return 'compactacion-resumen'
  if (txt.startsWith('Base directory for this skill')) return 'skill-cuerpo'
  if (txt.startsWith('Stop hook feedback') || txt.startsWith('A session_scoped Stop') || txt.startsWith('A session-scoped Stop') || txt.startsWith('Goal check')) return 'goal-hook'
  const tag = txt.match(/^\s*<([a-z][a-z0-9_-]{1,40})[ >]/)?.[1]
  if (tag === 'task-notification') return 'subagente'
  if (tag === 'bash-stdout' || tag === 'bash-stderr') return 'laboratorio-bang-salida'
  if (tag === 'bash-input' || tag === 'pasted_content') return 'laboratorio'
  if (tag === 'command-name' || tag === 'command-message' || tag === 'command-args' || tag === 'local-command-stdout' || tag === 'local-command-caveat') return 'comandos-slash'
  if (tag) return 'arnes-otros'
  if (o.isMeta) return 'arnes-otros'
  return 'laboratorio'
}

const ENTORNO = new Set(['environment', 'session_context', 'date', 'model', 'credential_org', 'auto_mode', 'auto_mode_exit', 'plan_mode_exit', 'command_permissions', 'remote_session_change', 'session_cron_carry'])
const RECORDATORIOS = new Set(['total_tokens_reminder', 'silent_turn_reminder', 'task_reminder', 'task_status', 'thinking_drop', 'prompt_snapshot'])

function charsRender(o) { return (o.rendered ?? []).reduce((s, r) => s + String(r?.content ?? '').length, 0) }

/** Origen de un skill del listado: repo, usuario, plugin o arnes (los que trae Claude Code). */
function origenSkill(nombre, cwd) {
  if (nombre.includes(':')) return 'plugin-' + nombre.split(':')[0]
  if (cwd && existsSync(join(cwd, '.claude', 'skills', nombre))) return 'repo'
  if (existsSync(join(homedir(), '.claude', 'skills', nombre))) return 'usuario'
  return 'arnes'
}

/** Reparte los caracteres renderizados de un adjunto entre sus partes, por su tamano relativo. */
function reparte(total, partes) {
  const suma = partes.reduce((s, p) => s + p.chars, 0)
  if (!suma) return [{ fuente: partes[0]?.fuente ?? 'arnes-otros', chars: total }]
  return partes.map(p => ({ ...p, chars: (total * p.chars) / suma }))
}

/** Adjunto -> piezas {fuente, chars}. Sin `rendered`, el modelo no lo ve: cero. */
function piezasDeAdjunto(o, cwd, mcp) {
  const a = o.attachment ?? {}
  const total = charsRender(o)
  if (!total) return []
  const t = a.type
  if (t === 'instructions') {
    const lado = f => (cwd && String(f.path).startsWith(cwd) ? 'suelo-repo:instrucciones' : String(f.path).includes('/.claude/') ? 'suelo-maquina:memoria-automatica' : 'suelo-maquina:claude-md-padre')
    const files = (a.files ?? []).map(f => ({ fuente: lado(f), chars: String(f.content ?? '').length }))
    return reparte(total, files)
  }
  if (t === 'skill_listing') {
    const lineas = String(a.content ?? '').split('\n')
    const partes = lineas.map(l => { const n = l.match(/^- ([^:\s]+(?::[^:\s]+)?):/)?.[1]; const org = n ? origenSkill(n, cwd) : 'arnes'; return { fuente: (org === 'repo' ? 'suelo-repo' : org === 'arnes' ? 'suelo-arnes' : 'suelo-maquina') + ':skills-' + org, chars: l.length + 1 } })
    return reparte(total, partes)
  }
  if (t === 'mcp_instructions_delta') {
    const partes = (a.addedNames ?? []).map((n, i) => { const ch = String(a.addedBlocks?.[i] ?? '').length; mcp.instrucciones(n, ch); return { fuente: 'suelo-maquina:mcp-instrucciones', chars: ch } })
    return partes.length ? reparte(total, partes) : [{ fuente: 'suelo-maquina:mcp-instrucciones', chars: total }]
  }
  if (t === 'deferred_tools_delta') {
    for (const d of a.surfacedDefinitions ?? []) mcp.definicion(d.name, JSON.stringify(d.definition ?? {}).length)
    const partes = (a.addedNames ?? []).map((n, i) => { const ch = String(a.addedLines?.[i] ?? n).length + 1; if (n.startsWith('mcp__')) mcp.nombre(n, ch); return { fuente: n.startsWith('mcp__') ? 'suelo-maquina:mcp-nombres-diferidos' : 'suelo-arnes:herramientas-diferidas', chars: ch } })
    return partes.length ? reparte(total, partes) : [{ fuente: 'suelo-arnes:herramientas-diferidas', chars: total }]
  }
  if (t === 'agent_listing_delta') return [{ fuente: 'suelo-arnes:agentes', chars: total }]
  if (t === 'nested_memory') return [{ fuente: 'repo:reglas-por-ruta', chars: total }]
  if (t === 'goal_status') return [{ fuente: 'goal-hook', chars: total }]
  if (t === 'queued_command') return [{ fuente: 'laboratorio', chars: total }]
  if (t === 'edited_text_file') return [{ fuente: 'arnes-avisos-de-edicion', chars: total }]
  if (t === 'file' || t === 'compact_file_reference') return [{ fuente: 'archivos-adjuntos', chars: total }]
  if (t === 'invoked_skills') return [{ fuente: 'skill-cuerpo', chars: total }]
  if (ENTORNO.has(t)) return [{ fuente: 'suelo-arnes:entorno', chars: total }]
  if (RECORDATORIOS.has(t)) return [{ fuente: 'arnes-recordatorios', chars: total }]
  return [{ fuente: 'arnes-otros', chars: total }]
}

function charsDeBloque(b) {
  if (typeof b.content === 'string') return { chars: b.content.length, imagenes: 0 }
  let chars = 0, imagenes = 0
  for (const x of b.content ?? []) {
    if (x.type === 'text') chars += String(x.text ?? '').length
    else if (x.type === 'image') imagenes++
    else if (x.type === 'tool_reference') chars += 2000
  }
  return { chars, imagenes }
}

/** Mensaje de usuario -> piezas. Los tool_result llevan su categoria y el id de su invocacion. */
function piezasDeUsuario(o, herramientaDe) {
  const m = o.message ?? {}
  if (typeof m.content === 'string') return [{ fuente: fuenteDeTexto(o, m.content), chars: m.content.length }]
  const piezas = []
  for (const b of m.content ?? []) {
    if (b.type === 'tool_result') {
      const { chars, imagenes } = charsDeBloque(b)
      const cat = herramientaDe.get(b.tool_use_id) ?? 'herramienta:desconocida'
      piezas.push({ fuente: cat, chars: chars + imagenes * IMAGEN_CHARS, invocacion: true, error: !!b.is_error })
    } else if (b.type === 'text') piezas.push({ fuente: fuenteDeTexto(o, String(b.text ?? '')), chars: String(b.text ?? '').length })
    else if (b.type === 'image') piezas.push({ fuente: o.isMeta ? 'arnes-otros' : 'laboratorio', chars: IMAGEN_CHARS })
  }
  return piezas
}

function nuevoMcp() {
  const s = { nombres: new Map(), instr: new Map(), defs: new Map() }
  const srv = n => n.split('__')[1] ?? n
  return {
    datos: s,
    nombre: (n, ch) => { const k = srv(n); const e = s.nombres.get(k) ?? new Map(); e.set(n, ch); s.nombres.set(k, e) },
    instrucciones: (n, ch) => s.instr.set(n, ch),
    definicion: (n, ch) => { if (n.startsWith('mcp__')) s.defs.set(n, ch) },
  }
}

function usoTotal(u) {
  const cc = u.cache_creation ?? {}
  const w1h = cc.ephemeral_1h_input_tokens ?? 0
  const w5 = cc.ephemeral_5m_input_tokens ?? Math.max(0, (u.cache_creation_input_tokens ?? 0) - w1h)
  return { entrada: u.input_tokens ?? 0, w5, w1h, lectura: u.cache_read_input_tokens ?? 0, salida: u.output_tokens ?? 0, pensamiento: u.output_tokens_details?.thinking_tokens ?? 0 }
}

const ACCION = [
  [/^bash:(lectura|busqueda|git-diff|git-log)|^herramienta:(Read|Grep|Glob|ToolSearch|WebSearch|WebFetch)$/, 'explorar'],
  [/^bash:(validate|gate-suelto|npm|node-o-script|docker|red)/, 'verificar-o-ejecutar'],
  [/^bash:(gh-pr-checks|espera|procesos)|^herramienta:(Monitor|TaskStop|ScheduleWakeup)$/, 'vigilar'],
  [/^bash:(git-escritura|gh-otro)/, 'git-y-publicar'],
  [/^bash:(edicion|bucle)|^herramienta:(Edit|Write|NotebookEdit)$/, 'editar'],
  [/^subagente$|^herramienta:Workflow$/, 'delegar'],
  [/^mcp:/, 'mcp'],
]
const accionDe = cat => ACCION.find(([re]) => re.test(cat))?.[1] ?? (cat === 'bash:otro' ? 'bash-otro' : 'otra-herramienta')

/** Caracteres de salida por tipo de bloque, para repartir los tokens de salida no-pensamiento. */
function registraSalida(ll, b) {
  if (!ll) return
  const k = b.type === 'text' ? 'texto' : b.type === 'tool_use' ? (['Write', 'Edit', 'NotebookEdit'].includes(b.name) ? 'contenido-escrito' : b.name === 'Bash' ? 'comando-bash' : 'otra-llamada') : null
  if (k) ll.salidaChars[k] = (ll.salidaChars[k] ?? 0) + (b.type === 'text' ? String(b.text ?? '').length : JSON.stringify(b.input ?? {}).length)
}

/** Registra un mensaje del asistente: nueva llamada (con el intervalo pendiente) o bloque de la misma. */
function registraAsistente(o, st) {
  const m = o.message
  const actual = st.llamadas.at(-1)?.id === m.id ? st.llamadas.at(-1) : null
  for (const b of Array.isArray(m.content) ? m.content : []) {
    if (actual) registraSalida(actual, b)
    if (b.type !== 'tool_use') continue
    const cat = categoriaHerramienta(String(b.name), b.input)
    st.herramientaDe.set(b.id, cat)
    st.invocaciones.set(String(b.name), (st.invocaciones.get(String(b.name)) ?? 0) + 1)
    if (actual && !actual.accion) actual.accion = accionDe(cat)
  }
  if (!m.usage || !m.id || st.vistos.has(m.id)) return
  st.vistos.add(m.id)
  const u = usoTotal(m.usage)
  if (u.entrada + u.w5 + u.w1h + u.lectura === 0) { st.sinUso++; return } // respuesta sintetica o abortada: no es una llamada
  const ll = { id: m.id, ts: Date.parse(o.timestamp), modelo: String(m.model ?? ''), ...u, total: u.entrada + u.w5 + u.w1h + u.lectura, piezas: st.pendiente, reinicio: st.reinicio, forma: st.forma, accion: null, salidaChars: {} }
  st.llamadas.push(ll)
  for (const b of Array.isArray(m.content) ? m.content : []) { registraSalida(ll, b); if (b.type === 'tool_use' && !ll.accion) ll.accion = accionDe(categoriaHerramienta(String(b.name), b.input)) }
  st.pendiente = []
  st.reinicio = null
}

/** Una sesion principal -> {llamadas, compactaciones, mcpUsos, ...}. Solo registros anteriores al corte. */
export function leeSesion(archivo, corte) {
  const st = { herramientaDe: new Map(), invocaciones: new Map(), vistos: new Set(), llamadas: [], pendiente: [], reinicio: null, forma: null, formas: new Map(), compactaciones: [], mcp: nuevoMcp(), cwd: null, costeArnes: null, sidechain: [], ultimoTs: 0, sinUso: 0 }
  for (const linea of readFileSync(archivo, 'utf8').split('\n')) {
    if (!linea) continue
    let o; try { o = JSON.parse(linea) } catch { continue }
    const ts = o.timestamp ? Date.parse(o.timestamp) : null
    if (ts !== null && ts >= corte) continue
    if (ts) st.ultimoTs = ts
    if (o.cwd && !st.cwd) st.cwd = o.cwd
    if (o.isSidechain) { if (o.type === 'assistant' && o.message?.usage) st.sidechain.push({ modelo: o.message.model, ...usoTotal(o.message.usage) }); continue }
    if (o.type === 'api-request-shape') st.formas.set(o.shapeHash, { system: (o.shape?.system ?? []).reduce((s, b) => s + String(b.text ?? '').length, 0), herramientas: JSON.stringify(o.shape?.tools ?? []).length, nHerramientas: (o.shape?.tools ?? []).length })
    else if (o.type === 'api-request') st.forma = st.formas.get(o.shapeHash) ?? null
    else if (o.type === 'cost-state') st.costeArnes = { usd: o.totalCostUSD, modelos: Object.fromEntries(Object.entries(o.modelUsage ?? {}).map(([k, v]) => [k, v.costUSD])) }
    else if (o.type === 'system' && o.subtype === 'compact_boundary') { const cm = o.compactMetadata ?? {}; st.compactaciones.push({ pre: cm.preTokens ?? null, post: cm.postTokens ?? null, disparo: cm.trigger ?? null, enLlamada: st.llamadas.length }); st.reinicio = 'compactacion' }
    else if (o.type === 'assistant' && o.message) registraAsistente(o, st)
    else if (o.type === 'user' && o.message) st.pendiente.push(...piezasDeUsuario(o, st.herramientaDe))
    else if (o.type === 'attachment') st.pendiente.push(...piezasDeAdjunto(o, st.cwd, st.mcp))
  }
  return { llamadas: st.llamadas, compactaciones: st.compactaciones, invocaciones: Object.fromEntries(st.invocaciones), mcp: st.mcp.datos, costeArnes: st.costeArnes, sidechain: st.sidechain, ultimoTs: st.ultimoTs, conForma: st.formas.size > 0, sinUso: st.sinUso }
}

/** Uso de un transcript de subagente, por modelo. */
export function leeSubagente(archivo, corte, desde = 0) {
  const vistos = new Set(); const porModelo = {}
  let ultimoTs = 0, primera = null
  for (const linea of readFileSync(archivo, 'utf8').split('\n')) {
    if (!linea) continue
    let o; try { o = JSON.parse(linea) } catch { continue }
    if (o.timestamp && (Date.parse(o.timestamp) >= corte || Date.parse(o.timestamp) < desde)) continue
    if (o.timestamp) ultimoTs = Date.parse(o.timestamp)
    const m = o.message
    if (o.type !== 'assistant' || !m?.usage || !m.id || vistos.has(m.id)) continue
    vistos.add(m.id)
    const u = usoTotal(m.usage); const k = String(m.model ?? '')
    if (primera === null) primera = u.entrada + u.w5 + u.w1h + u.lectura
    const e = porModelo[k] ?? (porModelo[k] = { llamadas: 0, entrada: 0, w5: 0, w1h: 0, lectura: 0, salida: 0 })
    e.llamadas++; for (const c of ['entrada', 'w5', 'w1h', 'lectura', 'salida', 'pensamiento']) e[c] = (e[c] ?? 0) + u[c]
  }
  return { porModelo, ultimoTs, primera }
}

/** Carpetas de transcripts de la fabrica: la del repo principal y las de sus worktrees. */
export function carpetasDeTranscripts(raizPrincipal) {
  const proyectos = join(homedir(), '.claude', 'projects')
  const slug = raizPrincipal.replace(/[^A-Za-z0-9]/g, '-')
  if (!existsSync(proyectos)) return []
  return readdirSync(proyectos).filter(d => d === slug || d.startsWith(slug + '--claude-worktrees-')).sort()
    .map(d => ({ dir: join(proyectos, d), tipo: d === slug ? 'principal' : 'worktree' }))
}

/** Archivos de una carpeta: sesiones principales y transcripts de subagentes. */
export function archivosDe(dir) {
  const principales = readdirSync(dir).filter(f => f.endsWith('.jsonl')).sort().map(f => join(dir, f))
  const subagentes = []
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue
    const sub = join(dir, d.name, 'subagents')
    if (existsSync(sub)) for (const f of readdirSync(sub).filter(x => x.endsWith('.jsonl')).sort()) subagentes.push({ archivo: join(sub, f), sesion: d.name })
  }
  return { principales, subagentes, idDe: f => basename(f, '.jsonl') }
}
