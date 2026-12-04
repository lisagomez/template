/**
 * El detector de fórmulas en línea (L9) y del uso actual: encuentra en el código una cuenta de Meta hecha a mano —
 * ROAS, CTR, CPC, CPM, costo por resultado (o por venta, o por conversación), frecuencia— en vez de importada del
 * glosario. Es deliberadamente grueso: lo que encuentra se lee, y lo legítimo queda en `fuentes/uso-actual.json` como
 * descarte con su motivo, no como excepción escondida en el código.
 *
 * Dos formas:
 *   1. una cifra con nombre de métrica que se ASIGNA con una división o un máximo (`roas = a / b`, `ctr: x / y`,
 *      `frecuencia: … Math.max(…)`);
 *   2. una división entre dos campos de anuncios (`ingresos / gasto`, `clics / impresiones`, `gasto / resultados`).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const NOMBRE = /\b(roas|ctr|cpc|cpm|cpa|cpp|frecuencia|frequency|costo_?[Pp]or_?(?:[Rr]esultado|[Vv]enta|[Cc]lic|[Mm]il|[Cc]onversacion)\w*|costoReciente|costPer\w*|cost_per_\w+|metaMicros)\b\s*(?::|=(?!=))\s*(.*)$/
const CAMPO = '(?:ingresos|valor|gasto|spend|clics|clicks|impresiones|impressions|resultados|results|alcance|reach|compras|purchases|pedidos)'
const DIVISION = new RegExp(`\\b\\w*${CAMPO}\\w*!?\\)?\\s*\\/\\s*\\(?[\\w.]*${CAMPO}\\w*`, 'i')

/** Quita comentarios de línea y el contenido de cadenas para no detectar prosa. */
function codigo(linea) {
  const sinCadenas = linea.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""')
  const i = sinCadenas.indexOf('//')
  return (i >= 0 ? sinCadenas.slice(0, i) : sinCadenas).replace(/^\s*\*.*$/, '')
}

/** El valor asignado: hasta la primera coma, punto y coma o llave de cierre fuera de paréntesis. */
function valor(rhs) {
  let prof = 0
  for (let i = 0; i < rhs.length; i++) {
    const ch = rhs[i]
    if (ch === '(' || ch === '[') prof++
    else if (ch === ')' || ch === ']') prof--
    else if (prof <= 0 && (ch === ',' || ch === ';' || ch === '}')) return rhs.slice(0, i)
  }
  return rhs
}

/** Los hallazgos de una línea (vacío si no hay). */
export function hallazgos(linea) {
  const c = codigo(linea).replace(/\/>/g, '>')
  const out = []
  const m = NOMBRE.exec(c)
  const v = m ? valor(m[2]) : ''
  if (m && (/[^/]\/[^/*]/.test(` ${v} `) || /Math\.(max|min)\(/.test(v))) out.push(`«${m[1]}» calculada en línea`)
  if (DIVISION.test(c)) out.push(`división entre campos de anuncios: ${DIVISION.exec(c)[0].trim()}`)
  return out
}

function archivos(dir) {
  const out = []
  for (const n of readdirSync(dir)) {
    const r = join(dir, n)
    if (n === 'node_modules' || n === 'dist') continue
    if (statSync(r).isDirectory()) out.push(...archivos(r))
    else if (/\.(m?[jt]sx?)$/.test(n) && !n.endsWith('.d.ts')) out.push(r)
  }
  return out
}

/** Recorre directorios (o archivos) y devuelve cada hallazgo con archivo:línea relativo a `raiz`. */
export function detecta(raiz, rutas, leer = (r) => readFileSync(r, 'utf8')) {
  const out = []
  for (const ruta of rutas) {
    const abs = join(raiz, ruta)
    for (const a of statSync(abs).isDirectory() ? archivos(abs) : [abs]) {
      leer(a).split('\n').forEach((l, i) => {
        for (const h of hallazgos(l)) out.push({ archivo: relative(raiz, a), linea: i + 1, que: h, codigo: l.trim().slice(0, 160) })
      })
    }
  }
  return out
}
