/**
 * Tablas en markdown del mapa de tokens (goal optimiza-tokens), a partir de los agregados.
 * Solo formatea: toda cifra sale de `optimiza-tokens-medicion.json`.
 */
const M = x => (x === null || x === undefined ? 'desconocido' : (x / 1e6).toFixed(2) + ' M')
const K = x => (x === null || x === undefined ? 'desconocido' : Math.round(x / 1000).toLocaleString('es-MX') + ' k')
const N = x => (x === null || x === undefined ? 'desconocido' : Math.round(x).toLocaleString('es-MX'))
const U = x => (x === null || x === undefined ? 'desconocido' : 'US$' + x.toFixed(2))
const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + ' %' : '—')
const tabla = (cab, filas) => ['| ' + cab.join(' | ') + ' |', '|' + cab.map(() => '---').join('|') + '|', ...filas.map(f => '| ' + f.join(' | ') + ' |')].join('\n')

function gastoModelo(m) {
  const filas = Object.entries(m.gasto.porModelo).sort((a, b) => b[1].usdReal - a[1].usdReal).map(([k, e]) => [k, N(e.llamadas), K(e.entrada), M(e.w5), M(e.w1h), M(e.lectura), M(e.salida), M(e.pensamiento), e.sinPrecio ? `sin precio (${N(e.sinPrecio)} ll.)` : U(e.usdCatalogo), e.sinPrecio ? 'desconocido' : U(e.usdReal)])
  return tabla(['hilo:modelo', 'llamadas', 'entrada', 'escr. 5 min', 'escr. 1 h', 'lectura caché', 'salida', 'de ella pensamiento', 'USD catálogo', 'USD real'], filas)
}

function gastoTipo(m) {
  const P = m.precios, acc = { entrada: 0, w5: 0, w1h: 0, lectura: 0, salida: 0 }
  for (const [k, e] of Object.entries(m.gasto.porModelo)) {
    const p = P[k.split(':')[1]]; if (!p) continue
    acc.entrada += (e.entrada * p.entrada) / 1e6; acc.w5 += (e.w5 * p.w5) / 1e6; acc.w1h += (e.w1h * p.w1h) / 1e6; acc.lectura += (e.lectura * p.lectura) / 1e6; acc.salida += (e.salida * p.salida) / 1e6
  }
  const tot = Object.values(acc).reduce((a, b) => a + b, 0)
  const nombres = { entrada: 'entrada sin caché', w5: 'escritura caché 5 min', w1h: 'escritura caché 1 h', lectura: 'lectura de caché', salida: 'salida (incluye pensamiento)' }
  return tabla(['tipo de token', 'USD real', '% del gasto con precio'], Object.entries(acc).map(([k, v]) => [nombres[k], U(v), pct(v, tot)]))
}

function gastoClase(m) {
  const tot = Object.values(m.gasto.porClase).reduce((a, e) => a + e.usdReal, 0)
  return tabla(['clase de tarea (trayectoria)', 'llamadas', 'lectura caché', 'salida', 'USD real', '%'], Object.entries(m.gasto.porClase).sort((a, b) => b[1].usdReal - a[1].usdReal).map(([k, e]) => [k, N(e.llamadas), M(e.lectura), M(e.salida), U(e.usdReal), pct(e.usdReal, tot)]))
}

function gastoAccion(m) {
  const tot = Object.values(m.gasto.porAccion).reduce((a, e) => a + e.usdReal, 0)
  return tabla(['acción de la llamada (hilo principal)', 'llamadas', 'contexto medio', 'salida media', 'USD real', '%'], Object.entries(m.gasto.porAccion).sort((a, b) => b[1].usdReal - a[1].usdReal).map(([k, e]) => [k, N(e.llamadas), K((e.entrada + e.w5 + e.w1h + e.lectura) / e.llamadas), N(e.salida / e.llamadas), U(e.usdReal), pct(e.usdReal, tot)]))
}

function salidaModelo(m) {
  const s = m.contexto.salidaDelModelo, tok = Object.values(s).reduce((a, e) => a + e.tokens, 0)
  return tabla(['parte de la salida', 'tokens', '%', 'USD al generarla', 'USD al releerla', 'USD total'], Object.entries(s).sort((a, b) => b[1].usdGenerada + b[1].usdRelectura - a[1].usdGenerada - a[1].usdRelectura).map(([k, e]) => [k, K(e.tokens), pct(e.tokens, tok), U(e.usdGenerada), U(e.usdRelectura), U(e.usdGenerada + e.usdRelectura)]))
}

function escenarios(m) {
  const e = m.escenarios, sub = m.subagentes
  const comp = tabla(['compactar al llegar a', 'USD base', 'USD con umbral', 'ahorro en la ventana', 'compactaciones extra'], Object.entries(e.compactacion).map(([k, x]) => [k, U(x.baseUsd), U(x.conUmbralUsd), U(x.ahorroUsd), N(x.compactacionesExtra)]))
  const t = e.ttl, d = e.delegacion
  const filas = [
    ['caché a 5 min en vez de 1 h', U(t.usdTtl1h), U(t.usdTtl5min), U(-t.diferenciaUsd), `${N(t.pausasDe5a60min)} pausas de 5-60 min reescribirían todo`],
    ['rachas de ≥5 exploraciones a un subagente', U(d.ahorroHiloPrincipalUsd), U(d.costeSubagenteUsd), U(d.ahorroNetoUsd), `${N(d.rachas)} rachas, ${N(d.llamadas)} llamadas; subagente empieza en ${N(d.sueloSubagente)} y devuelve ${N(d.retornoMedio)}`],
  ]
  const subt = `Subagentes medidos: ${N(sub.transcripts)} transcripts, ${N(sub.llamadas)} llamadas, contexto medio ${K(sub.contextoMedio)}, primera llamada mediana ${N(sub.primeraLlamadaMediana)}, ${U(sub.usdReal)} con precio y ${N(sub.sinPrecio)} llamadas sin precio en el catálogo.`
  return [comp, tabla(['escenario', 'hoy (o lo que ahorra el principal)', 'alternativa (o lo que cuesta el subagente)', 'ahorro neto', 'nota'], filas), subt].join('\n\n')
}

function gastoTiempo(m) {
  const mes = tabla(['mes (trayectorias, histórico)', 'sesiones', 'llamadas', 'lectura caché', 'escritura caché', 'salida', 'USD catálogo', 'sin coste'], Object.entries(m.gasto.trayectoriasPorMes).sort().map(([k, e]) => [k, N(e.sesiones), N(e.llamadas), M(e.lectura), M(e.escritura), M(e.salida), U(e.usd), N(e.sinCoste)]))
  const sem = tabla(['semana que empieza (transcripts)', 'llamadas', 'lectura caché', 'USD real'], Object.entries(m.gasto.porSemana).sort().map(([k, e]) => [k, N(e.llamadas), M(e.lectura), U(e.usdReal)]))
  const modo = tabla(['modo', 'llamadas', 'USD real', 'USD por llamada'], Object.entries(m.gasto.porModo).map(([k, e]) => [k, N(e.llamadas), U(e.usdReal), U(e.usdReal / e.llamadas)]))
  return [mes, sem, modo].join('\n\n')
}

function proyeccion(m) {
  const c = m.gasto.conciliacion, v = m.gasto.ventana.ventana
  const factor = c.usdSegunArnes && c.usdRealMismasSesionesConSubagentes ? c.usdSegunArnes / c.usdRealMismasSesionesConSubagentes : null
  const v14 = m.gasto.ventana.ultimos14
  const filas = [
    ['gasto en la ventana (transcripts, TTL real)', U(v.usdReal), `${m.dias} días`],
    ['proyección mensual (× 30 / días)', U(m.gasto.proyeccionMensualUsd), 'solo llamadas con precio'],
    ['últimos 14 días → mes', v14 ? U((v14.usdReal * 30) / 14) : 'desconocido', 'el ritmo baja: ver semanas'],
    ['coste según el arnés vs. transcript+subagentes', `${U(c.usdSegunArnes)} vs ${U(c.usdRealMismasSesionesConSubagentes)}`, 'mismas sesiones'],
    ['factor arnés / transcript (mismas sesiones)', factor ? factor.toFixed(3) : 'desconocido', `${c.sesionesConCosteDelArnes} sesiones con cost-state`],
    ['proyección con llamadas fuera del transcript', factor ? U(m.gasto.proyeccionMensualUsd * factor) : 'desconocido', 'cota alta'],
    ['trayectorias vs. recálculo (mismo método)', `${U(c.usdTrayectorias)} vs ${U(c.usdRecalculadoCatalogo)}`, `${c.sesionesConTrayectoria} sesiones`],
    ['hueco sin precio en el catálogo, con la doc oficial', Object.entries(m.gasto.huecoSegunDoc ?? {}).map(([k, v]) => `${k} ${U(v)}`).join(' · ') || '—', 'entra si se firma el CDC de precios'],
    ['gasto de las apps en runtime', U(m.gasto.aplicacionRuntimeUsd), `${m.muestra.trayectoriasAplicacion} trayectorias`],
  ]
  return tabla(['concepto', 'cifra', 'base'], filas)
}

function contexto(m) {
  const g = m.contexto.porGrupo, tl = Object.values(g).reduce((a, e) => a + e.tokLlamadas, 0), usd = Object.values(g).reduce((a, e) => a + e.usd, 0)
  const grupos = tabla(['grupo', 'tokens añadidos', 'relecturas medias', '% de lo releído', 'USD (escritura + relectura)', '% USD'], Object.entries(g).sort((a, b) => b[1].usd - a[1].usd).map(([k, e]) => [k, K(e.tokens), (e.tokLlamadas / e.tokens - 1).toFixed(0), pct(e.tokLlamadas, tl), U(e.usd), pct(e.usd, usd)]))
  const fuentes = tabla(['fuente', 'grupo', 'tokens añadidos', 'invocaciones', 'sesiones', 'relecturas medias', 'USD'], Object.entries(m.contexto.porFuente).sort((a, b) => b[1].usd - a[1].usd).slice(0, 28).map(([k, e]) => [k, e.grupo, K(e.tokens), N(e.invocaciones), N(e.sesiones), (e.tokLlamadas / e.tokens - 1).toFixed(0), U(e.usd)]))
  const c = m.contexto.conciliacion
  const conc = `Conciliación: Σ token-llamadas atribuidas ${N(c.tokLlamadasAtribuidos)} vs Σ entrada real ${N(c.sumaEntradaReal)} (${c.diferenciaPct} %). Salida generada: ${U(m.contexto.salidaGeneradaUsd)} (se paga una vez; su relectura está en «salida del modelo»).`
  return [grupos, fuentes, conc].join('\n\n')
}

function suelo(m) {
  const s = m.suelo, f = s.porFuente
  const lado = k => (k.startsWith('suelo-arnes') ? 'arnés' : k.startsWith('suelo-maquina') ? 'máquina' : k.startsWith('suelo-repo') ? 'repo' : 'primer mensaje')
  const filas = Object.entries(f).sort((a, b) => b[1].actual - a[1].actual).map(([k, e]) => [lado(k), k, N(e.mediana), N(e.actual)])
  const tot = l => Object.entries(f).filter(([k]) => lado(k) === l).reduce((a, [, e]) => a + e.actual, 0)
  const resumen = tabla(['lado', 'tokens (sesión más reciente)'], ['arnés', 'máquina', 'repo', 'primer mensaje'].map(l => [l, N(tot(l))]))
  const pre = m.calibracion.prefijoArnes
  const nota = `Primera llamada (entrada total, incluye el primer mensaje): mín ${N(s.primeraLlamada.min)} · mediana ${N(s.primeraLlamada.mediana)} · máx ${N(s.primeraLlamada.max)}. Prefijo herramientas+system leído EXACTO de caché en ${pre?.sesiones ?? 0} sesiones: ${N(pre?.tokensMin)}–${N(pre?.tokensMax)} tokens.`
  return [tabla(['lado', 'fuente', 'mediana', 'sesión más reciente'], filas), resumen, nota].join('\n\n')
}

function dinamica(m) {
  const d = m.dinamica
  const curva = tabla(['llamada n.º', 'sesiones que llegan', 'contexto p50', 'contexto p90'], Object.entries(d.curva).map(([k, e]) => [k, N(e.sesiones), K(e.p50), K(e.p90)]))
  const lon = tabla(['llamadas por sesión', 'sesiones', 'contexto medio', 'USD por llamada', 'USD por sesión'], Object.entries(d.porLongitud).map(([k, e]) => [k, N(e.sesiones), K(e.contextoMedio), U(e.usdPorLlamada), U(e.usdPorSesion)]))
  const tam = tabla(['tamaño del contexto', 'llamadas', 'USD por llamada (coste marginal)', 'salida media', 'USD total'], Object.entries(d.porTamano).sort((a, b) => parseInt(a[0]) - parseInt(b[0])).map(([k, e]) => [k, N(e.llamadas), U(e.usdPorLlamada), N(e.salidaMedia), U(e.usd)]))
  const c = d.compactaciones
  const comp = `Compactaciones: ${c.total} en ${c.sesiones} sesiones (${c.auto} automáticas, ${c.manual} manuales); antes ${K(c.preMedio)} → después ${K(c.postMedio)}; ${N(c.llamadasDespuesMedia)} llamadas de media tras cada una. Máximo de contexto por sesión: p50 ${K(d.maximoPorSesion.p50)}, máx ${K(d.maximoPorSesion.max)}.`
  return [curva, lon, tam, comp].join('\n\n')
}

function cache(m) {
  return tabla(['causa de reescritura del prefijo', 'veces', 'tokens reescritos', 'sobrecoste USD'], Object.entries(m.contexto.invalidaciones).sort((a, b) => b[1].usd - a[1].usd).map(([k, e]) => [k, N(e.veces), K(e.tokens), U(e.usd)]))
}

function mcp(m) {
  const s = m.mcp.servidores, n = m.muestra.sesionesAtribuidas
  return tabla(['servidor', 'herramientas diferidas', 'tokens/sesión hoy (nombres + instrucciones)', 'sesiones presente', 'sesiones con uso', 'invocaciones', 'definición media al cargar (chars)'], Object.entries(s).sort((a, b) => b[1].tokensPorSesion - a[1].tokensPorSesion).map(([k, e]) => [k, N(e.nombres), N(e.tokensPorSesion), `${N(e.sesionesPresente)}/${n}`, N(e.sesionesConUso), N(e.invocaciones), e.charsDefinicionMedia ? N(e.charsDefinicionMedia) : '—']))
}

function tareas(m) {
  return tabla(['salida (clase)', 'invocaciones', 'sesiones', 'tokens', 'media', 'p50', 'p90', 'USD', 'ahorro si ≤200', 'si ≤500', 'si ≤1000'], Object.entries(m.tareas).sort((a, b) => b[1].usd - a[1].usd).slice(0, 26).map(([k, e]) => [k, N(e.invocaciones), N(e.sesiones), K(e.tokens), N(e.media), N(e.p50), N(e.p90), U(e.usd), U(e.ahorroUsd[200]), U(e.ahorroUsd[500]), U(e.ahorroUsd[1000])]))
}

function calibracion(m) {
  const c = m.calibracion
  const filas = [['global (intervalos puros)', N(c.global.intervalos), c.global.ratio, `${c.global.p10}–${c.global.p90}`], ...Object.entries(c.familias).slice(0, 12).map(([k, e]) => [k, N(e.intervalos), e.ratio, `${e.p10}–${e.p90}`])]
  if (c.prefijoArnes) filas.unshift(['prefijo del arnés (exacto, lectura de caché)', N(c.prefijoArnes.sesiones), c.prefijoArnes.ratio, `${c.prefijoArnes.p10}–${c.prefijoArnes.p90}`])
  return tabla(['familia', 'muestras', 'caracteres por token de Claude', 'p10–p90'], filas)
}

function palancas(m) {
  const p = m.palancas
  return tabla(['palanca', 'USD/mes'], Object.entries(p.usdMes).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, U(v)])) + `\n\nBase: ${p.sesionesPorMes} sesiones/mes; un millón de tokens de suelo cuesta ${U(p.usdPorMillonDeTokensDeSueloYSesion)} por sesión (escritura + sus relecturas).`
}

export function tablas(m) {
  const mu = m.muestra
  const cab = `# Mapa de tokens — ventana ${m.desde.slice(0, 10)} → ${m.corte.slice(0, 16).replace('T', ' ')} UTC (${m.dias} días)\nMuestra: ${mu.sesionesLeidas} sesiones leídas (${mu.sesionesAtribuidas} atribuidas, ${mu.sesionesAnterioresAlDesde} empezadas antes del inicio, ${mu.sesionesSinLlamadas} sin llamadas, ${mu.sesionesEnWorktrees} en worktrees), ${mu.transcriptsDeSubagente} transcripts de subagente, ${mu.llamadasSinUso} llamadas sin uso descartadas; ${mu.trayectoriasFabrica} trayectorias de fábrica.`
  const secciones = [['Calibración', calibracion], ['Gasto por modelo y tipo de token', gastoModelo], ['Gasto por tipo de token', gastoTipo], ['Gasto por clase de tarea', gastoClase], ['Gasto por acción de cada llamada', gastoAccion], ['Evolución y modo', gastoTiempo], ['Proyección y conciliación', proyeccion], ['Qué llena el contexto', contexto], ['La salida del modelo, por partes', salidaModelo], ['Suelo real', suelo], ['Dinámica de sesión', dinamica], ['Caché de prefijo', cache], ['MCP hoy', mcp], ['Salidas que se repiten', tareas], ['Escenarios (contrafactuales sobre la secuencia real)', escenarios], ['Palancas en USD/mes (derivadas)', palancas]]
  return [cab, ...secciones.map(([t, f]) => `## ${t}\n\n${f(m)}`)].join('\n\n')
}
