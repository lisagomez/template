/**
 * El motor de OCR de `ss-triage --correo` (PRP-017): el Tesseract local de la máquina con el perfil «pantalla» del motor
 * local del extractor (`tesseract.py`), AISLADO con `bwrap` (decisión OCR-2 del laboratorio): sin red, sin ver `$HOME`
 * salvo lo estrictamente necesario y en solo lectura (el binario, sus datos, sus bibliotecas, `pytesseract` y el script),
 * con un `/tmp` propio en memoria que muere con él, y sin poder escribir en disco. Si `ss-triage` muere, el motor muere
 * (`--die-with-parent`). Sin `bwrap`, o con un `bwrap` que no puede crear el aislamiento, no hay OCR: la imagen se dice
 * (`sin-aislamiento`). Correr sin aislamiento no es una opción: lo que expondría un exploit son correos y reportes de
 * clientes, que no firman (límite de C5).
 *
 * Se arma desde el entorno: `TESSERACT_CMD`, `TESSDATA_PREFIX` y `LD_LIBRARY_PATH`, los tres que ya usan `ss-ingesta`, la
 * app y el banco, y los únicos que el Oráculo le pasa (además de `PATH`). Sin `TESSERACT_CMD`, no hay puerto y el
 * informe es el de antes.
 *
 * El adaptador del extractor (`motorPorProceso`) se INYECTA: la herramienta sigue sin depender de él. Solo Node: no sale
 * en `index.ts`, y la mesa no lo importa (Turbopack rastrearía su `spawn`).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, mkdtempSync, readlinkSync, statSync } from 'node:fs'
import { delimiter, dirname, join } from 'node:path'
import type { LecturaOcr, PuertoOcr } from './correo.js'

/**
 * El perfil «pantalla», elegido por medición sobre el corpus sintético de 33 capturas de ST22 (PRP-017, fase 1; tabla en
 * el PRP): ampliar 3x, binarizar (Otsu, y el tema oscuro se invierte) y leer como una columna de tamaños variables
 * (`psm 4`; con `psm 6` el árbol de la izquierda se mezcla con el dump y se pierden los guiones bajos). Sale el 78 % de
 * los códigos y es el que menos inventa (16 en 33 capturas, contra 30 del de más aciertos, que sale el 81 %): un código
 * inventado lleva a un caso equivocado, uno que falta se dice (OCR-1). Cambiar uno de sus valores cambia lo que se lee:
 * sube `VERSION_DEL_PERFIL`, que va en el id pineado del motor (y `pruebas/ocr.ts` ata cada versión a su perfil).
 *
 * El PRP-018 lo re-midió con un corpus que se parece a la pantalla real (la ventana de SAP GUI con la pila en una tabla a
 * rayas, contrastada por conteos con una captura real): los perfiles a 3 puntos o menos del que más códigos saca, todos a
 * 2x, leen menos del 80 % de las palabras de la pila de la captura real, y la regla del PRP los descarta. Ninguno la pasa:
 * sigue el perfil 1 (tabla en el PRP-018).
 *
 * El tope de píxeles cuenta la escala: 80 MP deja pasar una captura 4K (3840 × 2160 a 3x son 74,6 MP; 4,6 s medidos) y
 * queda debajo del aviso de bomba de Pillow (89 MP).
 */
export const PERFIL_PANTALLA = { escala: 3, binariza: true, idiomas: 'eng', psm: '4', pixelesMaximos: 80_000_000 } as const
export const VERSION_DEL_PERFIL = 1
/**
 * El tiempo de una imagen: pasado, el motor se mata (SIGKILL) y la imagen se dice (`ocr-fallo`). Medido en la fase 1:
 * 1,3 s de media y 1,5 s como máximo por captura full HD, 4,6 s una 4K con la máquina cargada. Con el tope de imágenes
 * (`IMAGENES_POR_CORREO`, 6 en `correo.ts`), el peor correo son 6 × 15 s = 90 s más el arranque: debajo de los 120 s que
 * el Oráculo da a cada correo.
 */
export const MS_POR_IMAGEN = 15_000
/** Con lo que sale `tesseract.py` cuando la imagen pasa del tope de píxeles. */
export const SALIDA_PIXELES = 3
/** Las únicas variables del motor; ninguna otra pasa al aislamiento. */
export const VARIABLES_DEL_MOTOR = ['TESSERACT_CMD', 'TESSDATA_PREFIX', 'LD_LIBRARY_PATH'] as const

export const idDelMotor = (version: string): string => `tesseract-${version}-${PERFIL_PANTALLA.idiomas}-pantalla-${VERSION_DEL_PERFIL}`

/** Lo que se monta, en solo lectura, dentro del aislamiento. */
export interface Montajes {
  readonly tesseract: string
  readonly tessdata: string
  readonly bibliotecas: readonly string[]
  /** La carpeta del paquete `pytesseract`. */
  readonly pytesseract: string
  /** `tesseract.py` del extractor. */
  readonly script: string
  /** La carpeta temporal donde el adaptador deja la imagen y la petición: dentro de la carpeta del correo. */
  readonly trabajo: string
}

/** `/bin`, `/lib`… como están en la máquina: enlace a `usr/…` (usr fusionado) o carpeta montada en lectura. */
function raizDelSistema(): string[] {
  return ['/bin', '/lib', '/lib64', '/sbin'].flatMap((d) => {
    try { return lstatSync(d).isSymbolicLink() ? ['--symlink', readlinkSync(d), d] : ['--ro-bind', d, d] } catch { return [] }
  })
}

/**
 * Los argumentos de `bwrap`. Sin `--bind / /`: la raíz es un tmpfs vacío y solo existe lo montado, y al final queda en
 * solo lectura. `--unshare-all` quita la red (y no comparte nada más), `--clearenv` deja solo las variables de aquí, y
 * `--die-with-parent` mata al motor si muere `ss-triage`. La carpeta de trabajo va en lectura: el motor no escribe en
 * disco, solo en su `/tmp` en memoria.
 */
export function argumentosBwrap(m: Montajes): string[] {
  const lectura = (ruta: string, destino = ruta) => ['--ro-bind', ruta, destino]
  return [
    '--unshare-all', '--die-with-parent', '--new-session', '--clearenv',
    ...lectura('/usr'), ...raizDelSistema(), '--ro-bind-try', '/etc/ld.so.cache', '/etc/ld.so.cache',
    '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp',
    ...lectura(dirname(m.tesseract)), ...lectura(m.tessdata), ...m.bibliotecas.flatMap((b) => ['--ro-bind-try', b, b]),
    ...lectura(m.pytesseract, '/run/ocr/py/pytesseract'), ...lectura(m.script, '/run/ocr/tesseract.py'), ...lectura(m.trabajo),
    '--remount-ro', '/',
    '--setenv', 'PATH', '/usr/bin:/bin', '--setenv', 'TMPDIR', '/tmp', '--setenv', 'PYTHONPATH', '/run/ocr/py',
    '--setenv', 'LC_ALL', 'C.UTF-8', '--setenv', 'PYTHONIOENCODING', 'utf-8',
    '--setenv', 'TESSERACT_CMD', m.tesseract, '--setenv', 'TESSDATA_PREFIX', m.tessdata, '--setenv', 'LD_LIBRARY_PATH', m.bibliotecas.join(':'),
    '--', '/usr/bin/python3', '-s', '/run/ocr/tesseract.py',
  ]
}

/** Un ejecutable en el `PATH`, sin shell. */
export function buscaEnPath(nombre: string, path: string | undefined): string | null {
  for (const d of (path ?? '').split(delimiter).filter(Boolean)) {
    const ruta = join(d, nombre)
    try { if (statSync(ruta).isFile() && (statSync(ruta).mode & 0o111)) return ruta } catch { /* sigue */ }
  }
  return null
}

/** Por qué falló el motor, de una lista cerrada. El mensaje del adaptador no sale: podría citar algo. */
export const motivoDeFallo = (e: unknown): 'pixeles' | 'ocr-fallo' =>
  e instanceof Error && new RegExp(`codigo ${SALIDA_PIXELES}\\b`).test(e.message) ? 'pixeles' : 'ocr-fallo'

/** El adaptador del extractor, tal como lo usa este motor (`motorPorProceso`). */
export type MotorPorProceso = (o: {
  readonly comando: string; readonly argumentos: readonly string[]; readonly modelo: string; readonly entorno: Readonly<Record<string, string>>
  readonly milisegundosDeEspera: number; readonly directorioTemporal: string
}) => { readonly modelo: string; extrae(documento: Uint8Array, extra?: { readonly esquemaDeAnotacion?: unknown }): Promise<ReadonlyArray<{ readonly markdown: string }>> }

const sinMotor = (motivo: 'sin-aislamiento' | 'ocr-fallo'): PuertoOcr => ({ motor: null, motivo })
/** Un entorno de lista cerrada para un hijo. (Los tipos de Next exigen `NODE_ENV` en `ProcessEnv`.) */
const soloEsto = (x: Readonly<Record<string, string>>) => x as unknown as NodeJS.ProcessEnv
const SONDA = ['--unshare-all', '--die-with-parent', '--ro-bind', '/usr', '/usr', ...raizDelSistema(), '--', '/usr/bin/true']

/** Dónde está `pytesseract`, sin importarlo (no corre su código fuera del aislamiento). */
function carpetaDePytesseract(python: string, path: string): string | null {
  const codigo = "import importlib.util as u, sys\ns = u.find_spec('pytesseract')\nsys.stdout.write(s.submodule_search_locations[0] if s and s.submodule_search_locations else '')"
  try { return execFileSync(python, ['-c', codigo], { encoding: 'utf8', env: soloEsto({ PATH: path }), timeout: 10_000 }).trim() || null } catch { return null }
}

/**
 * El puerto OCR desde el entorno: `undefined` sin `TESSERACT_CMD` (el informe de siempre); sin `bwrap` que funcione,
 * `sin-aislamiento`; si falta algo del motor, `ocr-fallo`. La carpeta de trabajo se crea dentro de `carpeta` (la del
 * correo, que el Oráculo borra pase lo que pase) y la borra quien la pide (`trabajo` en el resultado).
 */
export function puertoDelEntorno(env: NodeJS.ProcessEnv, carpeta: string, script: string, motorPorProceso: MotorPorProceso): { ocr?: PuertoOcr; trabajo?: string } {
  const tesseract = env.TESSERACT_CMD
  if (!tesseract) return {}
  const bwrap = buscaEnPath('bwrap', env.PATH)
  try { if (!bwrap) throw new Error(); execFileSync(bwrap, SONDA, { stdio: 'ignore', env: soloEsto({ PATH: '/usr/bin:/bin' }), timeout: 10_000 }) } catch { return { ocr: sinMotor('sin-aislamiento') } }
  const tessdata = env.TESSDATA_PREFIX ?? '', bibliotecas = (env.LD_LIBRARY_PATH ?? '').split(delimiter).filter(Boolean)
  const python = buscaEnPath('python3', env.PATH), pytesseract = python ? carpetaDePytesseract(python, env.PATH ?? '') : null
  let version: string | undefined
  try { version = /^tesseract (\d+\.\d+\.\d+)\s*$/m.exec(execFileSync(tesseract, ['--version'], { encoding: 'utf8', env: soloEsto({ PATH: env.PATH ?? '', TESSDATA_PREFIX: tessdata, LD_LIBRARY_PATH: bibliotecas.join(':') }), timeout: 10_000 }))?.[1] } catch { /* sin versión */ }
  if (!version || !pytesseract || !existsSync(tessdata) || !existsSync(script)) return { ocr: sinMotor('ocr-fallo') }
  let trabajo: string
  try { trabajo = mkdtempSync(join(carpeta, '.ocr-')) } catch { return { ocr: sinMotor('ocr-fallo') } }
  const motor = motorPorProceso({
    comando: bwrap!, argumentos: argumentosBwrap({ tesseract, tessdata, bibliotecas, pytesseract, script, trabajo }), modelo: idDelMotor(version),
    // El propio bwrap no carga las bibliotecas del motor: el entorno del aislamiento lo pone `--setenv`.
    entorno: { LD_LIBRARY_PATH: '' }, milisegundosDeEspera: MS_POR_IMAGEN, directorioTemporal: trabajo,
  })
  const lee = async (imagen: Uint8Array): Promise<LecturaOcr> => {
    try { return { texto: (await motor.extrae(imagen, { esquemaDeAnotacion: { pagina: PERFIL_PANTALLA } })).map((p) => p.markdown).join('\n') } } catch (e) { return { motivo: motivoDeFallo(e) } }
  }
  return { ocr: { motor: motor.modelo, lee }, trabajo }
}
