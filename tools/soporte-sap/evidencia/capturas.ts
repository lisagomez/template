/**
 * La medición del PRP-017: el Tesseract REAL de la máquina sobre el corpus sintético de capturas de ST22
 * (`documentos/genera.mjs --capturas`). Lo esperado de cada captura es la huella de su texto fuente: lo que saldría si el
 * OCR leyera perfecto. Nada de esto toca una imagen real, y el corpus vive en una carpeta temporal que se borra.
 *
 * - Sin opciones (fase 1): cada perfil de página del motor local del extractor, con `python3 tesseract.py`. Por clase de
 *   código (transacción, mensaje, error de ABAP, nombre Z/Y): cuántos de los que trae la captura SALEN (la huella de
 *   `ss-triage`: guiones bajos unidos y transacciones confirmadas por el catálogo, `confirma-ocr.ts`), cuántos leía la
 *   huella cruda, cuántos inventa, el tiempo por imagen y los píxeles que llegan al motor.
 * - `--camino` (fase 4): el camino entero, como lo corre el Oráculo: un correo por captura, `ss-triage --correo` con
 *   solo `PATH` y las tres variables del motor, dentro de `bwrap`. Mide lo mismo, el tiempo por correo, que nada de lo
 *   sembrado salga por la salida estándar ni la de error, y que no quede nada en la carpeta del correo.
 *
 * Las pruebas usan motores falsos; esto es evidencia aparte, como `documentos.ts`. Necesita TESSERACT_CMD,
 * TESSDATA_PREFIX y LD_LIBRARY_PATH (el bloque del README del Oráculo), python3, pytesseract y, con `--camino`, bwrap.
 * Uso: node tools/soporte-sap/evidencia/capturas.ts [--perfiles <id,id>] [--detalle] · [--camino]
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { motorPorProceso } from '../../extractor-documental/dist/motores/proceso-local.js'
import { huellaTecnica, type HuellaTecnica } from '../dist/huella.js'
import { huellaDeOcr } from '../dist/confirma-ocr.js'
import { catalogoDeLaMesa } from '../dist/catalogo-mesa.js'
import { PERFIL_PANTALLA } from '../dist/motor-pantalla.js'
import { RAIZ } from '../pruebas/_ayuda.ts'

interface Pagina { escala: number; binariza: boolean; idiomas: string; psm: string; pixelesMaximos: number }
interface Captura { archivo: string; dump: string; px: number; fuente: string; tema: string; formato: string; render: string; ancho: number; alto: number; referencia?: boolean }
interface Corpus { capturas: Captura[]; textos: Record<string, string>; sembrados: string[]; instruccion: string }

const TOPE_DE_MEDICION = 200_000_000
const p = (escala: number, binariza: boolean, psm = '6', idiomas = 'eng'): Pagina => ({ escala, binariza, idiomas, psm, pixelesMaximos: TOPE_DE_MEDICION })
export const PERFILES: Record<string, Pagina> = {
  '1x': p(1, false), '1x-psm4': p(1, false, '4'), '2x': p(2, false), '2x-psm4': p(2, false, '4'), '2x-otsu': p(2, true), '2x-otsu-psm4': p(2, true, '4'),
  '3x': p(3, false), '3x-psm4': p(3, false, '4'), '3x-otsu': p(3, true), '3x-otsu-psm4': p(3, true, '4'),
  '3x-otsu-eng+spa': p(3, true, '6', 'eng+spa'), '4x-otsu-psm4': p(4, true, '4'),
}

const CLASES = ['transacciones', 'mensajes', 'errores', 'nombresZ'] as const
type Clase = (typeof CLASES)[number]
type PorClase = Record<Clase, string[]>
/** La huella por clase: los objetos se parten en error de ABAP y nombre del cliente (Z o Y). */
const porClase = (h: HuellaTecnica): PorClase => ({
  transacciones: h.transacciones, mensajes: h.mensajes,
  errores: h.objetos.filter((o) => !/^[ZY]/.test(o)), nombresZ: h.objetos.filter((o) => /^[ZY]/.test(o)),
})

function entornoDelMotor(): Record<string, string> {
  const faltan = ['TESSERACT_CMD', 'TESSDATA_PREFIX', 'LD_LIBRARY_PATH'].filter((n) => !process.env[n])
  if (faltan.length) { console.error(`faltan ${faltan.join(', ')}: exporta el bloque del README del Oráculo`); process.exit(2) }
  return { TESSERACT_CMD: process.env.TESSERACT_CMD!, TESSDATA_PREFIX: process.env.TESSDATA_PREFIX!, LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH! }
}

function generaCorpus(): { dir: string; corpus: Corpus } {
  const dir = mkdtempSync(join(tmpdir(), 'capturas-st22-'))
  execFileSync(process.execPath, [join(RAIZ, 'tools/soporte-sap/documentos/genera.mjs'), '--capturas', dir], { stdio: 'ignore' })
  return { dir, corpus: JSON.parse(readFileSync(join(dir, 'corpus.json'), 'utf8')) as Corpus }
}

const cero = (): Record<Clase, number> => ({ transacciones: 0, mensajes: 0, errores: 0, nombresZ: 0 })
/** Lo que se cuenta de un perfil o del camino: aciertos de lo que sale y de la huella cruda, inventos, tiempo y factores. */
interface Cuenta {
  sale: Record<Clase, number>; crudo: Record<Clase, number>; esperados: Record<Clase, number>
  inventados: number; inventos: string[]; sinConfirmar: number; fallos: number; referencia: string; segundos: number[]; porFactor: Record<string, [number, number]>
}
const nuevaCuenta = (): Cuenta => ({ sale: cero(), crudo: cero(), esperados: cero(), inventados: 0, inventos: [], sinConfirmar: 0, fallos: 0, referencia: '', segundos: [], porFactor: {} })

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
  for (const factor of [c.render, c.tema, c.formato, /Mono/.test(c.fuente) ? 'mono' : 'prop', `${c.px}px`]) {
    const v = n.porFactor[factor] ?? [0, 0]; n.porFactor[factor] = [v[0] + total, v[1] + deTotal]
  }
  if (c.referencia) n.referencia = `${linea.join(' · ')} (${total}/${deTotal})`
  return linea.join(' · ')
}

const pct = (a: number, b: number) => (b ? `${a}/${b} (${Math.round((100 * a) / b)} %)` : '—')
const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
const total = (r: Record<Clase, number>) => CLASES.reduce((s, k) => s + r[k], 0)
const FACTORES = ['suave', 'nitido', 'claro', 'oscuro', 'png', 'jpg', 'mono', 'prop', '11px', '12px', '13px', '14px']
const factores = (n: Cuenta) => FACTORES.map((k) => { const v = n.porFactor[k] ?? [0, 0]; return v[1] ? `${Math.round((100 * v[0]) / v[1])} %` : '—' }).join(' | ')

async function midePerfil(id: string, pagina: Pagina, dir: string, corpus: Corpus, catalogo: ReadonlySet<string>, entorno: Record<string, string>): Promise<Cuenta> {
  const motor = motorPorProceso({ comando: 'python3', argumentos: [join(RAIZ, 'tools/extractor-documental/motores-locales/tesseract.py')], modelo: `medicion-${id}-1`, entorno, milisegundosDeEspera: 120_000 })
  const n = nuevaCuenta()
  for (const c of corpus.capturas) {
    const esperado = porClase(huellaTecnica(corpus.textos[c.dump]!, catalogo))
    const t0 = performance.now()
    let texto: string
    try { texto = (await motor.extrae(new Uint8Array(readFileSync(join(dir, c.archivo))), { esquemaDeAnotacion: { pagina } })).map((x) => x.markdown).join('\n') } catch { n.fallos++; continue }
    const segundos = (performance.now() - t0) / 1000
    const sale = huellaDeOcr(texto, catalogo)
    n.sinConfirmar += sale.sinConfirmar
    const linea = suma(n, c, esperado, porClase(sale.huella), porClase(huellaTecnica(texto, catalogo)), segundos)
    if (process.argv.includes('--detalle')) console.error(`${id} ${c.archivo}: ${linea}`)
  }
  return n
}

async function fase1(dir: string, corpus: Corpus, catalogo: ReadonlySet<string>, entorno: Record<string, string>) {
  const pedidos = process.argv.includes('--perfiles') ? process.argv[process.argv.indexOf('--perfiles') + 1]!.split(',') : Object.keys(PERFILES)
  console.log('| Perfil | Transacciones | Mensajes | Errores de ABAP | Nombres Z/Y | Todos (huella cruda) | Sin confirmar | Inventados que salen | Referencia (tx · msg · err · Z) | s/imagen (media · máx) | Píxeles al motor | Fallos |')
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|')
  const filas: string[] = []
  for (const id of pedidos) {
    const n = await midePerfil(id, PERFILES[id]!, dir, corpus, catalogo, entorno)
    const pix = Math.max(...corpus.capturas.map((c) => c.ancho * c.alto)) * PERFILES[id]!.escala ** 2
    console.log(`| ${id} | ${CLASES.map((k) => pct(n.sale[k], n.esperados[k])).join(' | ')} | ${pct(total(n.sale), total(n.esperados))} (${pct(total(n.crudo), total(n.esperados))}) | ${n.sinConfirmar} | ${n.inventados} (${[...new Set(n.inventos)].join(' ') || '—'}) | ${n.referencia} | ${media(n.segundos).toFixed(2)} · ${Math.max(0, ...n.segundos).toFixed(2)} | ${(pix / 1e6).toFixed(1)} MP | ${n.fallos} |`)
    filas.push(`| ${id} | ${factores(n)} |`)
  }
  console.log(`\nLo que sale, por factor del corpus:\n\n| Perfil | ${FACTORES.join(' | ')} |\n|${'---|'.repeat(FACTORES.length + 1)}`)
  for (const l of filas) console.log(l)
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

function camino(dir: string, corpus: Corpus, catalogo: ReadonlySet<string>, entorno: Record<string, string>) {
  const n = nuevaCuenta()
  const fugas = new Set<string>(), restos: string[] = [], noLeidos: string[] = []
  let motorOcr = ''
  for (const c of corpus.capturas) {
    const { r, segundos, restos: quedan } = unCorreo(dir, c, entorno)
    for (const s of [...corpus.sembrados, corpus.instruccion]) if (`${r.stdout}${r.stderr}`.includes(s)) fugas.add(s)
    restos.push(...quedan)
    if (r.status !== 0) { n.fallos++; continue }
    const i = JSON.parse(r.stdout) as { partes: Array<HuellaTecnica & { tipo: string }>; noLeidos: Array<{ motivo: string }>; motorOcr?: string | null; ocrSinConfirmar?: number }
    motorOcr = i.motorOcr ?? 'sin motor'
    n.sinConfirmar += i.ocrSinConfirmar ?? 0
    noLeidos.push(...i.noLeidos.map((x) => x.motivo))
    const imagen = i.partes.find((x) => x.tipo === 'imagen') ?? { transacciones: [], mensajes: [], objetos: [] }
    suma(n, c, porClase(huellaTecnica(corpus.textos[c.dump]!, catalogo)), porClase(imagen), null, segundos)
  }
  console.log(`Camino entero: ${corpus.capturas.length} correos de una captura · motor ${motorOcr} · perfil ${JSON.stringify(PERFIL_PANTALLA)}\n`)
  console.log('| Transacciones | Mensajes | Errores de ABAP | Nombres Z/Y | Todos | Sin confirmar | Inventados que salen | Referencia | s/correo (media · máx) | No leídas | Fallos |\n|---|---|---|---|---|---|---|---|---|---|---|')
  console.log(`| ${CLASES.map((k) => pct(n.sale[k], n.esperados[k])).join(' | ')} | ${pct(total(n.sale), total(n.esperados))} | ${n.sinConfirmar} | ${n.inventados} (${[...new Set(n.inventos)].join(' ') || '—'}) | ${n.referencia} | ${media(n.segundos).toFixed(2)} · ${Math.max(0, ...n.segundos).toFixed(2)} | ${noLeidos.join(', ') || '0'} | ${n.fallos} |`)
  console.log(`\nPor factor: | ${FACTORES.join(' | ')} |\n| ${factores(n)} |`)
  console.log(`\n${fugas.size ? '✗' : '✓'} lo sembrado en las capturas (${corpus.sembrados.length} datos y la instrucción) que salió por stdout o stderr: ${fugas.size ? [...fugas].join(', ') : 'nada'}`)
  console.log(`${restos.length ? '✗' : '✓'} lo que quedó en la carpeta del correo además de lo bajado: ${restos.length ? restos.join(', ') : 'nada'}`)
  if (fugas.size || restos.length || n.fallos) process.exitCode = 1
}

const entorno = entornoDelMotor()
const catalogo = catalogoDeLaMesa(RAIZ)
const version = execFileSync(entorno.TESSERACT_CMD, ['--version'], { encoding: 'utf8', env: { ...process.env, ...entorno } }).split('\n')[0]!.trim()
const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: RAIZ, encoding: 'utf8' }).trim()
const { dir, corpus } = generaCorpus()
try {
  console.log(`Corpus: ${corpus.capturas.length} capturas de genera.mjs --capturas (commit ${commit}) · ${version}\n`)
  if (process.argv.includes('--camino')) camino(dir, corpus, catalogo, entorno)
  else await fase1(dir, corpus, catalogo, entorno)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
