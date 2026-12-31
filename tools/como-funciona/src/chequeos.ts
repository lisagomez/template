/**
 * Los chequeos del Supervisor: sin modelo, sobre el paquete que dejó el Ejecutor y sobre el repo que el Supervisor
 * lee de su lado (`referencia.repo`), nunca del paquete. Una cita que no dice lo que el motor afirma se rechaza: el
 * motor no puede convencer a nadie, solo apuntar a donde mirar.
 *
 * Lo que NO comprueban: que la explicación diga lo que el código hace. Eso es juicio (`explicacion_fiel`, inactiva):
 * lo hace quien lidera y el laboratorio, con las citas ya comprobadas en la mano.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, resolve, sep } from 'node:path';
import type { Chequeo, ContextoChequeo, Hallazgo, SalidaChequeo } from '../../trio/dist/index.js';
import { ARCHIVOS, ESQUEMAS, citasDe, esquemaExplicacion, tipoDeTarea, type Cita, type Tipo } from './contrato.js';

export const CHEQUEOS = ['solo_lo_suyo', 'forma', 'citas_existen', 'etiquetas_honestas', 'sin_secretos'] as const;
/** Las que no pueden faltar ni apagarse: las declara el código, no la configuración. */
export const EXIGIDAS = ['forma', 'citas_existen', 'sin_secretos'] as const;

/** Cuántas líneas de holgura tiene una cita: el literal puede estar un par de líneas arriba o abajo. */
export const HOLGURA = 2;
const BYTES_MAX = 2_000_000;
/** Con forma de credencial viva: llaves de API, JWT, tokens de Meta y de GitHub, llaves privadas. */
const CREDENCIAL = /(sk-[A-Za-z0-9_-]{20,}|sk_live_[A-Za-z0-9]{16,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.|EAA[A-Za-z0-9]{40,}|gh[pousr]_[A-Za-z0-9]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/;
const RUTA_PROHIBIDA = /(^|\/)(\.env[^/]*|\.git)(\/|$)|(^|\/)\.claude\/worktrees\/|^trayectorias\/datos\//;

export interface Referencia { readonly repo: string }

const hallazgo = (regla: string, evidencia: string, archivo?: string): Hallazgo => ({ regla, evidencia, ...(archivo ? { archivo } : {}) });

function repoDe(ctx: ContextoChequeo): string | null {
  const r = ctx.referencia as Partial<Referencia> | null;
  return r && typeof r.repo === 'string' ? resolve(r.repo) : null;
}

/** El artefacto validado del paquete, o por qué no lo hay. */
export function leeArtefacto(raiz: string, tipo: Tipo): { ok: true; dato: Parameters<typeof citasDe>[1]; markdown: string | null } | { ok: false; motivo: string } {
  try {
    if (tipo === 'explicar') {
      const markdown = readFileSync(join(raiz, 'explicacion.md'), 'utf8');
      const resto = JSON.parse(readFileSync(join(raiz, 'afirmaciones.json'), 'utf8')) as Record<string, unknown>;
      const r = esquemaExplicacion.safeParse({ ...resto, markdown });
      return r.success ? { ok: true, dato: r.data, markdown } : { ok: false, motivo: r.error.issues.slice(0, 3).map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
    }
    const archivo = ARCHIVOS[tipo][0]!;
    const r = ESQUEMAS[tipo].safeParse(JSON.parse(readFileSync(join(raiz, archivo), 'utf8')));
    return r.success ? { ok: true, dato: r.data, markdown: null } : { ok: false, motivo: r.error.issues.slice(0, 3).map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
  } catch (e) {
    return { ok: false, motivo: e instanceof Error ? e.message : String(e) };
  }
}

const sinTipo = (ctx: ContextoChequeo): SalidaChequeo => ({ hallazgos: [{ regla: 'tipo', evidencia: `tarea sin tipo conocido: ${ctx.taskId}`, escalar: true }], evidencia: ctx.taskId });

const soloLoSuyo: Chequeo = (ctx) => {
  const tipo = tipoDeTarea(ctx.taskId);
  if (!tipo) return sinTipo(ctx);
  const esperados = ARCHIVOS[tipo];
  const h = [
    ...ctx.archivos.filter((a) => !esperados.includes(a)).map((a) => hallazgo('solo_lo_suyo', `sobra ${a}`, a)),
    ...esperados.filter((a) => !ctx.archivos.includes(a)).map((a) => hallazgo('solo_lo_suyo', `falta ${a}`)),
  ];
  return { hallazgos: h, evidencia: `${ctx.archivos.join(', ') || '(vacío)'} contra ${esperados.join(', ')}` };
};

const SECCIONES_EXPLICACION = [/^##\s+Resumen/im, /^##\s+C[oó]mo funciona/im];

const forma: Chequeo = (ctx) => {
  const tipo = tipoDeTarea(ctx.taskId);
  if (!tipo) return sinTipo(ctx);
  const a = leeArtefacto(ctx.raiz, tipo);
  if (!a.ok) return { hallazgos: [hallazgo('forma', `el artefacto no tiene la forma del contrato: ${a.motivo}`)], evidencia: tipo };
  const faltan = a.markdown === null ? [] : SECCIONES_EXPLICACION.filter((re) => !re.test(a.markdown!)).map((re) => re.source);
  return { hallazgos: faltan.map((f) => hallazgo('forma', `a la explicación le falta la sección ${f}`, 'explicacion.md')), evidencia: `${tipo}: contrato válido` };
};

/** ¿Dónde dice el archivo el literal? `null` si no lo dice en ninguna línea. */
function lineaDelLiteral(lineas: readonly string[], literal: string): number | null {
  const i = lineas.findIndex((l) => l.includes(literal));
  return i < 0 ? null : i + 1;
}

/** Las líneas del archivo citado, o por qué no se lee. */
function leeCitado(repo: string, archivo: string): string[] | string {
  if (isAbsolute(archivo) || archivo.split(/[\\/]/).includes('..')) return 'ruta fuera del repo';
  if (RUTA_PROHIBIDA.test(archivo)) return 'ruta que no se lee';
  const ruta = resolve(repo, archivo);
  if (!ruta.startsWith(repo + sep)) return 'ruta fuera del repo';
  if (!existsSync(ruta) || !statSync(ruta).isFile()) return 'el archivo no existe';
  if (statSync(ruta).size > BYTES_MAX) return 'archivo demasiado grande para citarlo';
  return readFileSync(ruta, 'utf8').split('\n');
}

/**
 * La línea donde el archivo dice el literal, la más cercana a la citada; `null` si no lo dice o no se lee. Los modelos
 * copian bien el texto y numeran mal las líneas: el motor corrige el número antes de entregar, y el Supervisor igual
 * vuelve a comprobar la cita entera.
 */
export function lineaReal(repo: string, c: Cita): number | null {
  const lineas = leeCitado(resolve(repo), c.archivo);
  if (typeof lineas === 'string') return null;
  const literal = c.literal.trim();
  let mejor: number | null = null;
  lineas.forEach((l, i) => { if (l.includes(literal) && (mejor === null || Math.abs(i + 1 - c.linea) < Math.abs(mejor - c.linea))) mejor = i + 1; });
  return mejor;
}

/** Comprueba una cita contra el repo. Devuelve el hallazgo, o `null` si la cita es cierta. */
export function compruebaCita(repo: string, c: Cita): string | null {
  const donde = `${c.archivo}:${c.linea}`;
  const lineas = leeCitado(repo, c.archivo);
  if (typeof lineas === 'string') return `${donde}: ${lineas}`;
  const literal = c.literal.trim();
  if (c.linea > lineas.length) return `${donde}: el archivo tiene ${lineas.length} líneas`;
  const desde = Math.max(0, c.linea - 1 - HOLGURA);
  if (lineas.slice(desde, c.linea + HOLGURA).some((l) => l.includes(literal))) return null;
  const real = lineaDelLiteral(lineas, literal);
  if (real) return `${donde} no dice «${literal.slice(0, 80)}»: está en la línea ${real}`;
  const juntas = juntaLineas(lineas, literal, c.linea);
  if (juntas) return `${donde}: el literal junta varias líneas (empieza en la ${juntas}); cita un trozo de una sola línea`;
  return `${donde}: el archivo no dice «${literal.slice(0, 80)}» en ninguna línea`;
}

/** ¿El literal es varias líneas seguidas pegadas en una? Devuelve dónde empieza, para que el reintento lo corrija. */
function juntaLineas(lineas: readonly string[], literal: string, cerca: number): number | null {
  const plano = (s: string) => s.replace(/\s+/g, ' ').trim();
  const buscado = plano(literal);
  const desde = Math.max(0, cerca - 1 - 20);
  for (let i = desde; i < Math.min(lineas.length, cerca + 20); i += 1) {
    const desdeAqui = plano(lineas.slice(i, i + 6).join(' ')).includes(buscado);
    // Empieza en `i` si lo contiene el tramo que arranca aquí, pero ya no el que arranca en la siguiente.
    if (desdeAqui && !plano(lineas.slice(i + 1, i + 7).join(' ')).includes(buscado)) return i + 1;
  }
  return null;
}

const citasExisten: Chequeo = (ctx) => {
  const tipo = tipoDeTarea(ctx.taskId);
  if (!tipo) return sinTipo(ctx);
  const repo = repoDe(ctx);
  if (!repo) return { hallazgos: [], evidencia: 'sin repo de referencia', noEjecutable: true };
  const a = leeArtefacto(ctx.raiz, tipo);
  if (!a.ok) return { hallazgos: [], evidencia: `sin artefacto válido: ${a.motivo}`, noEjecutable: true };
  const citas = citasDe(tipo, a.dato);
  const h = citas.map((c) => compruebaCita(repo, c)).filter((x): x is string => x !== null).map((e) => hallazgo('citas_existen', e));
  return { hallazgos: h, evidencia: `${citas.length} citas, ${h.length} no se sostienen` };
};

const etiquetasHonestas: Chequeo = (ctx) => {
  const tipo = tipoDeTarea(ctx.taskId);
  if (!tipo) return sinTipo(ctx);
  const a = leeArtefacto(ctx.raiz, tipo);
  if (!a.ok) return { hallazgos: [], evidencia: `sin artefacto válido: ${a.motivo}`, noEjecutable: true };
  if (tipo === 'criticar') {
    const c = a.dato as { sano: boolean; hallazgos: unknown[] };
    const h = c.sano && c.hallazgos.length > 0 ? [hallazgo('etiquetas_honestas', `dice «sano» y trae ${c.hallazgos.length} hallazgos`)] : [];
    return { hallazgos: h, evidencia: `${c.hallazgos.length} hallazgos, sano: ${c.sano}` };
  }
  const afirmaciones = (a.dato as { afirmaciones: { texto: string; etiqueta: string; citas: unknown[] }[] }).afirmaciones;
  const h = afirmaciones.filter((x) => x.etiqueta === 'medido' && x.citas.length === 0)
    .map((x) => hallazgo('etiquetas_honestas', `«medido» sin cita: ${x.texto.slice(0, 100)}`));
  return { hallazgos: h, evidencia: `${afirmaciones.length} afirmaciones` };
};

const sinSecretos: Chequeo = (ctx) => {
  const h: Hallazgo[] = [];
  for (const a of ctx.archivos) {
    const m = readFileSync(join(ctx.raiz, a), 'utf8').match(CREDENCIAL);
    // El hallazgo nombra la forma, nunca el valor: el veredicto viaja y se guarda.
    if (m) h.push(hallazgo('sin_secretos', `algo con forma de credencial (${m[0].slice(0, 4)}…, ${m[0].length} caracteres)`, a));
  }
  return { hallazgos: h, evidencia: `${ctx.archivos.length} archivos revisados` };
};

export function creaChequeos(): Record<(typeof CHEQUEOS)[number], Chequeo> {
  return { solo_lo_suyo: soloLoSuyo, forma, citas_existen: citasExisten, etiquetas_honestas: etiquetasHonestas, sin_secretos: sinSecretos };
}
