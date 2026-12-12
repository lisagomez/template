/**
 * PRP-026, fase 2: el token de Meta y el secreto de la app, leídos solo de archivos.
 *
 * Viven en `GROWTH_NOVA_HOME/secretos/` (fuera del repo, lo vigila `hogarDe`): el secreto de la app en
 * `meta-app.secreto` y el token de cada workspace en `<agencia>/<espacio>/meta.token`. Los escribe una persona en una
 * terminal aparte, con `read -rsp` y `umask 077` (`comoGuardar` dice cómo, en líneas cortas): nunca pasan por el chat. Aquí no hay otra vía: ni argumento, ni
 * variable de entorno (los hereda cada hijo y `env` los imprime), ni la base (guarda solo la huella).
 *
 * Un archivo que no es regular, que es un enlace, que es de otro usuario o que tiene permisos más abiertos que 600 (o su
 * carpeta, que 700) no se lee. Al comprobarlo, lo único que se muestra es «presente» y el largo.
 */
import { lstatSync, readFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import type { Ambito } from '../marca/inquilinos.js';

export interface RutasDeSecretos {
  /** `GROWTH_NOVA_HOME/secretos`. */
  readonly raiz: string;
  readonly app: string;
  readonly token: string;
}

const SLUG = /^[a-z0-9-]+$/;

export function rutasDeSecretos(secretos: string, a: Ambito): RutasDeSecretos {
  if (!SLUG.test(a.agencia) || !SLUG.test(a.espacio)) throw new Error('ámbito inválido: la agencia y el workspace son ids de inquilino');
  return { raiz: secretos, app: join(secretos, 'meta-app.secreto'), token: join(secretos, a.agencia, a.espacio, 'meta.token') };
}

/** Una ruta entre comillas dobles para la shell: bajo la casa, como `"$HOME/…"`, que no depende de una variable propia. */
function enShell(ruta: string): string {
  const casa = homedir();
  const escapa = (x: string) => x.replace(/["$`\\]/g, '\\$&');
  return ruta.startsWith(`${casa}/`) ? `"$HOME/${escapa(ruta.slice(casa.length + 1))}"` : `"${escapa(ruta)}"`;
}

/**
 * Lo que dice el CLI para que una persona escriba el archivo, sin pasar el secreto por el chat. En líneas cortas y en
 * dos pasos (medido en la fase 4): pegado desde el chat, un comando largo se partía en dos y no corría, y un `read`
 * seguido de más líneas pegadas se come la siguiente como si fuera el secreto. Por eso `read` cierra el paso 1.
 * `$GROWTH_NOVA_HOME` no se usa: en la otra terminal puede no estar definida y la ruta quedaría en `/secretos`.
 */
export const comoGuardar = (r: RutasDeSecretos, cual: 'token' | 'app'): string => {
  const token = cual === 'token';
  const carpeta = token ? ['D="$S/' + relative(r.raiz, dirname(r.token)) + '"', 'mkdir -p "$D"'] : ['mkdir -p "$S"'];
  const destino = token ? '"$D/meta.token"' : `"$S/${relative(r.raiz, r.app)}"`;
  return [
    'en una terminal aparte, en dos pasos (líneas cortas: pegado, un comando largo se parte y no corre):',
    `  1) pega estas líneas; la última pide ${token ? 'el token' : 'el secreto de la app'} sin mostrarlo:`,
    ...['umask 077', `S=${enShell(r.raiz)}`, ...carpeta, `read -rsp '${token ? 'Token' : 'Secreto'}: ' T`].map((x) => `       ${x}`),
    `  2) pega ${token ? 'el token' : 'el secreto'}, pulsa Enter y luego (imprime solo el largo):`,
    `       printf %s "$T" > ${destino}; echo " \${#T}"; unset T`,
  ].join('\n');
};

export class SecretoAusente extends Error {
  constructor(que: string) {
    super(`no hay ${que}`);
    this.name = 'SecretoAusente';
  }
}

export class SecretoInseguro extends Error {
  constructor(que: string, por: string) {
    super(`${que} no se lee: ${por}`);
    this.name = 'SecretoInseguro';
  }
}

/** Solo ASCII visible, sin espacios, y al menos 16 caracteres: lo demás es un archivo equivocado, no un secreto. */
const FORMA = /^[\x21-\x7e]{16,}$/;
const uid = (): number | null => (typeof process.getuid === 'function' ? process.getuid() : null);

/** Comprueba el archivo y sus carpetas hasta `secretos/`, sin leer el contenido. Devuelve por qué no, o `null`. */
function inseguro(r: RutasDeSecretos, ruta: string): string | null {
  const st = lstatSync(ruta);
  if (st.isSymbolicLink()) return 'es un enlace simbólico';
  if (!st.isFile()) return 'no es un archivo regular';
  if (uid() !== null && st.uid !== uid()) return 'es de otro usuario';
  if ((st.mode & 0o077) !== 0) return `sus permisos son ${(st.mode & 0o777).toString(8)}, más abiertos que 600`;
  for (let d = dirname(ruta); ; d = dirname(d)) {
    const sd = lstatSync(d);
    if (sd.isSymbolicLink() || !sd.isDirectory()) return `la carpeta ${relative(r.raiz, d) || 'secretos'} no es una carpeta`;
    if ((sd.mode & 0o077) !== 0) return `la carpeta ${relative(r.raiz, d) || 'secretos'} tiene permisos ${(sd.mode & 0o777).toString(8)}, más abiertos que 700`;
    if (d === r.raiz || dirname(d) === d) break;
  }
  return null;
}

const nombre = (cual: 'token' | 'app') => (cual === 'token' ? 'el token de Meta del workspace' : 'el secreto de la app de Meta');

/** El contenido, si el archivo existe y es seguro. Quita un salto de línea final; nada más. Los errores no lo citan. */
export function leeSecreto(r: RutasDeSecretos, cual: 'token' | 'app'): string {
  const ruta = cual === 'token' ? r.token : r.app;
  let motivo: string | null;
  try {
    motivo = inseguro(r, ruta);
  } catch {
    throw new SecretoAusente(nombre(cual));
  }
  if (motivo) throw new SecretoInseguro(nombre(cual), motivo);
  const t = readFileSync(ruta, 'utf8').replace(/\r?\n$/, '');
  if (!FORMA.test(t)) throw new SecretoInseguro(nombre(cual), 'no tiene la forma de un secreto (ASCII visible, sin espacios, 16 caracteres o más)');
  return t;
}

/** Lo que se puede mostrar de un secreto: si está, si se puede leer y su largo. Nunca el contenido ni un prefijo. */
export interface Presencia { readonly presente: boolean; readonly largo: number | null; readonly motivo: string | null }

export function presencia(r: RutasDeSecretos, cual: 'token' | 'app'): Presencia {
  try {
    return { presente: true, largo: leeSecreto(r, cual).length, motivo: null };
  } catch (e) {
    if (e instanceof SecretoAusente) return { presente: false, largo: null, motivo: null };
    return { presente: true, largo: null, motivo: e instanceof Error ? e.message : 'no se lee' };
  }
}

export const textoDePresencia = (p: Presencia): string => (!p.presente ? 'ausente' : p.motivo ? `presente, pero ${p.motivo}` : `presente (${p.largo} caracteres)`);

/** Borra el archivo del token: el interruptor de apagado. `true` si había uno. */
export function borraToken(r: RutasDeSecretos): boolean {
  try {
    lstatSync(r.token);
  } catch {
    return false;
  }
  rmSync(r.token, { force: true });
  return true;
}
