/**
 * Calibracion, precio y atribucion del mapa de tokens (goal optimiza-tokens).
 *
 * El principio: el `usage` de cada llamada da el tamano EXACTO del contexto (entrada + escritura
 * + lectura de cache). Lo que se anadio entre la llamada k-1 y la k es un delta exacto; los
 * caracteres de cada pieza solo sirven para repartir ESE delta entre las piezas del intervalo.
 * Asi el total atribuido cuadra con la factura por construccion, y el ratio caracteres/token
 * solo decide el reparto dentro de un intervalo, no el total.
 *
 * Una pieza que entra en la llamada k se escribe en cache una vez (TTL 1 h en este arnes, medido
 * en cada `api-request`) y se relee en cada llamada siguiente hasta la proxima compactacion o el
 * fin de la sesion: su coste es tokens x (escritura + lecturas). Eso es lo que se relee.
 */

/** Precios por modelo del catalogo del repo (bloque `arnes`), con la escritura de 1 h derivada. */
export function precios(catalogo) {
  const out = {}
  for (const [id, m] of Object.entries(catalogo?.arnes?.modelos ?? {})) {
    const p = m.precio
    // Multiplicador de la doc de prompt caching: escritura con TTL 1 h = 2x la entrada base.
    out[id] = { entrada: p.entrada, salida: p.salida, lectura: p.lectura_cache, w5: p.escritura_cache, w1h: 2 * p.entrada }
  }
  return out
}

/** Coste de una llamada: `catalogo` cobra toda escritura a 1,25x (como captura-sesion); `real` separa el TTL. */
export function costeLlamada(ll, P) {
  const p = P[ll.modelo]
  if (!p) return null
  const comun = ll.entrada * p.entrada + ll.lectura * p.lectura + ll.salida * p.salida
  return { catalogo: (comun + (ll.w5 + ll.w1h) * p.w5) / 1e6, real: (comun + ll.w5 * p.w5 + ll.w1h * p.w1h) / 1e6 }
}

function percentil(arr, q) {
  if (!arr.length) return null
  const a = [...arr].sort((x, y) => x - y)
  return a[Math.min(a.length - 1, Math.floor(q * (a.length - 1) + 0.5))]
}

function familiaDe(fuente) { return fuente.startsWith('bash:') ? 'bash' : fuente }

/**
 * Calibra caracteres por token con los intervalos "puros": entre dos llamadas sin compactacion,
 * con >= 400 caracteres y >= 90 % de ellos de una sola familia. tokens = delta - salida previa.
 */
export function calibra(sesiones) {
  const porFamilia = new Map()
  const todos = { chars: 0, tokens: 0, ratios: [] }
  for (const s of sesiones) {
    const L = s.llamadas
    for (let k = 1; k < L.length; k++) {
      if (L[k].reinicio) continue
      const pz = L[k].piezas
      const chars = pz.reduce((a, p) => a + p.chars, 0)
      const tok = L[k].total - L[k - 1].total - L[k - 1].salida
      if (chars < 400 || tok <= 0) continue
      const fam = new Map()
      for (const p of pz) fam.set(familiaDe(p.fuente), (fam.get(familiaDe(p.fuente)) ?? 0) + p.chars)
      const [dom, ch] = [...fam].sort((a, b) => b[1] - a[1])[0]
      if (ch / chars < 0.9 || pz.some(p => p.fuente === 'laboratorio' && p.chars === 6000)) continue
      const e = porFamilia.get(dom) ?? { chars: 0, tokens: 0, ratios: [] }
      e.chars += chars; e.tokens += tok; e.ratios.push(chars / tok); porFamilia.set(dom, e)
      todos.chars += chars; todos.tokens += tok; todos.ratios.push(chars / tok)
    }
  }
  const resume = e => ({ intervalos: e.ratios.length, chars: e.chars, tokens: e.tokens, ratio: +(e.chars / e.tokens).toFixed(3), p10: +percentil(e.ratios, 0.1).toFixed(3), p50: +percentil(e.ratios, 0.5).toFixed(3), p90: +percentil(e.ratios, 0.9).toFixed(3) })
  const familias = Object.fromEntries([...porFamilia].filter(([, e]) => e.ratios.length >= 5).sort((a, b) => b[1].tokens - a[1].tokens).map(([k, e]) => [k, resume(e)]))
  return { global: resume(todos), familias, prefijoArnes: calibraPrefijo(sesiones) }
}

/**
 * El prefijo del arnes (herramientas + system) medido EXACTO: cuando otra sesion lo dejo en cache
 * en la ultima hora, la primera llamada lo LEE entero, y esa lectura es su tamano en tokens.
 */
function calibraPrefijo(sesiones) {
  const r = []
  for (const s of sesiones) {
    const l = s.llamadas[0]
    if (!l?.forma || l.lectura <= 0 || l.lectura >= l.total) continue
    r.push({ chars: l.forma.system + l.forma.herramientas, tokens: l.lectura })
  }
  if (!r.length) return null
  const ratios = r.map(x => x.chars / x.tokens)
  return { sesiones: r.length, tokensMin: Math.min(...r.map(x => x.tokens)), tokensMax: Math.max(...r.map(x => x.tokens)), ratio: +(r.reduce((a, x) => a + x.chars, 0) / r.reduce((a, x) => a + x.tokens, 0)).toFixed(3), p10: +percentil(ratios, 0.1).toFixed(3), p90: +percentil(ratios, 0.9).toFixed(3) }
}

/** Ratio para repartir una pieza: el exacto del prefijo, el de su familia o el global. */
export function ratioDe(cal) {
  return fuente => {
    if ((fuente === 'suelo-arnes:system' || fuente === 'suelo-arnes:herramientas') && cal.prefijoArnes) return cal.prefijoArnes.ratio
    return cal.familias[familiaDe(fuente)]?.ratio ?? cal.global.ratio
  }
}

/** Suma de lecturas de cache por llamada (prefijo), para el coste de residencia en O(1). */
function prefijosLectura(L, P) {
  const pre = [0]
  for (const ll of L) pre.push(pre[pre.length - 1] + (P[ll.modelo]?.lectura ?? 0))
  return pre
}

/** Fin de epoca de cada llamada: la ultima llamada antes del proximo reinicio (compactacion). */
function finesDeEpoca(L) {
  const fin = new Array(L.length)
  let e = L.length - 1
  for (let k = L.length - 1; k >= 0; k--) { fin[k] = e; if (L[k].reinicio) e = k - 1 }
  return fin
}

/** Reparte `total` tokens entre piezas por su tamano estimado. */
function reparteTokens(total, piezas, ratio) {
  const est = piezas.map(p => p.chars / ratio(p.fuente))
  const suma = est.reduce((a, b) => a + b, 0)
  if (!suma) return []
  return piezas.map((p, i) => ({ ...p, tokens: (total * est[i]) / suma }))
}

/** Piezas de la primera llamada: system y herramientas (de la forma de la peticion) + adjuntos + prompt. */
function piezasIniciales(ll) {
  const pz = [...ll.piezas]
  if (ll.forma) pz.push({ fuente: 'suelo-arnes:system', chars: ll.forma.system }, { fuente: 'suelo-arnes:herramientas', chars: ll.forma.herramientas })
  return pz
}

/** Tokens de la llamada 0, repartidos; sin forma de peticion, el resto se declara como arnes sin forma. */
function atribuyeInicio(ll, ratio) {
  const pz = piezasIniciales(ll)
  const est = pz.reduce((a, p) => a + p.chars / ratio(p.fuente), 0)
  if (!ll.forma && est < ll.total) return [...pz.map(p => ({ ...p, tokens: p.chars / ratio(p.fuente) })), { fuente: 'suelo-arnes:sin-forma', chars: 0, tokens: ll.total - est }]
  return reparteTokens(ll.total, pz, ratio)
}

/** Intervalo normal: la salida previa entra exacta; el resto del delta se reparte entre las piezas. */
function atribuyeIntervalo(L, k, ratio, notas) {
  const delta = L[k].total - L[k - 1].total
  if (delta <= 0) { notas.contraccion += -delta; notas.salidaNoReleida += L[k - 1].salida; return [] }
  const out = Math.min(L[k - 1].salida, delta)
  notas.salidaNoReleida += L[k - 1].salida - out
  const resto = delta - out
  const piezas = reparteTokens(resto, L[k].piezas, ratio)
  const salida = { fuente: 'salida-modelo', chars: 0, tokens: out }
  if (!piezas.length && resto > 0) return [salida, { fuente: 'no-identificado', chars: 0, tokens: resto }]
  return [salida, ...piezas]
}

/** Llamada tras compactar: el suelo sigue; el resto del contexto nuevo es de las piezas del intervalo. */
function atribuyeReinicio(L, k, ratio, suelo) {
  const resto = Math.max(0, L[k].total - suelo)
  const piezas = reparteTokens(resto, L[k].piezas, ratio)
  return piezas.length ? piezas : [{ fuente: 'compactacion-resumen', chars: 0, tokens: resto }]
}

/** Invalidacion: tokens reescritos en cache que ya estaban en el prefijo, y su causa. */
function invalidacion(L, k, nuevo, P) {
  const rew = L[k].w5 + L[k].w1h - nuevo
  if (rew < 1024 || k === 0) return null
  const huecoMin = (L[k].ts - L[k - 1].ts) / 60000
  const causa = L[k].reinicio ? 'compactacion' : huecoMin > 60 ? 'ttl-1h-vencido' : (L[k].forma?.nHerramientas ?? null) !== (L[k - 1].forma?.nHerramientas ?? null) ? 'cambio-de-herramientas' : 'otra'
  const p = P[L[k].modelo]
  return { causa, tokens: rew, usd: p ? (rew * ((L[k].w1h ? p.w1h : p.w5) - p.lectura)) / 1e6 : null }
}

/**
 * Atribuye una sesion: cada pieza con sus tokens reales, su residencia (llamadas en que se relee)
 * y su coste (una escritura de 1 h + lecturas). Devuelve tambien el suelo y las invalidaciones.
 */
export function atribuye(s, ratio, P) {
  const L = s.llamadas
  const fin = finesDeEpoca(L)
  const pre = prefijosLectura(L, P)
  const notas = { contraccion: 0, salidaNoReleida: 0 }
  const piezas = [], invalidaciones = []
  let suelo = 0
  for (let k = 0; k < L.length; k++) {
    let pz
    if (k === 0) { pz = atribuyeInicio(L[0], ratio); suelo = pz.filter(p => p.fuente.startsWith('suelo-')).reduce((a, p) => a + p.tokens, 0) } else if (L[k].reinicio) pz = atribuyeReinicio(L, k, ratio, suelo)
    else pz = atribuyeIntervalo(L, k, ratio, notas)
    const nuevo = k === 0 ? L[0].total - L[0].lectura : L[k].reinicio ? Math.max(0, L[k].total - suelo) : Math.max(0, L[k].total - L[k - 1].total)
    const inv = invalidacion(L, k, nuevo, P); if (inv) invalidaciones.push(inv)
    const p = P[L[k].modelo]
    for (const x of pz) {
      const hasta = x.fuente.startsWith('suelo-') && k === 0 ? L.length - 1 : fin[k]
      const resid = hasta - k
      const cpt = p ? (p.w1h + (pre[hasta + 1] - pre[k + 1])) / 1e6 : null
      piezas.push({ fuente: x.fuente, tokens: x.tokens, relecturas: resid, tokLlamadas: x.tokens * (resid + 1), usd: cpt === null ? null : x.tokens * cpt, cpt, invocacion: !!x.invocacion, k })
    }
  }
  return { piezas, invalidaciones, suelo, notas }
}
