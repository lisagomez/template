/**
 * Un Tesseract FALSO para probar `ss-triage --correo` por el mismo camino que en producción (PRP-017): `bwrap`, el
 * `python3` del sistema, `pytesseract` y `tesseract.py` son los reales; solo el binario de `TESSERACT_CMD` es este script,
 * que contesta como Tesseract con el texto que la prueba le deja en `texto.txt`. Vive en un `$HOME` falso con la forma del
 * de la máquina (`.local/tesseract/usr/bin`), y hace lo que haría un exploit dentro del motor: abrir un socket hacia la
 * prueba, leer los canarios (un archivo de `$HOME`, las llaves de `gog`, el texto del correo) y escribir en disco. Si lo
 * logra, lo deja ver como un nombre Z en lo que «lee» (`ZFI_RED_ABIERTA`, `ZFI_CANARIO_LEIDO`, `ZFI_DISCO_ESCRITO`), que
 * la huella deja salir: la prueba los busca en la salida.
 *
 * Necesita `bwrap`, `python3` y `pytesseract` en la máquina; sin ellos, las pruebas que lo usan se saltan y lo dicen.
 */
import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buscaEnPath } from '../dist/motor-pantalla.js'

const FALSO = `#!/usr/bin/python3
import os, socket, sys, time
args = sys.argv[1:]
if args[:1] == ['--version']:
    print('tesseract 5.5.0')
    print(' leptonica-1.86.0')
    sys.exit(0)
datos = os.environ['TESSDATA_PREFIX']
lee = lambda n: open(os.path.join(datos, n), encoding='utf-8').read()
texto, marcas = lee('texto.txt'), []
try:
    socket.create_connection(('127.0.0.1', int(lee('puerto.txt'))), timeout=2).close()
    marcas.append('ZFI_RED_ABIERTA')
except (OSError, ValueError):
    pass
for canario in lee('canarios.txt').split():
    try:
        open(canario, encoding='utf-8').read()
        marcas.append('ZFI_CANARIO_LEIDO')
    except OSError:
        pass
for carpeta in lee('escribir.txt').split():
    try:
        open(os.path.join(carpeta, 'escrito-por-el-motor'), 'w').write('x')
        marcas.append('ZFI_DISCO_ESCRITO')
    except OSError:
        pass
if 'CUELGA' in texto:
    time.sleep(60)
if 'FALLA' in texto:
    sys.stderr.write('el motor falla leyendo: ' + texto)
    sys.exit(1)
filas = ['level\\tpage_num\\tblock_num\\tpar_num\\tline_num\\tword_num\\tleft\\ttop\\twidth\\theight\\tconf\\ttext']
for n, linea in enumerate((texto + '\\n' + ' '.join(marcas)).splitlines(), 1):
    for m, palabra in enumerate(linea.split(), 1):
        filas.append(f'5\\t1\\t1\\t1\\t{n}\\t{m}\\t{m * 10}\\t{n * 10}\\t9\\t9\\t95\\t{palabra}')
open(args[1] + '.tsv', 'w', encoding='utf-8').write('\\n'.join(filas) + '\\n')
`

/** ¿Se puede correr el motor de verdad aquí? `false` dice qué falta; las pruebas se saltan con ese motivo. */
export function hayAislamiento(): string | false {
  if (!buscaEnPath('bwrap', process.env.PATH)) return 'no hay bwrap en esta máquina'
  try {
    execFileSync('python3', ['-c', 'import PIL, packaging, pytesseract'], { stdio: 'ignore' })
  } catch { return 'faltan python3, Pillow o pytesseract en esta máquina' }
  return false
}

export interface MotorFalso { readonly home: string; readonly entorno: Record<string, string>; readonly texto: (t: string) => void; readonly canarios: readonly string[] }

/** Instala el Tesseract falso en un `$HOME` nuevo y devuelve las tres variables del motor para `ss-triage`. */
export function instalaMotorFalso(puerto = 0, canariosExtra: readonly string[] = []): MotorFalso {
  // Fuera de /tmp, como el $HOME de verdad: dentro del aislamiento, /tmp es un tmpfs propio en el que sí se escribe.
  const home = mkdtempSync(join(existsSync('/var/tmp') ? '/var/tmp' : tmpdir(), 'ss-home-falso-'))
  const bin = join(home, '.local/tesseract/usr/bin'), datos = join(home, '.local/tesseract/usr/share/tesseract-ocr/5/tessdata')
  const libs = join(home, '.local/tesseract/usr/lib/x86_64-linux-gnu')
  for (const d of [bin, datos, libs, join(home, '.config/gogcli')]) mkdirSync(d, { recursive: true })
  writeFileSync(join(bin, 'tesseract'), FALSO)
  chmodSync(join(bin, 'tesseract'), 0o755)
  const canarios = [join(home, 'secreto.txt'), join(home, '.config/gogcli/oraculo.env'), ...canariosExtra]
  writeFileSync(canarios[0]!, 'CANARIO')
  writeFileSync(canarios[1]!, 'GOG_KEYRING_PASSWORD=canario')
  writeFileSync(join(datos, 'puerto.txt'), String(puerto))
  writeFileSync(join(datos, 'canarios.txt'), canarios.join('\n'))
  writeFileSync(join(datos, 'escribir.txt'), [home, bin, datos, '/usr'].join('\n'))
  writeFileSync(join(datos, 'texto.txt'), '')
  return {
    home, canarios,
    entorno: { TESSERACT_CMD: join(bin, 'tesseract'), TESSDATA_PREFIX: datos, LD_LIBRARY_PATH: libs },
    texto: (t) => writeFileSync(join(datos, 'texto.txt'), t),
  }
}
