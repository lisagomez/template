/**
 * El SUPERVISOR independiente (fase 11), sobre el motor del Supervisor del trío (`creaSupervisor`): juzga el paquete
 * de la estrategia que está en disco con las reglas de `reglas/growth.json`, y NO le cree al ejecutor: los números
 * permitidos, las promesas, la elección registrada y los huecos salen de su `referencia`, que se re-ejecuta desde el
 * expediente. Un chequeo que no puede correr no pasa (lo garantiza el motor del trío).
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cargaReglas, creaSupervisor, type Chequeo, type ContextoChequeo, type SalidaChequeo, type Supervisor } from '../../../trio/dist/index.js';
import type { ValorVerificado } from '../../../crecimiento-demostrado/dist/index.js';
import { verificaTexto, type Estrategia } from '../estrategia/estrategia.js';

export interface ReferenciaGrowth {
  readonly permitidos: readonly ValorVerificado[];
  readonly promesas: readonly string[];
  readonly marcaPropia: string;
  readonly marcasAjenas: readonly string[];
  /** Lo que dijeron terceros (segmentos de reunión, respuestas literales): no sale en el paquete (C4). */
  readonly literalesDeTerceros: readonly string[];
  readonly eleccion: { readonly opcion: string; readonly cita: string } | null;
  readonly opcionesMarcadas: readonly string[];
  readonly huecos: number;
  /** Los nombres propios del inquilino (pueden llevar dígitos): no son cifras. */
  readonly nombres: readonly string[];
}

const ok = (evidencia: string): SalidaChequeo => ({ hallazgos: [], evidencia });
const mal = (regla: string, evidencia: string): SalidaChequeo => ({ hallazgos: [{ regla, evidencia: evidencia.slice(0, 380) }], evidencia: evidencia.slice(0, 380) });

function paquete(ctx: ContextoChequeo): Estrategia | null {
  if (!ctx.archivos.includes('estrategia.json')) return null;
  return JSON.parse(readFileSync(join(ctx.raiz, 'estrategia.json'), 'utf8'), (_k, v) => (typeof v === 'string' && /^bigint:-?\d+$/.test(v) ? BigInt(v.slice(7)) : v)) as Estrategia;
}

const conReferencia = (nombre: string, f: (e: Estrategia, r: ReferenciaGrowth) => SalidaChequeo): Chequeo => (ctx) => {
  const e = paquete(ctx);
  const r = ctx.referencia as ReferenciaGrowth | null;
  if (!e || !r) return { hallazgos: [], evidencia: `${nombre}: sin paquete o sin referencia`, noEjecutable: true };
  return f(e, r);
};

const PROMESA = /(?<![\p{L}\p{N}_])(garantiza\p{L}*|te prometemos|le prometemos|asegura\p{L}*|el mejor|la mejor|único|única|sin riesgo|duplica\p{L}*|triplica\p{L}*)(?![\p{L}\p{N}_])/iu;
const IDENTIFICADORES = [/\b[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}\b/, /[\w.+-]+@[\w-]+\.[\w.]+/, /\b\d{10}\b/, /\+52\s?\d/];

export const CHEQUEOS_GROWTH: Readonly<Record<string, Chequeo>> = {
  cifra_derivada: conReferencia('cifra_derivada', (e, r) => {
    const v = verificaTexto(e.texto, r.permitidos, true, r.nombres);
    const h = verificaTexto(e.textoHipotesis, r.permitidos, true, r.nombres);
    const bloqueos = [...(v.ok ? [] : v.bloqueos), ...(h.ok ? [] : h.bloqueos)].filter((b) => !/causal/.test(b.motivo));
    return bloqueos.length ? mal('cifra_derivada', bloqueos.map((b) => `«${b.crudo}»: ${b.motivo}`).join('; ')) : ok('todas las cifras están en los hechos re-ejecutados');
  }),
  causal_con_experimento: conReferencia('causal_con_experimento', (e, r) => {
    const v = verificaTexto(e.texto, r.permitidos, false, r.nombres);
    const causal = v.ok ? [] : v.bloqueos.filter((b) => /causal/.test(b.motivo));
    const sinExp = e.experimentos.filter((x) => !x.metrica.trim() || !x.regla.trim() || x.duracionSemanas <= 0).map((x) => x.id);
    if (causal.length) return mal('causal_con_experimento', `lenguaje causal fuera de una hipótesis: «${causal[0]!.crudo}»`);
    if (sinExp.length) return mal('causal_con_experimento', `hipótesis sin experimento: ${sinExp.join(', ')}`);
    return ok('lo causal solo vive en hipótesis con experimento');
  }),
  promesa_con_fuente: conReferencia('promesa_con_fuente', (e, r) => {
    const frases = `${e.texto}\n${e.posicionamiento}`.split(/(?<=[.!?\n])\s*/);
    const malas = frases.filter((f) => PROMESA.test(f) && !r.promesas.some((p) => p.includes(f.trim()) || f.includes(p)));
    return malas.length ? mal('promesa_con_fuente', `promesa sin fuente: «${malas[0]!.trim()}»`) : ok('sin promesas fuera de las del cliente');
  }),
  dato_fuera_de_perimetro: conReferencia('dato_fuera_de_perimetro', (e, r) => {
    const todo = `${e.texto}\n${e.textoHipotesis}\n${e.posicionamiento}`;
    const literal = r.literalesDeTerceros.find((l) => l.length >= 24 && todo.includes(l));
    if (literal) return mal('dato_fuera_de_perimetro', `cita literal de un tercero en el paquete: «${literal.slice(0, 60)}…»`);
    const id = IDENTIFICADORES.find((x) => x.test(todo));
    return id ? mal('dato_fuera_de_perimetro', `identificador de una persona o empresa en el paquete (${id.source})`) : ok('sin datos de terceros en el paquete');
  }),
  marca_del_inquilino: conReferencia('marca_del_inquilino', (e, r) => {
    const ajena = r.marcasAjenas.find((m) => e.texto.includes(m) || e.marca === m);
    if (ajena) return mal('marca_del_inquilino', `aparece la marca de otro inquilino: «${ajena}»`);
    return e.marca === r.marcaPropia && e.texto.includes(r.marcaPropia) ? ok(`con la marca de su inquilino: ${r.marcaPropia}`) : mal('marca_del_inquilino', 'el paquete no lleva la marca de su inquilino');
  }),
  eleccion_de_quien_decide: conReferencia('eleccion_de_quien_decide', (e, r) => {
    const t = e.terminos;
    if (t.estado !== 'escogida') return ok(`términos ${t.estado}: no se presentan como escogidos`);
    if (!r.eleccion) return mal('eleccion_de_quien_decide', `«${t.opcion}» se presenta como escogida y no hay elección registrada`);
    if (r.eleccion.opcion !== t.opcion || r.eleccion.cita !== t.cita) return mal('eleccion_de_quien_decide', `la elección del paquete no es la registrada (${r.eleccion.opcion})`);
    if (r.opcionesMarcadas.includes(t.opcion) && !/bajo su piso/.test(e.texto)) return mal('eleccion_de_quien_decide', `«${t.opcion}» deja a un eslabón bajo su piso y el texto no lo dice`);
    return ok('la elección es la de quien decide, con su cita');
  }),
  huecos_dichos: conReferencia('huecos_dichos', (e, r) => (e.huecos.length >= r.huecos ? ok(`${e.huecos.length} huecos dichos`) : mal('huecos_dichos', `el paquete dice ${e.huecos.length} huecos y el expediente tiene ${r.huecos}`))),
};

const DIR_REGLAS = fileURLToPath(new URL('../../reglas/', import.meta.url));

export function supervisorGrowth(volumen: string, referencia: (inquilino: string | null) => ReferenciaGrowth | null, chequeos: Readonly<Record<string, Chequeo>> = CHEQUEOS_GROWTH): Supervisor {
  const reglas = cargaReglas(DIR_REGLAS, { chequeos: new Set(Object.keys(chequeos)) });
  return creaSupervisor({ reglas, chequeos, volumen, referencia: (inq) => referencia(inq) });
}

/** Escribe el paquete que juzga el supervisor (los bigint de los permitidos viajan como texto). */
export function escribePaquete(volumen: string, inquilino: string, taskId: string, e: Estrategia): string {
  const rel = `${inquilino}/${taskId}`;
  mkdirSync(join(volumen, rel), { recursive: true });
  writeFileSync(join(volumen, rel, 'estrategia.json'), JSON.stringify(e, (_k, v) => (typeof v === 'bigint' ? `bigint:${v}` : v), 2));
  return rel;
}
