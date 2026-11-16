/**
 * La acción `triage-sap` (PRP-016): el Oráculo le pasa a `ss-triage --correo` (de `tools/soporte-sap`) la carpeta
 * temporal de un correo y recibe su informe. Lo llama por `execFile`, sin shell, como a `gog`: no lo importa, así que
 * sigue sin dependencias y en las pruebas el ejecutor se inyecta. El crudo viaja por carpeta, nunca por argumento (un
 * texto en `argv` se ve en la lista de procesos), y el hijo no hereda el entorno (ahí viven las llaves de `gog`).
 *
 * **No se fía de la salida.** `validaInforme` la compara con la lista de campos permitidos, cada código con su forma y
 * cada valor con su lista cerrada, antes de que nada se escriba. Un error nunca repite lo que dijo `ss-triage`: podría
 * citar el correo.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Corre `ss-triage --correo <carpeta>` y devuelve su salida estándar. Se inyecta en las pruebas. */
export type EjecutaTriage = (carpeta: string) => string;

/** Un fallo con un mensaje propio, que se puede mostrar: no cita nada del correo. */
export class FalloDelTriage extends Error {}

/** Dónde está `ss-triage` en el repo; `ORACULO_SS_TRIAGE` lo cambia. */
export const SS_TRIAGE_DEL_REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'soporte-sap', 'clis', 'ss-triage.mjs');
const SALIDA_FALTA_CONSTRUIR = 3;
/** El hijo solo hereda `PATH`: las llaves de `gog` y lo demás del entorno no le hacen falta. (Los tipos de Next exigen `NODE_ENV`.) */
const soloPath = (env: NodeJS.ProcessEnv) => ({ PATH: env.PATH ?? '' }) as unknown as NodeJS.ProcessEnv;

export function ejecutorTriage(env: NodeJS.ProcessEnv = process.env): EjecutaTriage {
  const ruta = env.ORACULO_SS_TRIAGE || SS_TRIAGE_DEL_REPO;
  return (carpeta) => {
    if (!existsSync(ruta)) throw new FalloDelTriage(`No se encontró ss-triage en ${ruta}: viene en tools/soporte-sap del repo, o indica su ruta en ORACULO_SS_TRIAGE.`);
    try {
      return execFileSync(process.execPath, [ruta, '--correo', carpeta], { encoding: 'utf8', env: soloPath(env), timeout: 120_000, maxBuffer: 10 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
      const salida = (e as { status?: number | null }).status;
      if (salida === SALIDA_FALTA_CONSTRUIR) throw new FalloDelTriage('Falta construir tools/soporte-sap, tools/grafo-conocimiento o tools/extractor-documental: corre `npm run prepara:gate` en la raíz del repo.');
      throw new FalloDelTriage(`ss-triage falló (salida ${salida ?? 'sin código'}): el correo se queda sin reporte.`);
    }
  };
}

export const SISTEMAS = ['S4HANA', 'ECC'] as const;
export const POR_QUE_SISTEMA = ['lo dice el correo', 'nombra los dos', 'el correo no lo dice'] as const;
export const TIPOS_NO_LEIDOS = ['png', 'jpg', 'gif', 'webp', 'tiff', 'bmp', 'html', 'xls', 'pdf', 'xlsx', 'csv', 'txt', 'zip', 'texto', 'otro'] as const;
export const MOTIVOS_NO_LEIDO = ['grande', 'vacio', 'imagen-sin-ocr', 'html', 'xls-viejo', 'pdf-sin-texto', 'xlsx-ilegible', 'tipo-no-leido', 'demasiados'] as const;
const CODIGO = /^(?:\/[A-Z0-9]{1,10}\/[A-Z0-9_]{1,30}|[A-Z][A-Z0-9_-]{0,41})$/;
const MENSAJE = /^(?:[A-Z][A-Z0-9]{1,3} \d{3}|CFDI\d{5})$/;
const POR_CLASE = 20;

export type NoLeido = { tipo: (typeof TIPOS_NO_LEIDOS)[number]; motivo: (typeof MOTIVOS_NO_LEIDO)[number] };
export interface ParteValida { origen: 'cuerpo' | 'adjunto'; tipo: 'texto' | 'csv' | 'xlsx' | 'pdf'; filas: number | null; columnas: number | null; paginas: number | null; transacciones: string[]; mensajes: string[]; objetos: string[] }
export type MatrizValida = { tipo: 'solucion' | 'grado_insuficiente'; regla: string; grado: string; fuente: { cita: string; url: string } } | { tipo: 'sin_solucion'; motivo: string };
export interface TriageValido { sistema: (typeof SISTEMAS)[number]; modulo: string | null; transaccion: string | null; mensaje: string | null; pisoNomina: boolean; prioridad: 'no evaluada'; matriz: MatrizValida }
export interface InformeValido {
  sistemas: Array<(typeof SISTEMAS)[number]>; sistemaPorque: (typeof POR_QUE_SISTEMA)[number]; lectura: 'con huella' | 'nada técnico legible';
  partes: ParteValida[]; noLeidos: NoLeido[]; descartados: number; triage: TriageValido[]; avisos: string[];
}

const falla = (donde: string) => new FalloDelTriage(`La salida de ss-triage no es la permitida (${donde}): no se guarda nada.`);
function objeto(x: unknown, campos: readonly string[], donde: string): Record<string, unknown> {
  if (typeof x !== 'object' || x === null || Array.isArray(x) || Object.keys(x).sort().join() !== [...campos].sort().join()) throw falla(donde);
  return x as Record<string, unknown>;
}
function lista<T>(x: unknown, max: number, cada: (y: unknown) => T, donde: string): T[] {
  if (!Array.isArray(x) || x.length > max) throw falla(donde);
  return x.map(cada);
}
function uno<T extends string>(x: unknown, valores: readonly T[], donde: string): T {
  if (typeof x !== 'string' || !(valores as readonly string[]).includes(x)) throw falla(donde);
  return x as T;
}
const conForma = (re: RegExp, donde: string) => (x: unknown): string => { if (typeof x !== 'string' || !re.test(x)) throw falla(donde); return x; };
const talVez = (re: RegExp, donde: string) => (x: unknown): string | null => (x === null ? null : conForma(re, donde)(x));
const cifra = (x: unknown, donde: string): number | null => { if (x !== null && !(Number.isInteger(x) && (x as number) >= 0)) throw falla(donde); return x as number | null; };

function parte(x: unknown): ParteValida {
  const p = objeto(x, ['origen', 'tipo', 'filas', 'columnas', 'paginas', 'transacciones', 'mensajes', 'objetos'], 'una parte');
  return {
    origen: uno(p.origen, ['cuerpo', 'adjunto'] as const, 'origen'), tipo: uno(p.tipo, ['texto', 'csv', 'xlsx', 'pdf'] as const, 'tipo de una parte'),
    filas: cifra(p.filas, 'filas'), columnas: cifra(p.columnas, 'columnas'), paginas: cifra(p.paginas, 'páginas'),
    transacciones: lista(p.transacciones, POR_CLASE, conForma(CODIGO, 'una transacción'), 'transacciones'),
    mensajes: lista(p.mensajes, POR_CLASE, conForma(MENSAJE, 'un mensaje'), 'mensajes'),
    objetos: lista(p.objetos, POR_CLASE, conForma(CODIGO, 'un objeto'), 'objetos'),
  };
}

function matriz(x: unknown): MatrizValida {
  const tipo = (x as { tipo?: unknown } | null)?.tipo;
  if (tipo === 'sin_solucion') return { tipo, motivo: conForma(/^[a-z_]{1,40}$/, 'motivo de la matriz')(objeto(x, ['tipo', 'motivo'], 'la matriz').motivo) };
  const m = objeto(x, ['tipo', 'regla', 'grado', 'fuente'], 'la matriz');
  const f = objeto(m.fuente, ['cita', 'url'], 'la fuente');
  return {
    tipo: uno(m.tipo, ['solucion', 'grado_insuficiente'] as const, 'tipo de la matriz'), regla: conForma(/^SS-[A-Z0-9-]{1,40}$/, 'regla')(m.regla),
    grado: uno(m.grado, ['validada', 'probable', 'experimental'] as const, 'grado'),
    fuente: { cita: conForma(/^[^\n@]{1,300}$/, 'cita')(f.cita), url: conForma(/^https:\/\/[a-z0-9.-]+\/[A-Za-z0-9_./-]{0,200}$/, 'url')(f.url) },
  };
}

function triage(x: unknown): TriageValido {
  const t = objeto(x, ['sistema', 'modulo', 'transaccion', 'mensaje', 'pisoNomina', 'prioridad', 'matriz'], 'el triage');
  if (typeof t.pisoNomina !== 'boolean') throw falla('piso de nómina');
  return {
    sistema: uno(t.sistema, SISTEMAS, 'sistema'), modulo: talVez(/^[A-Z][A-Z-]{1,10}$/, 'módulo')(t.modulo), transaccion: talVez(CODIGO, 'transacción')(t.transaccion),
    mensaje: t.mensaje === null ? null : typeof t.mensaje === 'string' && (CODIGO.test(t.mensaje) || MENSAJE.test(t.mensaje)) ? t.mensaje : (() => { throw falla('mensaje'); })(),
    pisoNomina: t.pisoNomina, prioridad: uno(t.prioridad, ['no evaluada'] as const, 'prioridad'), matriz: matriz(t.matriz),
  };
}

/** Los tres avisos, siempre: matriz sintética, CLI no medido y D6. */
function avisos(x: unknown): string[] {
  const a = lista(x, 3, conForma(/^[^\n@]{1,400}$/, 'un aviso'), 'avisos');
  if (a.length !== 3 || !/sintética/.test(a[0]!) || !/no medido/.test(a[1]!) || !/^D6:/.test(a[2]!)) throw falla('los tres avisos');
  return a;
}

/** La salida de `ss-triage --correo`, solo si trae exactamente los campos permitidos, cada uno con su forma. */
export function validaInforme(x: unknown): InformeValido {
  const i = objeto(x, ['sistemas', 'sistemaPorque', 'lectura', 'partes', 'noLeidos', 'descartados', 'triage', 'avisos'], 'el informe');
  const sistemas = lista(i.sistemas, 2, (s) => uno(s, SISTEMAS, 'sistemas'), 'sistemas');
  if (!sistemas.length || new Set(sistemas).size !== sistemas.length) throw falla('sistemas');
  const noLeido = (y: unknown): NoLeido => { const n = objeto(y, ['tipo', 'motivo'], 'lo no leído'); return { tipo: uno(n.tipo, TIPOS_NO_LEIDOS, 'tipo no leído'), motivo: uno(n.motivo, MOTIVOS_NO_LEIDO, 'motivo') }; };
  return {
    sistemas, sistemaPorque: uno(i.sistemaPorque, POR_QUE_SISTEMA, 'por qué ese sistema'), lectura: uno(i.lectura, ['con huella', 'nada técnico legible'] as const, 'lectura'),
    partes: lista(i.partes, 41, parte, 'partes'), noLeidos: lista(i.noLeidos, 100, noLeido, 'lo no leído'),
    descartados: cifra(i.descartados, 'descartados') ?? (() => { throw falla('descartados'); })(), triage: lista(i.triage, 2, triage, 'el triage'), avisos: avisos(i.avisos),
  };
}

/** Del cliente: su espacio de nombres (Z, Y) o uno registrado (`/ACME/…`; los de SAP no se distinguen y van igual). */
const DEL_CLIENTE = /^[ZY]/;
/**
 * Lo que el agente ve de un código (C1 reducido, PRP-016): el nombre de un desarrollo del cliente es secreto suyo y
 * puede llevar el de una persona (`ZFI_JUAN_PEREZ` pasa los filtros de la huella), así que va enmascarado. Lo estándar
 * (`VA01`, `DBSQL_DUPLICATE_KEY_ERROR`, `V1 001`) pasa entero. El reporte guarda el nombre completo.
 */
export function enmascaraDelCliente(c: string | null): string | null {
  if (c === null) return null;
  if (c.startsWith('/')) return '/…/…';
  const clase = /^([A-Z][A-Z0-9]{1,3}) (\d{3})$/.exec(c);
  if (clase) return DEL_CLIENTE.test(clase[1]!) ? `${clase[1]![0]}… ${clase[2]}` : c;
  return DEL_CLIENTE.test(c) ? `${c[0]}…` : c;
}

/** El tipo de un adjunto que no se baja, por su extensión y de la lista cerrada: el nombre no sale. */
export function tipoPorExtension(nombre: string): NoLeido['tipo'] {
  const ext = /\.([a-z0-9]{1,5})$/i.exec(nombre)?.[1]?.toLowerCase() ?? '';
  const t = ({ jpeg: 'jpg', tif: 'tiff', htm: 'html' } as Record<string, string>)[ext] ?? ext;
  return (TIPOS_NO_LEIDOS as readonly string[]).includes(t) && t !== 'texto' ? (t as NoLeido['tipo']) : 'otro';
}
