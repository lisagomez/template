#!/usr/bin/env node
/**
 * Lo que sale del glosario sin que nadie lo escriba (L11): la capa MetricFlow de anuncios de Meta
 * (`capa/models/semantic/sem_meta.yml`) y el glosario legible para personas (`GLOSARIO.md`). Ambos se regeneran
 * de `dist/` (los datos de `src/entradas`); editarlos a mano no sirve: `--comprueba` (y `pruebas/l11-generado.ts`)
 * los compara con lo que el glosario produce hoy.
 *
 *   node tools/glosario-meta/scripts/genera.mjs               → reescribe los dos
 *   node tools/glosario-meta/scripts/genera.mjs --comprueba   → exit 1 si alguno no es lo que el glosario produce
 *
 * La cabeza de cada archivo lleva el banner del padrón («ALTO: ARTEFACTO AUTOGENERADO»): los dos están registrados en
 * `generados` de `.claude/gates.json` (CDC del 2026-12-13), y `verifica:generados` corre este `--comprueba`.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { GLOSARIO, DESCARTES, DIMENSIONES, CLASES, sql, formulaTexto } from '../dist/index.js'

const RAIZ = join(import.meta.dirname, '..')
const CABEZA = 'ALTO: ARTEFACTO AUTOGENERADO por tools/glosario-meta/scripts/genera.mjs desde src/entradas: no se edita, se regenera (L11).'

/** Columnas de `fct_insights_anuncio_dia` (los datos sintéticos con la forma de Insights). */
export const COLUMNAS_CAPA = ['spend', 'impressions', 'clicks', 'inline_link_clicks', 'outbound_clicks', 'landing_page_views', 'purchases', 'purchase_value', 'leads', 'messaging_conversations_started', 'thruplays']

const FUENTE = { meta: 'Meta for Developers', 'centro-de-ayuda': 'Centro de ayuda para empresas de Meta', otra: 'fuente' }

/** ¿Entra en la capa? Solo lo que MetricFlow puede agregar sin mentir, sobre columnas que la capa tiene. */
export function enCapa(e) {
  if (e.tipo !== 'metrica' || !e.formula) return 'es una regla, no una cifra'
  if (!/Insights/.test(e.api) || !['anuncios', 'mensajeria'].includes(e.area)) return 'no sale de Insights de anuncios (la capa sintética es de anuncios)'
  if (e.dependencias.tipoAccion === 'el del objetivo') return 'mezcla tipos de resultado entre campañas: la capa expone el costo por cada tipo'
  if (!['aditiva', 'razon-de-sumas'].includes(e.agregacion)) return `agregación ${e.agregacion}: MetricFlow la sumaría entre filas; se pide a Meta en el nivel`
  if (e.formula.variables.some((x) => x.agregacion !== 'suma')) return 'depende de una variable no aditiva'
  const falta = e.formula.variables.filter((x) => !COLUMNAS_CAPA.includes(x.nombre)).map((x) => x.nombre)
  if (falta.length) return `la capa sintética no trae ${falta.join(', ')}`
  return null
}

const q = (s) => JSON.stringify(s)

export function descripcion(e) {
  const d = e.definicion
  const partes = [`${e.nombre}. «${d.texto}» (${FUENTE[d.fuente]}: ${d.url}, consultado ${d.consultado}).`, `Clase: ${e.clase}.`]
  if (e.formula?.cita) partes.push(`Fórmula citada: «${e.formula.cita.texto}» (${e.formula.cita.url}).`)
  else if (e.formula?.derivacion) partes.push(`Derivación: ${e.formula.derivacion}`)
  partes.push(`Agregación: ${e.agregacion}: ${e.agregacionPorque}`)
  if (e.vigencia.estado !== 'vigente') partes.push(`Vigencia: ${e.vigencia.estado} desde ${e.vigencia.desde}${e.vigencia.reemplazo ? `; reemplazo: ${e.vigencia.reemplazo}` : ''}.`)
  return partes.join(' ')
}

export function capaYaml() {
  const dentro = GLOSARIO.filter((e) => enCapa(e) === null)
  const fuera = GLOSARIO.filter((e) => e.area === 'anuncios' && enCapa(e) !== null)
  const vars = [...new Set(dentro.flatMap((e) => e.formula.variables.map((x) => x.nombre)))]
  // La métrica base de cada variable: la entrada aditiva que ES esa variable, o una base con su nombre.
  const baseDe = new Map(vars.map((v) => [v, dentro.find((e) => e.agregacion === 'aditiva' && 'v' in e.formula.expr && e.formula.expr.v === v && e.id === v)?.id ?? v]))
  const ids = new Set(dentro.map((e) => e.id))
  const l = [`# ${CABEZA}`, '#', '# Capa semántica de anuncios de Meta sobre datos sintéticos. Cada métrica es una entrada del glosario: su', '# descripción lleva la cita de Meta (o su clase) y su regla de agregación. Fuera de la capa, con su motivo:']
  for (const e of fuera) l.push(`#   - ${e.id}: ${enCapa(e)}`)
  l.push('version: 2', '', 'semantic_models:', '  - name: insights_meta', '    description: "Insights de anuncios de Meta (sintéticos), una fila por anuncio y día."', "    model: ref('fct_insights_anuncio_dia')", '    defaults:', '      agg_time_dimension: fecha', '    entities:', '      - name: fila', '        type: primary', '        expr: fila_id', '      - name: campana', '        type: foreign', '        expr: campaign_id', '      - name: anuncio', '        type: foreign', '        expr: ad_id', '    dimensions:', '      - name: fecha', '        type: time', '        type_params:', '          time_granularity: day', '      - name: ventana_atribucion', '        type: categorical', '        expr: attribution_setting', '    measures:')
  for (const v of vars) l.push(`      - name: ${v}`, '        agg: sum')
  l.push('', '  - name: campanas', '    description: "Campañas (sintéticas): nombre, objetivo y el tipo de resultado que mide cada una."', "    model: ref('dim_campanas')", '    entities:', '      - name: campana', '        type: primary', '        expr: campaign_id', '    dimensions:', '      - name: campana_nombre', '        type: categorical', '        expr: campaign_name', '      - name: objetivo', '        type: categorical', '        expr: objective', '      - name: tipo_resultado', '        type: categorical', '        expr: result_type', '', 'metrics:')
  for (const v of vars) {
    if (ids.has(baseDe.get(v))) continue
    if (ids.has(v)) throw new Error(`la base «${v}» choca con una entrada que no es esa variable`)
    l.push(`  - name: ${v}`, `    label: ${q(`${v} (variable base)`)}`, `    description: ${q(`Variable base de la capa: la suma de ${v}. No es una entrada del glosario; la usan: ${dentro.filter((e) => e.formula.variables.some((x) => x.nombre === v)).map((e) => e.id).join(', ')}.`)}`, '    type: simple', '    type_params:', `      measure: ${v}`, `    meta: {dueno: "Glosario de Meta (tools/glosario-meta)", unidad: ""}`)
  }
  for (const e of dentro) {
    const comun = [`    label: ${q(e.nombre)}`, `    description: ${q(descripcion(e))}`]
    const meta = `    meta: {dueno: "Glosario de Meta (tools/glosario-meta)", unidad: ${q(e.unidad)}, clase: ${q(e.clase)}, agregacion: ${q(e.agregacion)}, fuente: ${q(e.definicion.url)}}`
    if (baseDe.get(e.id) === e.id && 'v' in e.formula.expr) l.push(`  - name: ${e.id}`, ...comun, '    type: simple', '    type_params:', `      measure: ${e.id}`, meta)
    else {
      const usadas = e.formula.variables.map((x) => baseDe.get(x.nombre))
      l.push(`  - name: ${e.id}`, ...comun, '    type: derived', '    type_params:', `      expr: ${sql(e.formula.expr, (v) => baseDe.get(v))}`, '      metrics:', ...[...new Set(usadas)].map((m) => `        - name: ${m}`), meta)
    }
  }
  return `${l.join('\n')}\n`
}

const tabla = (cab, filas) => [`| ${cab.join(' | ')} |`, `|${cab.map(() => '---').join('|')}|`, ...filas.map((f) => `| ${f.map((x) => String(x).replace(/\|/g, '\\|').replace(/\n/g, ' ')).join(' | ')} |`)].join('\n')
const AREAS = [['anuncios', 'Anuncios'], ['organico', 'Orgánico'], ['mensajeria', 'Mensajería'], ['medicion', 'Medición'], ['negocio', 'Negocio']]

export function legible() {
  const l = [`<!-- ${CABEZA} -->`, '', '# Glosario de fórmulas de Meta', '', 'Cada entrada dice qué es la cifra (la definición de Meta, citada con su URL y fecha), cómo se calcula (la fórmula que ejecuta `@tu-scope/glosario-meta`) y cómo se agrega entre filas. Las que no son de Meta lo dicen en su clase.', '', '## Entradas por área y clase', '']
  l.push(tabla(['Área', ...CLASES, 'total'], [...AREAS.map(([a, t]) => [t, ...CLASES.map((c) => GLOSARIO.filter((e) => e.area === a && e.clase === c).length), GLOSARIO.filter((e) => e.area === a).length]), ['**total**', ...CLASES.map((c) => GLOSARIO.filter((e) => e.clase === c).length), GLOSARIO.length]]), '')
  l.push('Agregación: **aditiva** se suma · **razón de sumas** se recalcula con las sumas, nunca se promedia · **no aditiva deduplicada** solo la da Meta en el nivel pedido · **semiaditiva** (foto) se suma entre cuentas y se toma la última en el tiempo · **razón sin componentes** la da Meta ya calculada y no se recombina · **estimada o modelada** se usa en su nivel · **máximo** es el pico entre filas · **no aplica**: una regla. *En desarrollo* (Meta: «in development») puede cambiar de definición: no se compara contra el pasado.', '')
  for (const [a, t] of AREAS) {
    const es = GLOSARIO.filter((e) => e.area === a)
    l.push(`## ${t} (${es.length})`, '', tabla(['id', 'Nombre', 'Fórmula', 'Unidad', 'Clase', 'Agregación', 'Vigencia'], es.map((e) => [`\`${e.id}\``, e.nombre, `\`${formulaTexto(e)}\``, e.unidad, e.clase, e.agregacion + (e.estimada ? ' (estimada)' : '') + (e.enDesarrollo ? ' (en desarrollo)' : ''), e.vigencia.estado + (e.vigencia.reemplazo ? ` → \`${e.vigencia.reemplazo}\`` : '')])), '')
    for (const e of es) {
      l.push(`### \`${e.id}\` · ${e.nombre}`, '', `> ${e.definicion.texto}`, '', `Fuente: ${FUENTE[e.definicion.fuente]}, <${e.definicion.url}> (consultado ${e.definicion.consultado}). Campo de Meta: ${e.campoMeta ? `\`${e.campoMeta}\`` : 'ninguno'} · ${e.api} · niveles: ${e.niveles.join(', ') || '—'}.`, '')
      if (e.formula) l.push(`- **Fórmula** (${e.unidad}): \`${formulaTexto(e)}\`${e.formula.cita ? ` — citada: «${e.formula.cita.texto}» <${e.formula.cita.url}>` : ''}${e.formula.derivacion ? ` — derivación: ${e.formula.derivacion}` : ''}`)
      else l.push(`- **Regla**: ${e.regla}`)
      l.push(`- **Agregación**: ${e.agregacion}${e.estimada ? ' (estimada por Meta)' : ''}${e.enDesarrollo ? ' (en desarrollo según Meta: no comparar contra el pasado)' : ''}. ${e.agregacionPorque}${e.agregacionCita ? ` Meta: «${e.agregacionCita.texto}» <${e.agregacionCita.url}>` : ''}`)
      const dep = e.dependencias
      const deps = [dep.ventanaAtribucion ? 'ventana de atribución' : null, dep.tipoAccion ? `tipo de acción: ${dep.tipoAccion}` : null, dep.desglose ? `desglose: ${dep.desglose}` : null, dep.umbralPrivacidad ? `privacidad: ${dep.umbralPrivacidad}` : null].filter(Boolean)
      if (deps.length) l.push(`- **Depende de**: ${deps.join(' · ')}`)
      l.push(`- **Vigencia**: ${e.vigencia.estado}${e.vigencia.versionApi ? ` (${e.vigencia.versionApi})` : ''}${e.vigencia.desde ? ` desde ${e.vigencia.desde}` : ''}${e.vigencia.reemplazo ? `; reemplazo \`${e.vigencia.reemplazo}\`` : ''}${e.vigencia.cita ? ` — «${e.vigencia.cita.texto}» <${e.vigencia.cita.url}>` : ''}`)
      if (e.trampas.length) l.push(`- **Trampas**: ${e.trampas.join(' · ')}`)
      if (e.notas) l.push(`- **Notas**: ${e.notas}`)
      l.push('')
    }
  }
  l.push(`## Dimensiones por componente del anuncio (${DIMENSIONES.length})`, '', 'No son cifras: son los ejes por los que Meta desglosa las métricas de arriba por título, texto, imagen, video, botón, URL, formato o tarjeta de carrusel. `revisaConsulta` dice antes de pedirla si una consulta choca con la página de desgloses de Meta. Comparar componentes es correlacional: Meta reparte cada uno a quien predice que responderá.', '',
    tabla(['Desglose', 'Componente', 'Métricas que Meta admite', 'Se combina', 'No disponible en'], DIMENSIONES.map((d) => [`\`${d.id}\``, d.nombre, d.metricas ? d.metricas.map((m) => `\`${m}\``).join(', ') : 'sin límite publicado', d.combinable ? 'sí (tabla de Meta)' : 'no: se pide sola', d.sinNivel.join(', ') || '—'])), '')
  for (const d of DIMENSIONES) {
    l.push(`### \`${d.id}\` · ${d.nombre}`, '', `> ${d.definicion.texto}`, '', `Fuente: ${FUENTE[d.definicion.fuente]}, <${d.definicion.url}> (consultado ${d.definicion.consultado}).`, '')
    if (d.metricasCita) l.push(`- **Métricas**: ${d.metricas.join(', ')} — «${d.metricasCita.texto}»`)
    l.push(`- **Combinaciones**: ${d.combinable ? 'aparece en la tabla de combinaciones de Meta' : 'no aparece en la tabla de combinaciones de Meta'} — «${d.combinableCita.texto}»`)
    if (d.sinNivelCita) l.push(`- **No disponible en**: ${d.sinNivel.join(', ')} — «${d.sinNivelCita.texto}»`)
    l.push(`- **Notas**: ${d.notas}`, '')
  }
  l.push(`## Descartes (${DESCARTES.length})`, '', 'Lo que se leyó y no entró, con su motivo (la fusión no tira nada en silencio).', '', tabla(['Ficha', 'Motivo'], DESCARTES.map((d) => [`\`${d.ficha}\``, d.motivo])), '')
  return `${l.join('\n')}\n`
}

const SALIDAS = { 'capa/models/semantic/sem_meta.yml': capaYaml, 'GLOSARIO.md': legible }

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  const comprueba = process.argv.includes('--comprueba')
  let malos = 0
  for (const [ruta, f] of Object.entries(SALIDAS)) {
    const abs = join(RAIZ, ruta)
    const nuevo = f()
    if (comprueba) {
      const igual = existsSync(abs) && readFileSync(abs, 'utf8') === nuevo
      if (!igual) malos++
      console.log(`${igual ? '✓' : '✗'} ${ruta} ${igual ? '= lo que genera el glosario' : 'NO es lo que genera el glosario (¿editado a mano o sin regenerar?)'}`)
    } else {
      writeFileSync(abs, nuevo)
      console.log(`▸ ${ruta} (${nuevo.split('\n').length} líneas)`)
    }
  }
  process.exit(malos ? 1 : 0)
}
