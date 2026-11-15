#!/usr/bin/env node
/**
 * El mapa medido de donde se paga cada token de la fabrica (goal optimiza-tokens).
 *
 * Uso (desde la raiz del repo o de un worktree):
 *   node docs/goals/optimiza-tokens-mide.mjs [--desde 2026-10-18T00:00:00.000Z] [--corte 2026-11-15T12:00:00.000Z] [--sin-escribir]
 *
 * Lee EN LOCAL los transcripts de Claude Code de este repo y de sus worktrees y las trayectorias
 * de la carpeta principal (incluidas las no versionadas). Escribe SOLO agregados en
 * `docs/goals/optimiza-tokens-medicion.json` e imprime las tablas. La ventana [desde, corte) fija la
 * muestra: el arnes borra los transcripts que llevan 30 dias sin tocarse, y todo archivo con llamadas
 * en la ventana se toco despues de `desde`, asi que dos corridas leen lo mismo hasta desde + 30 dias.
 * Despues, el registro que queda son los agregados en disco.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { leeSesion, leeSubagente, carpetasDeTranscripts, archivosDe } from './optimiza-tokens-lee.mjs'
import { precios, costeLlamada, calibra, atribuye, ratioDe } from './optimiza-tokens-atribuye.mjs'
import { tablas } from './optimiza-tokens-tablas.mjs'
import { compactacion, ttl, delegacion } from './optimiza-tokens-escenarios.mjs'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d }
const CORTE = Date.parse(arg('--corte', '2026-11-15T12:00:00.000Z'))
const DESDE = Date.parse(arg('--desde', '2026-10-18T00:00:00.000Z'))
const DIA = 86400000
const r = (x, d = 2) => (x === null || x === undefined || Number.isNaN(x) ? null : +x.toFixed(d))

const comun = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: raiz, encoding: 'utf8' }).trim()
const raizPrincipal = dirname(comun)
const P = precios(JSON.parse(readFileSync(join(raiz, '.claude', 'routing-modelos.json'), 'utf8')))
// SOLO para cifrar el hueco de los modelos que el catalogo no tiene; no entra en ninguna tabla principal.
// Fuente: platform.claude.com/docs/en/about-claude/pricing (consultada el 2026-11-15). Haiku 5.5: tramo <= 100k.
const PRECIOS_DOC_HUECO = {
  'claude-sonnet-5-5': { entrada: 2, salida: 10, lectura: 0.1, w5: 2.5, w1h: 4 },
  'claude-haiku-5-5': { entrada: 0.1, salida: 0.5, lectura: 0.01, w5: 0.125, w1h: 0.2 },
}

/** Trayectorias de una linea, de la carpeta PRINCIPAL (lo no versionado vive ahi). */
function trayectorias(linea) {
  const base = join(raizPrincipal, 'trayectorias', 'datos', linea)
  if (!existsSync(base)) return []
  const out = []
  for (const mes of readdirSync(base).sort()) for (const f of readdirSync(join(base, mes)).filter(x => x.endsWith('.json')).sort()) {
    const t = JSON.parse(readFileSync(join(base, mes, f), 'utf8'))
    if (Date.parse(t.cuando?.inicio ?? 0) < CORTE) out.push(t)
  }
  return out
}

/** Lee todas las sesiones y subagentes anteriores al corte. */
function leeTodo() {
  const sesiones = [], subagentes = [], carpetas = carpetasDeTranscripts(raizPrincipal)
  let descartadas = 0
  for (const c of carpetas) {
    const { principales, subagentes: subs, idDe } = archivosDe(c.dir)
    for (const f of principales) {
      const s = leeSesion(f, CORTE)
      if (!s.llamadas.length) { descartadas++; continue }
      sesiones.push({ ...s, id: idDe(f), carpeta: c.tipo })
    }
    for (const x of subs) { const u = leeSubagente(x.archivo, CORTE, DESDE); if (Object.keys(u.porModelo).length) subagentes.push({ ...u, sesion: x.sesion }) }
  }
  return { sesiones, subagentes, carpetas: carpetas.length, descartadas }
}

const suma = (arr, f) => arr.reduce((a, x) => a + (f(x) ?? 0), 0)
const TIPOS = ['entrada', 'w5', 'w1h', 'lectura', 'salida', 'pensamiento']

function acumula(acc, clave, ll, c) {
  const e = acc[clave] ?? (acc[clave] = { llamadas: 0, entrada: 0, w5: 0, w1h: 0, lectura: 0, salida: 0, pensamiento: 0, usdCatalogo: 0, usdReal: 0, sinPrecio: 0 })
  e.llamadas += ll.llamadas ?? 1
  for (const t of TIPOS) e[t] += ll[t] ?? 0
  if (c) { e.usdCatalogo += c.catalogo; e.usdReal += c.real } else e.sinPrecio += ll.llamadas ?? 1
}

const semanaDe = ts => new Date(CORTE - Math.ceil((CORTE - ts) / (7 * DIA)) * 7 * DIA).toISOString().slice(0, 10) // dia en que EMPIEZA la semana

/** Gasto: por modelo, tipo de token, clase, modo, mes, semana; proyeccion y conciliacion. */
function gasto(sesiones, subagentes, tray) {
  const porModelo = {}, porClase = {}, porModo = {}, porMes = {}, porSemana = {}, ventana = {}, porAccion = {}
  const tareaDe = new Map(tray.map(t => [t.origen?.referencia, t.actor?.tarea ?? 'sin-tarea']))
  for (const s of sesiones) {
    const clase = tareaDe.get(s.id) ?? 'sin-trayectoria'
    const modo = s.llamadas.some(l => l.piezas.some(p => p.fuente === 'goal-hook')) ? 'goal' : 'interactivo'
    s.clase = clase; s.modo = modo
    for (const ll of s.llamadas) {
      if (ll.ts < DESDE) continue
      const c = costeLlamada(ll, P)
      acumula(porModelo, 'principal:' + ll.modelo, ll, c); acumula(porClase, clase, ll, c); acumula(porModo, modo, ll, c); acumula(porAccion, ll.accion ?? 'responder-o-razonar', ll, c)
      acumula(porMes, new Date(ll.ts).toISOString().slice(0, 7), ll, c); acumula(porSemana, semanaDe(ll.ts), ll, c)
      acumula(ventana, 'ventana', ll, c); if (ll.ts >= CORTE - 14 * DIA) acumula(ventana, 'ultimos14', ll, c)
    }
    for (const x of s.sidechain) { const c = costeLlamada(x, P); acumula(porModelo, 'sidechain:' + x.modelo, x, c) }
  }
  for (const sa of subagentes) for (const [m, u] of Object.entries(sa.porModelo)) {
    const c = costeLlamada({ ...u, modelo: m }, P), cs = c ? { catalogo: c.catalogo, real: c.real } : null
    acumula(porModelo, 'subagente:' + m, u, cs); acumula(porClase, tareaDe.get(sa.sesion) ?? 'sin-trayectoria', u, cs)
    acumula(porMes, new Date(sa.ultimoTs).toISOString().slice(0, 7), u, cs); acumula(porSemana, semanaDe(sa.ultimoTs), u, cs)
    acumula(ventana, 'ventana', u, cs); if (sa.ultimoTs >= CORTE - 14 * DIA) acumula(ventana, 'ultimos14', u, cs)
  }
  return { porModelo, porClase, porModo, porMes, porSemana, ventana, porAccion }
}

/** Conciliacion: coste de la trayectoria vs. el recalculado vs. el que guarda el propio arnes. */
function concilia(sesiones, tray, subagentes) {
  const subDe = id => suma(subagentes.filter(x => x.sesion === id), x => suma(Object.entries(x.porModelo), ([m, u]) => costeLlamada({ ...u, modelo: m }, P)?.real))
  const porId = new Map(tray.map(t => [t.origen?.referencia, t]))
  let n = 0, tCat = 0, miCat = 0, miReal = 0, arnes = 0, nArnes = 0, arnesMio = 0
  for (const s of sesiones) {
    const cat = suma(s.llamadas, l => costeLlamada(l, P)?.catalogo), real = suma(s.llamadas, l => costeLlamada(l, P)?.real)
    const t = porId.get(s.id)
    if (t && t.costoUsd !== null && t.costoUsd !== undefined) { n++; tCat += t.costoUsd; miCat += cat }
    if (s.costeArnes && s.ultimoTs < CORTE - 3600000) { nArnes++; arnes += s.costeArnes.usd; arnesMio += real + subDe(s.id) }
    miReal += real
  }
  return { sesionesConTrayectoria: n, usdTrayectorias: r(tCat), usdRecalculadoCatalogo: r(miCat), sesionesConCosteDelArnes: nArnes, usdSegunArnes: r(arnes), usdRealMismasSesionesConSubagentes: r(arnesMio), usdRealTodas: r(miReal) }
}

const GRUPOS = [
  [/^suelo-arnes/, 'suelo del arnes'], [/^suelo-maquina/, 'suelo de la maquina'], [/^suelo-repo/, 'suelo del repo'],
  [/^repo:/, 'repo condicional (reglas por ruta)'], [/^(bash|herramienta|mcp):/, 'salidas de herramientas'], [/^subagente$/, 'salidas de subagentes'],
  [/^laboratorio/, 'texto del laboratorio'], [/^salida-modelo$/, 'salida del modelo (releida)'], [/^skill-cuerpo$/, 'cuerpos de skill invocados'],
  [/^goal-hook$/, 'hook de /goal'], [/./, 'otras inyecciones del arnes'],
]
const grupoDe = f => GRUPOS.find(([re]) => re.test(f))[1]

/** Atribuye todas las sesiones y agrega por fuente y por grupo. */
function contexto(sesiones, cal) {
  const porFuente = {}, invalid = {}, piezasPorFuente = new Map()
  let tokLlamadasAtrib = 0, totalReal = 0, contraccion = 0, salidaNoReleida = 0
  for (const s of sesiones) {
    const a = atribuye(s, ratioDe(cal), P)
    s.atribucion = a
    totalReal += suma(s.llamadas, l => l.total)
    contraccion += a.notas.contraccion; salidaNoReleida += a.notas.salidaNoReleida
    for (const p of a.piezas) {
      const e = porFuente[p.fuente] ?? (porFuente[p.fuente] = { grupo: grupoDe(p.fuente), tokens: 0, tokLlamadas: 0, usd: 0, invocaciones: 0, sesiones: new Set() })
      e.tokens += p.tokens; e.tokLlamadas += p.tokLlamadas; e.usd += p.usd ?? 0; if (p.invocacion) e.invocaciones++
      e.sesiones.add(s.id); tokLlamadasAtrib += p.tokLlamadas
      if (p.invocacion && p.cpt !== null) { const l = piezasPorFuente.get(p.fuente) ?? []; l.push([p.tokens, p.cpt]); piezasPorFuente.set(p.fuente, l) }
    }
    for (const i of a.invalidaciones) { const e = invalid[i.causa] ?? (invalid[i.causa] = { veces: 0, tokens: 0, usd: 0 }); e.veces++; e.tokens += i.tokens; e.usd += i.usd ?? 0 }
  }
  for (const e of Object.values(porFuente)) e.sesiones = e.sesiones.size
  return { porFuente, invalid, piezasPorFuente, conciliacion: { tokLlamadasAtribuidos: Math.round(tokLlamadasAtrib), sumaEntradaReal: totalReal, diferenciaPct: r(((tokLlamadasAtrib - totalReal) / totalReal) * 100, 3), contraccion, salidaNoReleida } }
}

function agrupa(porFuente) {
  const g = {}
  for (const e of Object.values(porFuente)) { const x = g[e.grupo] ?? (g[e.grupo] = { tokens: 0, tokLlamadas: 0, usd: 0 }); x.tokens += e.tokens; x.tokLlamadas += e.tokLlamadas; x.usd += e.usd }
  return g
}

/** Suelo: lo que entra en la primera llamada, por fuente; la sesion mas reciente es la configuracion actual. */
function suelo(sesiones) {
  const filas = sesiones.filter(s => s.llamadas[0].forma).map(s => {
    const por = {}
    for (const p of s.atribucion.piezas.filter(x => x.k === 0)) por[p.fuente] = (por[p.fuente] ?? 0) + p.tokens
    return { ts: s.llamadas[0].ts, total: s.llamadas[0].total, lectura0: s.llamadas[0].lectura, por }
  }).sort((a, b) => a.ts - b.ts)
  const fuentes = [...new Set(filas.flatMap(f => Object.keys(f.por)))].sort()
  const med = arr => { const a = [...arr].sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : null }
  const porFuente = Object.fromEntries(fuentes.map(f => [f, { mediana: Math.round(med(filas.map(x => x.por[f] ?? 0))), actual: Math.round(filas.at(-1)?.por[f] ?? 0) }]))
  const primeras = sesiones.map(s => s.llamadas[0].total)
  return { sesionesConForma: filas.length, sesiones: sesiones.length, primeraLlamada: { min: Math.min(...primeras), mediana: med(primeras), max: Math.max(...primeras) }, lecturaDeCacheEnLaPrimera: { conLectura: filas.filter(f => f.lectura0 > 0).length, valores: [...new Set(filas.map(f => f.lectura0))].sort((a, b) => a - b).slice(0, 12) }, porFuente }
}

/** Dinamica: curva por llamada, longitud de sesion, coste marginal por tamano y compactaciones. */
function dinamica(sesiones) {
  const puntos = [1, 10, 50, 100, 200, 400, 800, 1600], curva = {}
  for (const n of puntos) { const v = sesiones.filter(s => s.llamadas.length >= n).map(s => s.llamadas[n - 1].total).sort((a, b) => a - b); if (v.length) curva[n] = { sesiones: v.length, p50: v[Math.floor(v.length / 2)], p90: v[Math.floor(0.9 * (v.length - 1))] } }
  const cubos = [[0, 100], [100, 300], [300, 600], [600, 1e9]], porLongitud = {}
  for (const [a, b] of cubos) { const ss = sesiones.filter(s => s.llamadas.length >= a && s.llamadas.length < b); const ll = ss.flatMap(s => s.llamadas); porLongitud[`${a}-${b === 1e9 ? 'mas' : b}`] = { sesiones: ss.length, llamadas: ll.length, contextoMedio: Math.round(suma(ll, l => l.total) / (ll.length || 1)), usdPorLlamada: r(suma(ll, l => costeLlamada(l, P)?.real) / (ll.length || 1), 4), usdPorSesion: r(suma(ll, l => costeLlamada(l, P)?.real) / (ss.length || 1)) } }
  const porTamano = {}
  for (const s of sesiones) for (const l of s.llamadas) { const b = Math.min(6, Math.floor(l.total / 100000)); const k = b === 6 ? '600k+' : `${b * 100}-${b * 100 + 100}k`; const e = porTamano[k] ?? (porTamano[k] = { llamadas: 0, usd: 0, salida: 0 }); e.llamadas++; e.usd += costeLlamada(l, P)?.real ?? 0; e.salida += l.salida }
  for (const e of Object.values(porTamano)) { e.usdPorLlamada = r(e.usd / e.llamadas, 4); e.salidaMedia = Math.round(e.salida / e.llamadas); e.usd = r(e.usd) }
  const comp = sesiones.flatMap(s => s.compactaciones.map(c => ({ ...c, despues: s.llamadas.length - c.enLlamada })))
  const compactaciones = { total: comp.length, sesiones: sesiones.filter(s => s.compactaciones.length).length, auto: comp.filter(c => c.disparo === 'auto').length, manual: comp.filter(c => c.disparo === 'manual').length, preMedio: Math.round(suma(comp, c => c.pre) / (comp.length || 1)), postMedio: Math.round(suma(comp, c => c.post) / (comp.length || 1)), llamadasDespuesMedia: Math.round(suma(comp, c => c.despues) / (comp.length || 1)) }
  const maximos = sesiones.map(s => Math.max(...s.llamadas.map(l => l.total))).sort((a, b) => a - b)
  return { curva, porLongitud, porTamano, compactaciones, maximoPorSesion: { min: maximos[0], p50: maximos[Math.floor(maximos.length / 2)], max: maximos.at(-1) }, llamadasPorSesion: { p50: sesiones.map(s => s.llamadas.length).sort((a, b) => a - b)[Math.floor(sesiones.length / 2)], total: suma(sesiones, s => s.llamadas.length) } }
}

const normaliza = n => n.toLowerCase().replace(/^plugin[:_]small[-_]business[:_].*/, 'plugin small-business').replace(/^claude[._ ]ai[ _]/, 'claude.ai ').replace(/[^a-z0-9.]+/g, '-').replace(/^claude\.ai-/, 'claude.ai ')

/** MCP: coste actual en contexto (nombres diferidos + instrucciones) y frecuencia de uso real. */
function mcp(sesiones, cal) {
  const srv = {}
  const e = k => srv[k] ?? (srv[k] = { sesionesPresente: 0, nombres: 0, charsNombres: 0, charsInstrucciones: 0, sesionesConUso: 0, invocaciones: 0, charsDefinicionMedia: null, _defs: [] })
  const reciente = [...sesiones].sort((a, b) => b.ultimoTs - a.ultimoTs).find(s => s.mcp.nombres.size)
  for (const [k, nombres] of reciente?.mcp.nombres ?? []) { const x = e(normaliza(k)); x.nombres += nombres.size; x.charsNombres += suma([...nombres.values()], v => v) }
  for (const [k, ch] of reciente?.mcp.instr ?? []) e(normaliza(k)).charsInstrucciones += ch
  for (const s of sesiones) {
    const presentes = new Set([...s.mcp.nombres.keys()].map(normaliza)); for (const k of presentes) e(k).sesionesPresente++
    const usados = new Map()
    for (const [t, n] of Object.entries(s.invocaciones)) if (t.startsWith('mcp__')) { const k = normaliza(t.split('__')[1]); usados.set(k, (usados.get(k) ?? 0) + n) }
    for (const [k, n] of usados) { e(k).sesionesConUso++; e(k).invocaciones += n }
    for (const [t, ch] of s.mcp.defs) e(normaliza(t.split('__')[1]))._defs.push(ch)
  }
  for (const x of Object.values(srv)) { x.charsDefinicionMedia = x._defs.length ? Math.round(suma(x._defs, v => v) / x._defs.length) : null; delete x._defs; x.tokensPorSesion = Math.round((x.charsNombres + x.charsInstrucciones) / cal.global.ratio) }
  return { sesionMasReciente: reciente ? new Date(reciente.ultimoTs).toISOString().slice(0, 10) : null, servidores: srv }
}

/** Tareas repetidas: por clase de salida, cuanto vuelca y cuanto ahorraria un resumen de T tokens. */
function tareas(ctx) {
  const out = {}
  for (const [f, l] of ctx.piezasPorFuente) {
    const tok = l.map(x => x[0]).sort((a, b) => a - b)
    const ahorro = T => r(suma(l, ([t, cpt]) => Math.max(0, t - T) * cpt))
    out[f] = { invocaciones: l.length, sesiones: ctx.porFuente[f].sesiones, tokens: Math.round(suma(tok, x => x)), media: Math.round(suma(tok, x => x) / tok.length), p50: Math.round(tok[Math.floor(tok.length / 2)]), p90: Math.round(tok[Math.floor(0.9 * (tok.length - 1))]), usd: r(ctx.porFuente[f].usd), ahorroUsd: { 200: ahorro(200), 500: ahorro(500), 1000: ahorro(1000) } }
  }
  return out
}

/** Salida del modelo: pensamiento, texto, contenido escrito (Write/Edit), comandos; generada y releida. */
function salida(sesiones) {
  const out = {}
  const add = (k, tok, gen, rel) => { const e = out[k] ?? (out[k] = { tokens: 0, usdGenerada: 0, usdRelectura: 0 }); e.tokens += tok; e.usdGenerada += gen; e.usdRelectura += rel }
  for (const s of sesiones) {
    const rel = new Map(s.atribucion.piezas.filter(p => p.fuente === 'salida-modelo').map(p => [p.k - 1, p.usd ?? 0]))
    s.llamadas.forEach((l, k) => {
      const p = P[l.modelo]; if (!p) return
      const chars = Object.values(l.salidaChars).reduce((a, b) => a + b, 0), resto = Math.max(0, l.salida - l.pensamiento)
      const partes = [['pensamiento', l.pensamiento], ...Object.entries(l.salidaChars).map(([t, c]) => [t, chars ? (resto * c) / chars : 0])]
      if (!chars) partes.push(['sin-bloque-visible', resto])
      for (const [t, tok] of partes) add(t, tok, (tok * p.salida) / 1e6, l.salida ? ((rel.get(k) ?? 0) * tok) / l.salida : 0)
    })
  }
  return out
}

/** Subagentes: cuantos, cuanto contexto llevan y lo que cuestan. */
function resumenSubagentes(subagentes) {
  const prim = subagentes.map(x => x.primera).filter(x => x > 0).sort((a, b) => a - b)
  const tot = { transcripts: subagentes.length, llamadas: 0, contexto: 0, usdReal: 0, sinPrecio: 0 }
  for (const sa of subagentes) for (const [m, u] of Object.entries(sa.porModelo)) {
    tot.llamadas += u.llamadas; tot.contexto += u.entrada + u.w5 + u.w1h + u.lectura
    const c = costeLlamada({ ...u, modelo: m }, P); if (c) tot.usdReal += c.real; else tot.sinPrecio += u.llamadas
  }
  return { ...tot, contextoMedio: Math.round(tot.contexto / (tot.llamadas || 1)), primeraLlamadaMediana: prim[Math.floor(prim.length / 2)] ?? null, usdReal: r(tot.usdReal) }
}

function escenarios(sesiones, ctx, sub, din) {
  const ret = ctx.porFuente.subagente ? ctx.porFuente.subagente.tokens / Math.max(1, ctx.porFuente.subagente.invocaciones) : 700
  return { compactacion: compactacion(sesiones, P, din.compactaciones.postMedio), ttl: ttl(sesiones, P), delegacion: { sueloSubagente: sub.primeraLlamadaMediana, retornoMedio: Math.round(ret), ...delegacion(sesiones, P, sub.primeraLlamadaMediana ?? 30000, ret) } }
}

/**
 * Palancas en USD/mes, todas derivadas de lo medido: las de suelo, por token de suelo y sesion
 * (incluye sus relecturas en una sesion media); las de escenario y salidas, escaladas de la ventana.
 */
function palancas(m) {
  const f = 30 / m.dias, g = m.contexto.porGrupo, ss = ['suelo del arnes', 'suelo de la maquina', 'suelo del repo']
  const usdTok = suma(ss, k => g[k]?.usd) / suma(ss, k => g[k]?.tokens), sesionesMes = m.muestra.sesionesAtribuidas * f
  const porSuelo = tok => r(tok * usdTok * sesionesMes)
  const act = k => m.suelo.porFuente[k]?.actual ?? 0, mt = k => m.mcp.servidores[k]?.tokensPorSesion ?? 0
  const ah = (k, T) => r((m.tareas[k]?.ahorroUsd[T] ?? 0) * f), e = m.escenarios, pen = m.contexto.salidaDelModelo.pensamiento ?? { usdGenerada: 0, usdRelectura: 0 }
  return {
    usdPorMillonDeTokensDeSueloYSesion: r(usdTok * 1e6), sesionesPorMes: r(sesionesMes, 1),
    usdMes: {
      'compactar-a-300k': r(e.compactacion['300k'].ahorroUsd * f), 'compactar-a-300k-relee30k': r(e.compactacion['300k+relee30k'].ahorroUsd * f), 'compactar-a-200k': r(e.compactacion['200k'].ahorroUsd * f),
      'delegar-rachas-de-exploracion': r(e.delegacion.ahorroNetoUsd * f), 'subagentes-en-sonnet-cota-alta': r(m.subagentes.usdReal * 0.5 * f),
      'mcp-rea-fuera-del-proyecto': porSuelo(mt('rea')), 'plugin-small-business-fuera-del-proyecto': porSuelo(mt('plugin-small-business') + act('suelo-maquina:skills-plugin-small-business')),
      'mcp-supabase-fuera-del-proyecto': porSuelo(mt('supabase')), 'claude-md-padre-excluido': porSuelo(act('suelo-maquina:claude-md-padre')),
      'cat-entero-a-rango-1000': ah('bash:lectura-archivo-entera', 1000), 'read-a-1000': ah('herramienta:Read', 1000), 'busqueda-a-500': ah('bash:busqueda', 500),
      'logs-resumidos-a-500': ah('bash:lectura-de-log', 500), 'bitacora-por-consulta-a-500': ah('bash:lectura-bitacora', 500), 'vigilantes-a-500': ah('bash:espera-o-vigilante', 500),
      'git-diff-stat-a-500': ah('bash:git-diff', 500), 'validate-a-500': ah('bash:validate', 500), 'gh-checks-a-500': ah('bash:gh-pr-checks-o-ci', 500),
      'goal-hook-a-la-mitad': r((m.contexto.porFuente['goal-hook']?.usd ?? 0) * 0.5 * f), 'skills-repo-recorte-30pct': porSuelo(act('suelo-repo:skills-repo') * 0.3),
      'pensamiento-cota-superior': r((pen.usdGenerada + pen.usdRelectura) * f), 'ttl-5min-en-vez-de-1h': r(-e.ttl.diferenciaUsd * f),
    },
  }
}

function redondea(o) { return JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(4) : v))) }

function main() {
  const { sesiones: todas, subagentes, carpetas, descartadas } = leeTodo()
  const sesiones = todas.filter(s => s.llamadas[0].ts >= DESDE)
  const tray = trayectorias('fabrica'), app = trayectorias('aplicacion')
  const cal = calibra(sesiones)
  const g = gasto(todas, subagentes, tray)
  const ctx = contexto(sesiones, cal)
  const salidaUsd = suma(sesiones.flatMap(s => s.llamadas), l => (P[l.modelo]?.salida ?? 0) * l.salida / 1e6)
  const med = {
    version: 1, desde: new Date(DESDE).toISOString(), corte: new Date(CORTE).toISOString(), dias: r((CORTE - DESDE) / DIA, 2), comando: 'node docs/goals/optimiza-tokens-mide.mjs',
    muestra: { carpetas, sesionesLeidas: todas.length, sesionesAtribuidas: sesiones.length, sesionesAnterioresAlDesde: todas.length - sesiones.length, llamadasSinUso: suma(todas, s => s.sinUso), sesionesSinLlamadas: descartadas, sesionesEnWorktrees: sesiones.filter(s => s.carpeta === 'worktree').length, transcriptsDeSubagente: subagentes.length, sesionesConFormaDePeticion: sesiones.filter(s => s.conForma).length, primeraLlamada: new Date(Math.min(...sesiones.map(s => s.llamadas[0].ts))).toISOString().slice(0, 10), trayectoriasFabrica: tray.length, trayectoriasAplicacion: app.length },
    precios: P, calibracion: cal,
    gasto: { ...g, proyeccionMensualUsd: r((g.ventana.ventana?.usdReal ?? 0) * 30 / ((CORTE - DESDE) / DIA)), conciliacion: concilia(sesiones, tray, subagentes), aplicacionRuntimeUsd: r(suma(app, t => t.costoUsd), 4), trayectoriasPorMes: trayPorMes(tray) },
    contexto: { porGrupo: agrupa(ctx.porFuente), porFuente: ctx.porFuente, invalidaciones: ctx.invalid, salidaGeneradaUsd: r(salidaUsd), conciliacion: ctx.conciliacion },
    suelo: suelo(sesiones), dinamica: dinamica(sesiones), mcp: mcp(sesiones, cal), tareas: tareas(ctx),
  }
  med.contexto.salidaDelModelo = salida(sesiones)
  med.gasto.huecoSegunDoc = Object.fromEntries(Object.entries(g.porModelo).filter(([, e]) => e.sinPrecio).map(([k, e]) => [k, r(costeLlamada({ ...e, modelo: k.split(':')[1] }, PRECIOS_DOC_HUECO)?.real ?? null)]))
  med.subagentes = resumenSubagentes(subagentes)
  med.escenarios = escenarios(sesiones, ctx, med.subagentes, med.dinamica)
  med.palancas = palancas(med)
  const limpio = redondea(med)
  const md = tablas(limpio)
  if (!process.argv.includes('--sin-escribir')) {
    writeFileSync(join(raiz, 'docs', 'goals', 'optimiza-tokens-medicion.json'), JSON.stringify(limpio, null, 1) + '\n')
    writeFileSync(join(raiz, 'docs', 'goals', 'optimiza-tokens-medicion.md'), md + '\n')
  }
  console.log(md)
}

function trayPorMes(tray) {
  const m = {}
  for (const t of tray) { const k = String(t.cuando.inicio).slice(0, 7); const e = m[k] ?? (m[k] = { sesiones: 0, llamadas: 0, lectura: 0, escritura: 0, salida: 0, entrada: 0, usd: 0, sinCoste: 0 }); e.sesiones++; e.llamadas += t.acciones?.llamadasAlModelo ?? 0; e.lectura += t.uso?.cacheLectura ?? 0; e.escritura += t.uso?.cacheCreacion ?? 0; e.salida += t.uso?.salida ?? 0; e.entrada += t.uso?.entrada ?? 0; if (t.costoUsd === null || t.costoUsd === undefined) e.sinCoste++; else e.usd += t.costoUsd }
  return m
}

main()
