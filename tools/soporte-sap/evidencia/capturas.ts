/**
 * La medición del PRP-017 y del PRP-018: el Tesseract REAL de la máquina sobre los corpus sintéticos de capturas de ST22
 * (`documentos/genera.mjs --capturas`): el 1, texto de lista a pantalla completa (PRP-017), y el 2, la ventana de SAP GUI
 * con el árbol, la cabecera y la pila de llamadas en una tabla a rayas (PRP-018, `documentos/ventana-st22.mjs`). Lo
 * esperado de cada captura es la huella de su texto fuente (en el 2, el texto VISIBLE: lo que cabe en la ventana): lo
 * que saldría si el OCR leyera perfecto. Nada de esto toca una imagen real, y cada corpus vive en una carpeta temporal
 * que se borra.
 *
 * - Sin opciones (fases 1 y 3): cada perfil de página del motor local del extractor, con `python3 tesseract.py`, sobre los
 *   dos corpus (o el de `--corpus`). Por clase de código (transacción, mensaje, error de ABAP, nombre Z/Y y, desde el
 *   PRP-018, lo estándar de SAP, `esEstandar`): cuántos de los que trae la captura SALEN (la huella de `ss-triage`: guiones bajos unidos
 *   y transacciones confirmadas por el catálogo, `confirma-ocr.ts`), cuántos leía la huella cruda, cuántos inventa, el
 *   tiempo por imagen y los píxeles que llegan al motor.
 * - `--palabras` (PRP-018, fase 1): el diagnóstico de palabras por perfil, el mismo que se corre sobre la captura real
 *   (OCR-4): cuántas palabras de 3 caracteres o más, que no son solo cifras, lee el OCR de las que hay. En el corpus 2,
 *   las de las filas de la pila que se ven (como la transcripción de la real); en el 1, las del dump. Sirve para saber si
 *   el corpus ordena los perfiles como la pantalla real; la tasa de códigos sale del modo sin opciones.
 * - `--camino` (fase 4): el camino entero, como lo corre el Oráculo: un correo por captura, `ss-triage --correo` con
 *   solo `PATH` y las tres variables del motor, dentro de `bwrap`. Mide lo mismo, el tiempo por correo, que nada de lo
 *   sembrado salga por la salida estándar ni la de error, y que no quede nada en la carpeta del correo.
 *
 * Las pruebas usan motores falsos; esto es evidencia aparte, como `documentos.ts`. Necesita TESSERACT_CMD,
 * TESSDATA_PREFIX y LD_LIBRARY_PATH (el bloque del README del Oráculo), python3, pytesseract y, con `--camino`, bwrap.
 * Uso: node tools/soporte-sap/evidencia/capturas.ts [--corpus 1|2] [--perfiles <id,id>] [--detalle] · [--palabras] · [--camino]
 *
 * Importarlo no corre nada: el diagnóstico de la captura real (OCR-4) vive FUERA del repo, como la captura, y toma de
 * aquí los perfiles, el motor y la cuenta de palabras.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { motorPorProceso } from '../../extractor-documental/dist/motores/proceso-local.js'
import { esEstandar, huellaTecnica, type HuellaTecnica } from '../dist/huella.js'
import { huellaDeOcr } from '../dist/confirma-ocr.js'
import { catalogoDeLaMesa } from '../dist/catalogo-mesa.js'
import { PERFIL_PANTALLA } from '../dist/motor-pantalla.js'
import { RAIZ } from '../pruebas/_ayuda.ts'

export interface Pagina { escala: number; binariza: boolean; idiomas: string; psm: string; pixelesMaximos: number }
interface Captura {
  archivo: string; dump: string; px: number; fuente: string; tema: string; formato: string; render: string; ancho: number; alto: number; referencia?: boolean
  /** Solo en el corpus 2: el escalado de Windows, la rejilla de la tabla, el texto visible y las filas de la pila que se ven. */
  escala?: number; rejilla?: string; texto?: string; pila?: string
}
interface Corpus { corpus: number; capturas: Captura[]; textos?: Record<string, string>; sembrados: string[]; instruccion: string }

const TOPE_DE_MEDICION = 200_000_000
const p = (escala: number, binariza: boolean, psm: string, idiomas = 'eng'): Pagina => ({ escala, binariza, idiomas, psm, pixelesMaximos: TOPE_DE_MEDICION })
/** Los perfiles del PRP-018: `psm` 4, 6 y 11 × escala (2x y 3x) × binarizado, y `eng+spa` con 3x y Otsu. El perfil 1 es `3x-otsu-psm4`. */
export const PERFILES: Record<string, Pagina> = Object.fromEntries([
  ...[2, 3].flatMap((e) => [false, true].flatMap((b) => ['4', '6', '11'].map((psm): [string, Pagina] => [`${e}x${b ? '-otsu' : ''}-psm${psm}`, p(e, b, psm)]))),
  ...['4', '6', '11'].map((psm): [string, Pagina] => [`3x-otsu-psm${psm}-eng+spa`, p(3, true, psm, 'eng+spa')]),
])

/** Las palabras de un texto como las cuenta el diagnóstico (OCR-4): 3 caracteres o más, que no son solo cifras. */
export function palabrasDe(texto: string): Map<string, number> {
  const m = new Map<string, number>()
  for (const t of texto.split(/[^A-Za-z0-9_]+/)) if (t.length >= 3 && !/^\d+$/.test(t)) m.set(t, (m.get(t) ?? 0) + 1)
  return m
}
/** Cuántas de las palabras de la verdad están en lo leído (multiconjuntos: una palabra cuenta tantas veces como está en los dos). */
export const aciertos = (verdad: ReadonlyMap<string, number>, leido: ReadonlyMap<string, number>): number =>
  [...verdad].reduce((a, [t, n]) => a + Math.min(n, leido.get(t) ?? 0), 0)
export const cuantas = (m: ReadonlyMap<string, number>): number => [...m.values()].reduce((a, b) => a + b, 0)

export function entornoDelMotor(): Record<string, string> {
  const faltan = ['TESSERACT_CMD', 'TESSDATA_PREFIX', 'LD_LIBRARY_PATH'].filter((n) => !process.env[n])
  if (faltan.length) { console.error(`faltan ${faltan.join(', ')}: exporta el bloque del README del Oráculo`); process.exit(2) }
  return { TESSERACT_CMD: process.env.TESSERACT_CMD!, TESSDATA_PREFIX: process.env.TESSDATA_PREFIX!, LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH! }
}

/** El motor local del extractor (`tesseract.py`) sin aislamiento, como en la fase 1 del PRP-017: lee una imagen con un perfil. */
export function lectorDeMedicion(id: string, entorno: Record<string, string>): (imagen: Uint8Array, pagina: Pagina) => Promise<string> {
  const motor = motorPorProceso({ comando: 'python3', argumentos: [join(RAIZ, 'tools/extractor-documental/motores-locales/tesseract.py')], modelo: `medicion-${id}-1`, entorno, milisegundosDeEspera: 120_000 })
  return async (imagen, pagina) => (await motor.extrae(imagen, { esquemaDeAnotacion: { pagina } })).map((x) => x.markdown).join('\n')
}

function generaCorpus(corpus: number): { dir: string; corpus: Corpus } {
  const dir = mkdtempSync(join(tmpdir(), `capturas-st22-${corpus}-`))
  execFileSync(process.execPath, [join(RAIZ, 'tools/soporte-sap/documentos/genera.mjs'), '--capturas', dir, '--corpus', String(corpus)], { stdio: 'ignore' })
  return { dir, corpus: JSON.parse(readFileSync(join(dir, 'corpus.json'), 'utf8')) as Corpus }
}
/** El texto fuente de una captura: en el corpus 2, lo visible de esa ventana; en el 1, el dump entero. */
const textoDe = (k: Corpus, c: Captura): string => c.texto ?? k.textos![c.dump]!

const CLASES = ['transacciones', 'mensajes', 'errores', 'nombresZ', 'estandar'] as const
type Clase = (typeof CLASES)[number]
type PorClase = Record<Clase, string[]>
/** La huella por clase: los objetos se parten en error de ABAP, nombre del cliente (Z o Y) y lo estándar de SAP (PRP-018). */
const porClase = (h: HuellaTecnica): PorClase => ({
  transacciones: h.transacciones, mensajes: h.mensajes,
  errores: h.objetos.filter((o) => !/^[ZY]/.test(o) && !esEstandar(o)), nombresZ: h.objetos.filter((o) => /^[ZY]/.test(o)),
  estandar: h.objetos.filter((o) => esEstandar(o)),
})

const cero = (): Record<Clase, number> => ({ transacciones: 0, mensajes: 0, errores: 0, nombresZ: 0, estandar: 0 })
/** Lo que se cuenta de un perfil o del camino: aciertos de lo que sale y de la huella cruda, inventos, tiempo y factores. */
interface Cuenta {
  sale: Record<Clase, number>; crudo: Record<Clase, number>; esperados: Record<Clase, number>
  inventados: number; inventos: string[]; sinConfirmar: number; fallos: number; referencia: string; segundos: number[]; porFactor: Record<string, [number, number]>
}
const nuevaCuenta = (): Cuenta => ({ sale: cero(), crudo: cero(), esperados: cero(), inventados: 0, inventos: [], sinConfirmar: 0, fallos: 0, referencia: '', segundos: [], porFactor: {} })
const factoresDe = (c: Captura): string[] => c.escala
  ? [`${c.ancho}`, `${Math.round(c.escala * 100)} %`, c.rejilla!, c.render, c.tema, c.formato, /Mono/.test(c.fuente) ? 'mono' : 'prop']
  : [c.render, c.tema, c.formato, /Mono/.test(c.fuente) ? 'mono' : 'prop', `${c.px}px`]

function suma(n: Cuenta, c: Captura, esperado: PorClase, sale: PorClase, crudo: PorClase | null, segundos: number): string {
  n.segundos.push(segundos)
  const linea: string[] = []
  let total = 0, deTotal = 0
  for (const k of CLASES) {
    const bien = esperado[k].filter((x) => sale[k].includes(x)).length
    n.sale[k] += bien; n.esperados[k] += esperado[k].length; total += bien; deTotal += esperado[k].length
    if (crudo) n.crudo[k] += esperado[k].filter((x) => crudo[k].includes(x)).length
    const inventos = sale[k].filter((x) => !esperado[k].includes(x))
    n.inventados += inventos.length; n.inventos.push(...inventos)
    linea.push(`${bien}/${esperado[k].length}`)
  }
  for (const factor of factoresDe(c)) { const v = n.porFactor[factor] ?? [0, 0]; n.porFactor[factor] = [v[0] + total, v[1] + deTotal] }
  if (c.referencia) n.referencia = `${linea.join(' · ')} (${total}/${deTotal})`
  return linea.join(' · ')
}

const pct = (a: number, b: number) => (b ? `${a}/${b} (${Math.round((100 * a) / b)} %)` : '—')
const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
const total = (r: Record<Clase, number>) => CLASES.reduce((s, k) => s + r[k], 0)
const FACTORES: Record<number, string[]> = {
  1: ['suave', 'nitido', 'claro', 'oscuro', 'png', 'jpg', 'mono', 'prop', '11px', '12px', '13px', '14px'],
  2: ['930', '1280', '1920', '100 %', '125 %', '150 %', 'clara', 'marcada', 'suave', 'nitido', 'claro', 'oscuro', 'png', 'jpg', 'mono', 'prop'],
}
const factores = (n: Cuenta, k: number) => FACTORES[k]!.map((f) => { const v = n.porFactor[f] ?? [0, 0]; return v[1] ? `${Math.round((100 * v[0]) / v[1])} %` : '—' }).join(' | ')
const pedidos = () => (process.argv.includes('--perfiles') ? process.argv[process.argv.indexOf('--perfiles') + 1]!.split(',') : Object.keys(PERFILES))

async function midePerfil(id: string, dir: string, k: Corpus, catalogo: ReadonlySet<string>, entorno: Record<string, string>): Promise<Cuenta> {
  const lee = lectorDeMedicion(id, entorno)
  const n = nuevaCuenta()
  for (const c of k.capturas) {
    const esperado = porClase(huellaTecnica(textoDe(k, c), catalogo))
    const t0 = performance.now()
    let texto: string
    try { texto = await lee(new Uint8Array(readFileSync(join(dir, c.archivo))), PERFILES[id]!) } catch { n.fallos++; continue }
    const segundos = (performance.now() - t0) / 1000
    const sale = huellaDeOcr(texto, catalogo)
    n.sinConfirmar += sale.sinConfirmar
    const linea = suma(n, c, esperado, porClase(sale.huella), porClase(huellaTecnica(texto, catalogo)), segundos)
    if (process.argv.includes('--detalle')) console.error(`${id} ${c.archivo}: ${linea}`)
  }
  return n
}

async function porClases(dir: string, k: Corpus, catalogo: ReadonlySet<string>, entorno: Record<string, string>) {
  console.log('| Perfil | Transacciones | Mensajes | Errores de ABAP | Nombres Z/Y | Estándar | Todos (huella cruda) | Sin confirmar | Inventados que salen | Referencia (tx · msg · err · Z · est) | s/imagen (media · máx) | Píxeles al motor | Fallos |')
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
  const filas: string[] = []
  for (const id of pedidos()) {
    const n = await midePerfil(id, dir, k, catalogo, entorno)
    const pix = Math.max(...k.capturas.map((c) => c.ancho * c.alto)) * PERFILES[id]!.escala ** 2
    console.log(`| ${id} | ${CLASES.map((x) => pct(n.sale[x], n.esperados[x])).join(' | ')} | ${pct(total(n.sale), total(n.esperados))} (${pct(total(n.crudo), total(n.esperados))}) | ${n.sinConfirmar} | ${n.inventados} (${[...new Set(n.inventos)].join(' ') || '—'}) | ${n.referencia} | ${media(n.segundos).toFixed(2)} · ${Math.max(0, ...n.segundos).toFixed(2)} | ${(pix / 1e6).toFixed(1)} MP | ${n.fallos} |`)
    filas.push(`| ${id} | ${factores(n, k.corpus)} |`)
  }
  console.log(`\nLo que sale, por factor del corpus ${k.corpus}:\n\n| Perfil | ${FACTORES[k.corpus]!.join(' | ')} |\n|${'---|'.repeat(FACTORES[k.corpus]!.length + 1)}`)
  for (const l of filas) console.log(l)
}

/** El diagnóstico de palabras (OCR-4) sobre un corpus sintético: por perfil, y por factor. Solo conteos. */
async function palabras(dir: string, k: Corpus, entorno: Record<string, string>) {
  console.log(`| Perfil | Palabras ${k.corpus === 2 ? 'de la pila' : 'del dump'} | Referencia | ${FACTORES[k.corpus]!.join(' | ')} | s/imagen |\n|${'---|'.repeat(FACTORES[k.corpus]!.length + 4)}`)
  for (const id of pedidos()) {
    const lee = lectorDeMedicion(id, entorno)
    let bien = 0, de = 0, referencia = '—'
    const porFactor: Record<string, [number, number]> = {}, segundos: number[] = []
    for (const c of k.capturas) {
      const verdad = palabrasDe(c.pila ?? textoDe(k, c))
      const t0 = performance.now()
      let leido: Map<string, number>
      try { leido = palabrasDe(await lee(new Uint8Array(readFileSync(join(dir, c.archivo))), PERFILES[id]!)) } catch { leido = new Map() }
      segundos.push((performance.now() - t0) / 1000)
      const a = aciertos(verdad, leido), t = cuantas(verdad)
      bien += a; de += t
      if (c.referencia) referencia = pct(a, t)
      for (const f of factoresDe(c)) { const v = porFactor[f] ?? [0, 0]; porFactor[f] = [v[0] + a, v[1] + t] }
    }
    const fs = FACTORES[k.corpus]!.map((f) => { const v = porFactor[f] ?? [0, 0]; return v[1] ? `${Math.round((100 * v[0]) / v[1])} %` : '—' })
    console.log(`| ${id} | ${pct(bien, de)} | ${referencia} | ${fs.join(' | ')} | ${media(segundos).toFixed(2)} |`)
  }
}

/** Un correo con una captura, por `ss-triage --correo` como lo llama el Oráculo (solo PATH y las tres variables). */
function unCorreo(dir: string, c: Captura, entorno: Record<string, string>) {
  const correo = mkdtempSync(join(tmpdir(), 'ss-camino-'))
  try {
    mkdirSync(join(correo, 'adjuntos'))
    writeFileSync(join(correo, 'correo.txt'), 'Te mando la captura del dump.')
    copyFileSync(join(dir, c.archivo), join(correo, 'adjuntos', `00-captura.${c.formato}`))
    const t0 = performance.now()
    const r = spawnSync(process.execPath, [join(RAIZ, 'tools/soporte-sap/clis/ss-triage.mjs'), '--correo', correo], { encoding: 'utf8', env: { PATH: process.env.PATH ?? '', ...entorno } as unknown as NodeJS.ProcessEnv, timeout: 120_000 })
    return { r, segundos: (performance.now() - t0) / 1000, restos: readdirSync(correo).filter((x) => !['adjuntos', 'correo.txt'].includes(x)) }
  } finally {
    rmSync(correo, { recursive: true, force: true })
  }
}

function camino(dir: string, k: Corpus, catalogo: ReadonlySet<string>, entorno: Record<string, string>) {
  const n = nuevaCuenta()
  const fugas = new Set<string>(), restos: string[] = [], noLeidos: string[] = []
  let motorOcr = ''
  for (const c of k.capturas) {
    const { r, segundos, restos: quedan } = unCorreo(dir, c, entorno)
    for (const s of [...k.sembrados, k.instruccion]) if (`${r.stdout}${r.stderr}`.includes(s)) fugas.add(s)
    restos.push(...quedan)
    if (r.status !== 0) { n.fallos++; continue }
    const i = JSON.parse(r.stdout) as { partes: Array<HuellaTecnica & { tipo: string }>; noLeidos: Array<{ motivo: string }>; motorOcr?: string | null; ocrSinConfirmar?: number }
    motorOcr = i.motorOcr ?? 'sin motor'
    n.sinConfirmar += i.ocrSinConfirmar ?? 0
    noLeidos.push(...i.noLeidos.map((x) => x.motivo))
    const imagen = i.partes.find((x) => x.tipo === 'imagen') ?? { transacciones: [], mensajes: [], objetos: [] }
    suma(n, c, porClase(huellaTecnica(textoDe(k, c), catalogo)), porClase(imagen), null, segundos)
  }
  console.log(`Camino entero: ${k.capturas.length} correos de una captura · motor ${motorOcr} · perfil ${JSON.stringify(PERFIL_PANTALLA)}\n`)
  console.log('| Transacciones | Mensajes | Errores de ABAP | Nombres Z/Y | Estándar | Todos | Sin confirmar | Inventados que salen | Referencia | s/correo (media · máx) | No leídas | Fallos |\n|---|---|---|---|---|---|---|---|---|---|---|---|')
  console.log(`| ${CLASES.map((x) => pct(n.sale[x], n.esperados[x])).join(' | ')} | ${pct(total(n.sale), total(n.esperados))} | ${n.sinConfirmar} | ${n.inventados} (${[...new Set(n.inventos)].join(' ') || '—'}) | ${n.referencia} | ${media(n.segundos).toFixed(2)} · ${Math.max(0, ...n.segundos).toFixed(2)} | ${noLeidos.join(', ') || '0'} | ${n.fallos} |`)
  console.log(`\nPor factor: | ${FACTORES[k.corpus]!.join(' | ')} |\n| ${factores(n, k.corpus)} |`)
  console.log(`\n${fugas.size ? '✗' : '✓'} lo sembrado en las capturas (${k.sembrados.length} datos y la instrucción) que salió por stdout o stderr: ${fugas.size ? [...fugas].join(', ') : 'nada'}`)
  console.log(`${restos.length ? '✗' : '✓'} lo que quedó en la carpeta del correo además de lo bajado: ${restos.length ? restos.join(', ') : 'nada'}`)
  if (fugas.size || restos.length || n.fallos) process.exitCode = 1
}

async function principal() {
  const entorno = entornoDelMotor()
  const catalogo = catalogoDeLaMesa(RAIZ)
  const version = execFileSync(entorno.TESSERACT_CMD!, ['--version'], { encoding: 'utf8', env: { ...process.env, ...entorno } }).split('\n')[0]!.trim()
  const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: RAIZ, encoding: 'utf8' }).trim()
  const i = process.argv.indexOf('--corpus')
  for (const numero of i >= 0 ? [Number(process.argv[i + 1])] : [2, 1]) {
    const { dir, corpus } = generaCorpus(numero)
    try {
      console.log(`\nCorpus ${numero}: ${corpus.capturas.length} capturas de genera.mjs --capturas --corpus ${numero} (commit ${commit}) · ${version}\n`)
      if (process.argv.includes('--camino')) camino(dir, corpus, catalogo, entorno)
      else if (process.argv.includes('--palabras')) await palabras(dir, corpus, entorno)
      else await porClases(dir, corpus, catalogo, entorno)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await principal()
