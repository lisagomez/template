/**
 * El perfil de página de `motores-locales/tesseract.py` (PRP-017): la página entera con los parámetros de la petición y
 * SIN zonas (ni RFC, ni CURP, ni NSS, ni su aviso), y el tope de píxeles mirado en la cabecera, antes de decodificar.
 * Sin perfil, el camino zonal de siempre. Corre el script de verdad con `python3` y `pytesseract`, y un Tesseract FALSO
 * que contesta un texto fijo y anota cada vez que lo llaman: así se sabe si el script llegó a leer la imagen.
 *
 * Sin python3, Pillow o pytesseract en la máquina, se salta y lo dice.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { crc32, deflateSync } from 'node:zlib'

const SCRIPT = fileURLToPath(new URL('../motores-locales/tesseract.py', import.meta.url))
const SIN_PYTHON = (() => { try { execFileSync('python3', ['-c', 'import PIL, packaging, pytesseract'], { stdio: 'ignore' }); return false } catch { return 'faltan python3, Pillow o pytesseract en esta máquina' } })()

const FALSO = `#!/usr/bin/python3
import os, sys
args = sys.argv[1:]
if args[:1] == ['--version']:
    print('tesseract 5.5.0')
    sys.exit(0)
open(os.environ['LLAMADAS'], 'a').write(' '.join(args[2:]) + '\\n')
filas = ['level\\tpage_num\\tblock_num\\tpar_num\\tline_num\\tword_num\\tleft\\ttop\\twidth\\theight\\tconf\\ttext']
for m, palabra in enumerate('RFC PEPJ800101AB1 Runtime Errors TIME_OUT'.split(), 1):
    filas.append(f'5\\t1\\t1\\t1\\t1\\t{m}\\t{m * 10}\\t10\\t9\\t9\\t95\\t{palabra}')
open(args[1] + '.tsv', 'w').write('\\n'.join(filas) + '\\n')
`

/** Un PNG: con `pixeles`, de verdad (gris); sin ellos, solo la cabecera (así llega una bomba de descompresión). */
function png(ancho: number, alto: number, pixeles = false): Buffer {
  const trozo = (tipo: string, datos: Buffer) => {
    const b = Buffer.alloc(12 + datos.length); b.writeUInt32BE(datos.length, 0); b.write(tipo, 4, 'latin1'); datos.copy(b, 8)
    b.writeUInt32BE(crc32(b.subarray(4, 8 + datos.length)), 8 + datos.length); return b
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(ancho, 0); ihdr.writeUInt32BE(alto, 4); ihdr[8] = 8; ihdr[9] = 0
  const filas = pixeles ? Buffer.alloc((ancho + 1) * alto, 0xff) : Buffer.alloc(16)
  if (pixeles) for (let y = 0; y < alto; y++) filas[y * (ancho + 1)] = 0 // el byte de filtro de cada fila
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), trozo('IHDR', ihdr), trozo('IDAT', deflateSync(filas)), trozo('IEND', Buffer.alloc(0))])
}

const PAGINA = { escala: 3, binariza: true, idiomas: 'eng', psm: '4', pixelesMaximos: 40_000_000 }

/** Corre el script con una petición, como lo lanza `motorPorProceso`. */
function corre(imagen: Buffer, esquema: unknown) {
  const dir = mkdtempSync(join(tmpdir(), 'tesseract-pagina-'))
  try {
    writeFileSync(join(dir, 'tesseract'), FALSO); chmodSync(join(dir, 'tesseract'), 0o755)
    writeFileSync(join(dir, 'pagina.png'), imagen)
    writeFileSync(join(dir, 'peticion.json'), JSON.stringify({ imagen: join(dir, 'pagina.png'), tipoMime: 'image/png', esquemaDeAnotacion: esquema }))
    const r = spawnSync('python3', [SCRIPT, join(dir, 'peticion.json')], { encoding: 'utf8', env: { ...process.env, TESSERACT_CMD: join(dir, 'tesseract'), LLAMADAS: join(dir, 'llamadas') } })
    const llamadas = existsSync(join(dir, 'llamadas')) ? readFileSync(join(dir, 'llamadas'), 'utf8').trim().split('\n') : []
    return { status: r.status, stdout: r.stdout, stderr: r.stderr, llamadas }
  } finally { rmSync(dir, { recursive: true, force: true }) }
}

test('tesseract.py · con el perfil de página, la página entera y sin zonas: ni RFC, ni CURP, ni NSS, ni su aviso', { skip: SIN_PYTHON }, () => {
  const r = corre(png(60, 20, true), { pagina: PAGINA })
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stderr, '', 'sin el aviso de las zonas MX')
  const { paginas } = JSON.parse(r.stdout) as { paginas: Array<{ markdown: string; campos: unknown[] }> }
  assert.equal(paginas[0]!.markdown, 'RFC PEPJ800101AB1 Runtime Errors TIME_OUT')
  assert.deepEqual(paginas[0]!.campos, [], 'ninguna zona: el RFC no sale como campo')
  assert.ok(!r.stdout.includes('[lecturas por zona]'))
  assert.equal(r.llamadas.length, 1, 'una sola pasada, la de la página')
  assert.match(r.llamadas[0]!, /--psm 4 --oem 1 -l eng/)
  // Sin perfil, el camino de siempre: zonas MX y su aviso.
  const zonal = corre(png(60, 20, true), null)
  assert.equal(zonal.status, 0, zonal.stderr)
  assert.match(zonal.stderr, /^extractor: zonas por defecto \(ZONAS_MX: rfc, curp, nss\)$/m)
})

test('tesseract.py · una imagen sobre el tope de píxeles no se decodifica: sale con 3 y una línea extractor: sin ningún valor', { skip: SIN_PYTHON }, () => {
  for (const [ancho, alto] of [[4000, 4000], [50_000, 50_000]] as const) {
    const r = corre(png(ancho, alto), { pagina: PAGINA })
    assert.equal(r.status, 3, `${ancho}×${alto}: ${r.stderr}`)
    assert.equal(r.stderr, 'extractor: la imagen pasa del tope de pixeles\n', 'una sola línea, sin dimensiones ni ruta')
    assert.equal(r.stdout, '')
    assert.deepEqual(r.llamadas, [], 'Tesseract no llegó a correr')
  }
  // El tope cuenta la escala: 100 × 100 a 3x son 90 000 píxeles.
  assert.equal(corre(png(100, 100, true), { pagina: { ...PAGINA, pixelesMaximos: 89_999 } }).status, 3)
  assert.equal(corre(png(100, 100, true), { pagina: { ...PAGINA, pixelesMaximos: 90_000 } }).status, 0)
})

test('tesseract.py · un perfil mal formado, con una clave de más o un formato fuera de la lista no se adivina: sale con 2 y lo dice sin valores', { skip: SIN_PYTHON }, () => {
  for (const pagina of [{ ...PAGINA, escala: 9 }, { ...PAGINA, psm: '13' }, { ...PAGINA, idiomas: 'eng; rm -rf /' }, { ...PAGINA, zonas: true }, { ...PAGINA, binariza: 'si' }]) {
    const r = corre(png(60, 20, true), { pagina })
    assert.deepEqual([r.status, r.stderr, r.llamadas.length], [2, 'extractor: perfil de pagina invalido\n', 0], JSON.stringify(pagina))
  }
  const gif = corre(Buffer.from('GIF89a\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00!\xf9\x04\x00\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;', 'latin1'), { pagina: PAGINA })
  assert.deepEqual([gif.status, gif.stderr, gif.llamadas.length], [2, 'extractor: formato de imagen no admitido en el perfil de pagina\n', 0])
})
