/**
 * Escenarios contrafactuales del mapa de tokens (goal optimiza-tokens). Cada uno se recalcula
 * llamada a llamada sobre la secuencia REAL de cada sesion (lo que crecio el contexto en cada
 * llamada y la salida que produjo), cambiando una sola cosa. La linea base es el mismo modelo de
 * coste con los tamanos reales, para que el ahorro no se mezcle con el ruido del TTL.
 *
 * Lo que NO modelan (declarado en el reporte): la calidad. Compactar antes o delegar cambia lo que
 * el modelo recuerda; si eso obliga a releer archivos, el ahorro baja. Se da una sensibilidad con
 * una relectura fija tras cada compactacion.
 */

const crecimiento = (L, k) => (k === 0 || L[k].reinicio ? 0 : Math.max(0, L[k].total - L[k - 1].total))

/** Coste de una sesion con un umbral de compactacion S (Infinity = sin compactar antes que la real). */
function simulaCompactacion(L, suelo, P, S, post, relectura) {
  let C = L[0].total, usd = 0, eventos = 0
  for (let k = 0; k < L.length; k++) {
    const p = P[L[k].modelo]; if (!p) return null
    let escrito = k === 0 ? L[0].total - L[0].lectura : crecimiento(L, k)
    if (k > 0) C = L[k].reinicio ? Math.min(C, L[k].total) : C + escrito
    if (k > 0 && L[k].reinicio) escrito = Math.max(0, C - suelo)
    if (k > 0 && C > S) { usd += (C * p.lectura + post * p.salida) / 1e6; eventos++; C = suelo + post + relectura; escrito = C - suelo }
    usd += ((C - escrito) * p.lectura + escrito * p.w1h + L[k].salida * p.salida) / 1e6
  }
  return { usd, eventos }
}

/** Ahorro de compactar antes, por umbral, sobre todas las sesiones atribuidas. */
export function compactacion(sesiones, P, postMedio) {
  const umbrales = [150000, 200000, 300000, 400000, 600000]
  const out = {}
  for (const relectura of [0, 30000]) for (const S of umbrales) {
    let base = 0, alt = 0, ev = 0
    for (const s of sesiones) {
      const b = simulaCompactacion(s.llamadas, s.atribucion.suelo, P, Infinity, postMedio, 0)
      const a = simulaCompactacion(s.llamadas, s.atribucion.suelo, P, S, postMedio, relectura)
      if (!b || !a) continue
      base += b.usd; alt += a.usd; ev += a.eventos
    }
    out[`${S / 1000}k${relectura ? '+relee30k' : ''}`] = { baseUsd: +base.toFixed(2), conUmbralUsd: +alt.toFixed(2), ahorroUsd: +(base - alt).toFixed(2), compactacionesExtra: ev }
  }
  return out
}

/** TTL de 5 min frente al de 1 h que usa el arnes: escribe mas barato, pero cada pausa de 5-60 min reescribe todo. */
export function ttl(sesiones, P) {
  let base = 0, alt = 0, pausas = 0
  for (const s of sesiones) {
    const L = s.llamadas
    for (let k = 0; k < L.length; k++) {
      const p = P[L[k].modelo]; if (!p) continue
      const w = L[k].w5 + L[k].w1h
      base += (w * p.w1h + L[k].lectura * p.lectura) / 1e6
      const hueco = k ? (L[k].ts - L[k - 1].ts) / 60000 : 0
      if (k && hueco > 5 && hueco <= 60 && !L[k].reinicio) { pausas++; alt += ((w + L[k].lectura) * p.w5) / 1e6 } else alt += (w * p.w5 + L[k].lectura * p.lectura) / 1e6
    }
  }
  return { usdTtl1h: +base.toFixed(2), usdTtl5min: +alt.toFixed(2), diferenciaUsd: +(alt - base).toFixed(2), pausasDe5a60min: pausas }
}

/** Coste de una llamada con contexto C, de los que `nuevo` se escriben. */
const costeCon = (C, nuevo, salida, p, w) => ((C - nuevo) * p.lectura + nuevo * w + salida * p.salida) / 1e6

/** Ultima llamada de la epoca de k (antes de la proxima compactacion). */
function finDeEpoca(L, k) { let e = k; while (e + 1 < L.length && !L[e + 1].reinicio) e++; return e }

/**
 * Rachas de exploracion (>= R llamadas seguidas que solo leen o buscan) delegadas a un subagente.
 * Hilo principal: desaparecen las llamadas a+1..b-1 (la `a` se queda como llamada a Agent con 200
 * tokens de salida), y lo que la racha anadio al contexto se cambia por `retorno` tokens hasta el
 * fin de la epoca. Subagente: las mismas llamadas, con el mismo crecimiento, empezando en `sueloSub`
 * y con cache de 5 min (lo medido en los subagentes de aqui). Mismo modelo en los dos lados.
 */
export function delegacion(sesiones, P, sueloSub, retorno, R = 5) {
  let rachas = 0, llamadas = 0, ahorroPrincipal = 0, costeSub = 0
  for (const s of sesiones) {
    const L = s.llamadas
    for (let a = 0; a < L.length;) {
      let b = a
      while (b < L.length && L[b].accion === 'explorar' && !L[b].reinicio) b++
      if (b - a < R || b >= L.length) { a = Math.max(b, a + 1); continue }
      const p = P[L[a].modelo]; if (!p) { a = b; continue }
      let principal = (Math.max(0, L[a].salida - 200) * p.salida) / 1e6, anadido = 0, C = sueloSub, sub = 0
      for (let k = a; k < b; k++) {
        if (k > a) principal += costeCon(L[k].total, crecimiento(L, k), L[k].salida, p, p.w1h)
        const g = crecimiento(L, k + 1); anadido += g
        sub += costeCon(C, k === a ? C : crecimiento(L, k), L[k].salida, p, p.w5); C += g
      }
      const cola = (Math.max(0, anadido - retorno) * (p.w1h + (finDeEpoca(L, b) - b) * p.lectura)) / 1e6
      ahorroPrincipal += principal + cola; costeSub += sub
      rachas++; llamadas += b - a; a = b
    }
  }
  return { rachas, llamadas, ahorroHiloPrincipalUsd: +ahorroPrincipal.toFixed(2), costeSubagenteUsd: +costeSub.toFixed(2), ahorroNetoUsd: +(ahorroPrincipal - costeSub).toFixed(2) }
}
