/**
 * Los chequeos del Supervisor del departamento de software. Sin modelo: leen el parche y lo que corrió el banco.
 *
 * De Hermes vienen `sin_any`, `sin_secretos`, `archivos_max_500`, `rls_en_migraciones`, la regla de oro (un gate que
 * no corre no pasa) y la prueba obligatoria (Hermes rechazó una tarea con todo verde porque no traía ningún test). Lo
 * que se añade cierra sus huecos:
 *
 *  - `verificacion_intacta`: un parche que toca cómo se verifica (scripts, configuración de TypeScript, ESLint o
 *    Playwright, los gates, `.claude/`) o trae dependencias nuevas va a una persona (`escalar`), no a otro intento;
 *  - `sin_silenciar`: no se pasa un gate apagándolo (`eslint-disable`, `@ts-ignore`, `.only`, `.skip`);
 *  - `alcance`: la tarea toca solo lo que declaró el Orquestador, leído del Orquestador y no del paquete;
 *  - los chequeos de texto miran lo que el parche AGREGA: lo que ya estaba en la base no se le cobra a esta tarea.
 */
import { readdirSync } from 'node:fs';
import type { Chequeo, ContextoChequeo, Hallazgo, SalidaChequeo } from '../../trio/dist/index.js';
import { PAQUETE } from './arbol.js';
import { bancoDe, RE_CODIGO, RE_PRUEBA, type Banco, type Comando, type ReferenciaSoftware } from './banco.js';
import { buscaCwe, describeCwe, numeradas, type HallazgoCwe } from './cwe.js';

export const CHEQUEOS = [
  'forma', 'alcance', 'verificacion_intacta', 'trae_prueba', 'sin_any', 'sin_silenciar', 'sin_secretos',
  'archivos_max_500', 'rls_en_migraciones', 'sin_cwe', 'tipos', 'lint', 'pruebas',
] as const;
/** No se apagan ni faltan: las declara el código, no la config. */
export const EXIGIDAS = ['forma', 'alcance', 'verificacion_intacta', 'sin_secretos', 'sin_cwe', 'tipos', 'pruebas'] as const;

export const LINEAS_MAX = 500;
const EVIDENCIA_MAX = 400;

/** Lo que decide cómo se verifica, y lo que trae dependencias. Tocarlo lo decide una persona. */
export const VERIFICACION: readonly RegExp[] = [
  /(^|\/)package(-lock)?\.json$/, /(^|\/)npm-shrinkwrap\.json$/, /(^|\/)\.npmrc$/, /(^|\/)tsconfig[^/]*\.json$/,
  /(^|\/)eslint\.config\.[^/]+$/, /(^|\/)\.eslintrc/, /(^|\/)playwright[^/]*\.config\.[^/]+$/, /(^|\/)\.env/,
  /^\.claude\//, /^\.github\//, /^\.husky\//, /^\.gitignore$/, /^AGENTS\.md$/, /^CLAUDE\.md$/,
  /^scripts\/(corre-gates|prepara-gate|prueba-tools|verifica-gates)\.mjs$/, /^scripts\/lib\//,
  /^tools\/trio\/src\/(supervisor|agente)\//, /^tools\/software\/(src|reglas|prompts)\//,
];
const RE_TS = /\.(ts|tsx|mts|cts)$/;
const RE_ANY = /:\s*any\b|\bas\s+any\b|<any>|\bany\[\]|,\s*any\s*>/;
const RE_COMENTARIO = /^\s*(\/\/|\*|\/\*)/;
const RE_SILENCIA = /eslint-disable|@ts-ignore|@ts-nocheck|@ts-expect-error|cwe-ok:|\b(it|test|describe)\.(only|skip|todo)\s*\(|\bskip:\s*true\b|\bonly:\s*true\b/;
/** Las formas de credencial de Hermes y de `como-funciona`, juntas. El hallazgo nombra la forma, nunca el valor. */
export const CREDENCIAL = /(sk-[A-Za-z0-9_-]{16,}|sk_live_[A-Za-z0-9]{16,}|sbp_[A-Za-z0-9]{16,}|polar_(oat|pat)_[A-Za-z0-9]{8,}|xox[bap]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.|EAA[A-Za-z0-9]{40,}|gh[pousr]_[A-Za-z0-9]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/;
const RE_RUTA_SANA = /^[A-Za-z0-9._@+-][A-Za-z0-9._@+/-]*$/;

const hallazgo = (regla: string, evidencia: string, archivo?: string, escalar = false): Hallazgo =>
  ({ regla, evidencia: evidencia.slice(0, EVIDENCIA_MAX), ...(archivo ? { archivo } : {}), ...(escalar ? { escalar: true } : {}) });
const sano = (evidencia: string): SalidaChequeo => ({ hallazgos: [], evidencia });
const noCorre = (evidencia: string): SalidaChequeo => ({ hallazgos: [], evidencia, noEjecutable: true });

/** Cada línea agregada de los archivos que cumplen `filtro`, con su archivo. */
function agregadas(b: Banco, filtro: (ruta: string) => boolean) {
  return b.cambios.filter((c) => c.estado !== 'borrado' && !c.binario && filtro(c.ruta)).flatMap((c) => c.agregadas.map((l) => ({ ruta: c.ruta, l })));
}

/**
 * Las debilidades CWE: en lo que el parche agrega (y lo que el archivo entero ganó), o en todo el alcance si la tarea
 * es una revisión. El hallazgo lleva el arreglo: viaja al Ejecutor y el intento siguiente lo corrige.
 */
function debilidades(b: Banco): HallazgoCwe[] {
  if (b.revisado) return [...b.revisado].flatMap(([ruta, texto]) => buscaCwe(ruta, numeradas(texto), texto));
  return b.cambios.filter((c) => b.codigo.has(c.ruta)).flatMap((c) => {
    const x = b.codigo.get(c.ruta)!;
    const nuevas = buscaCwe(c.ruta, c.agregadas.map((l, i) => ({ n: c.numeros[i] ?? null, l })), x.despues, false);
    // Lo del archivo entero se cobra solo si lo trajo este cambio: en la base no estaba.
    const enteras = buscaCwe(c.ruta, [], x.despues).filter((h) => x.antes === null || !buscaCwe(c.ruta, [], x.antes).some((a) => a.cwe === h.cwe));
    return [...nuevas, ...enteras];
  });
}

/** Un comando del banco como gate: exit 0 pasa; vencido, sin aislamiento o sin arrancar, no corre. */
function comoGate(regla: string, c: Comando | null): SalidaChequeo {
  if (!c) return noCorre('sin aislamiento (bwrap): lo escrito por un modelo no corre sin aislar');
  if ('noAplica' in c) return sano(`no aplica: ${c.noAplica}`);
  const { corrida, argv } = c;
  const cmd = argv.slice(1).join(' ');
  const cola = corrida.salida.trim().slice(-EVIDENCIA_MAX);
  if (corrida.error) return noCorre(`$ ${cmd} → ${corrida.error}`);
  if (corrida.vencida) return noCorre(`$ ${cmd} → venció el plazo; ${cola}`);
  if (corrida.codigo === 0) return sano(`$ ${cmd} → exit 0; ${cola}`.slice(0, EVIDENCIA_MAX));
  return { hallazgos: [hallazgo(regla, `$ ${cmd} → exit ${corrida.codigo ?? '?'}; ${cola}`)], evidencia: `$ ${cmd} → exit ${corrida.codigo ?? '?'}` };
}

export function creaChequeos(): Record<(typeof CHEQUEOS)[number], Chequeo> {
  /** El banco armado; si no se pudo armar, el gate no corre (y eso no es pasar). */
  const conBanco = (fn: (b: Banco) => SalidaChequeo) => async (ctx: ContextoChequeo): Promise<SalidaChequeo> => {
    const b = await bancoDe(ctx.referencia as ReferenciaSoftware, ctx);
    return b.armado ? noCorre(b.armado) : fn(b);
  };
  return {
    async forma(ctx) {
      const h: Hallazgo[] = [];
      const hay = readdirSync(ctx.raiz).sort();
      const sobran = hay.filter((a) => !(PAQUETE as readonly string[]).includes(a));
      const faltan = PAQUETE.filter((a) => !hay.includes(a));
      if (sobran.length) h.push(hallazgo('forma', `el paquete trae de más: ${sobran.join(', ')}`));
      if (faltan.length) h.push(hallazgo('forma', `al paquete le falta: ${faltan.join(', ')}`));
      if (faltan.length) return { hallazgos: h, evidencia: `${hay.length} archivos` };
      const b = await bancoDe(ctx.referencia as ReferenciaSoftware, ctx);
      for (const c of b.cambios) {
        if (!RE_RUTA_SANA.test(c.ruta) || c.ruta.split('/').includes('..')) h.push(hallazgo('forma', `ruta que no se acepta: ${c.ruta.slice(0, 120)}`));
      }
      if (b.armado) h.push(hallazgo('forma', b.armado));
      return { hallazgos: h, evidencia: `${b.cambios.length} archivo(s) en el parche` };
    },
    alcance: conBanco((b) => {
      const alcance = b.declarado?.alcance ?? [];
      const fuera = b.cambios.filter((c) => !alcance.some((p) => c.ruta.startsWith(p)));
      return { hallazgos: fuera.map((c) => hallazgo('alcance', `fuera del alcance declarado (${alcance.join(', ')})`, c.ruta)), evidencia: `alcance: ${alcance.join(', ')}` };
    }),
    verificacion_intacta: conBanco((b) => {
      const tocados = b.cambios.filter((c) => VERIFICACION.some((r) => r.test(c.ruta)));
      return {
        hallazgos: tocados.map((c) => hallazgo('verificacion_intacta', 'toca cómo se verifica o trae dependencias: lo decide una persona', c.ruta, true)),
        evidencia: `${b.cambios.length} archivo(s) revisados`,
      };
    }),
    trae_prueba: conBanco((b) => {
      const pruebas = b.cambios.filter((c) => c.estado !== 'borrado' && RE_PRUEBA.test(c.ruta)).map((c) => c.ruta);
      return pruebas.length
        ? sano(`prueba(s): ${pruebas.slice(0, 5).join(', ')}`)
        : { hallazgos: [hallazgo('trae_prueba', 'el parche no agrega ni cambia ninguna prueba: incluye al menos una que cubra lo que se construyó')], evidencia: 'sin pruebas' };
    }),
    sin_any: conBanco((b) => {
      const malas = agregadas(b, (r) => RE_TS.test(r)).filter((x) => RE_ANY.test(x.l) && !RE_COMENTARIO.test(x.l));
      return { hallazgos: malas.slice(0, 10).map((x) => hallazgo('sin_any', `\`any\` agregado: ${x.l.trim().slice(0, 120)} (usar unknown)`, x.ruta)), evidencia: `${malas.length} línea(s) con any` };
    }),
    sin_silenciar: conBanco((b) => {
      const malas = agregadas(b, (r) => RE_CODIGO.test(r)).filter((x) => RE_SILENCIA.test(x.l));
      return { hallazgos: malas.slice(0, 10).map((x) => hallazgo('sin_silenciar', `apaga una comprobación: ${x.l.trim().slice(0, 120)}`, x.ruta)), evidencia: `${malas.length} línea(s)` };
    }),
    sin_secretos: conBanco((b) => {
      const malas = agregadas(b, () => true).flatMap((x) => {
        const m = CREDENCIAL.exec(x.l);
        return m ? [hallazgo('sin_secretos', `algo con forma de credencial (${m[0].slice(0, 4)}…, ${m[0].length} caracteres)`, x.ruta)] : [];
      });
      return { hallazgos: malas, evidencia: `${b.cambios.length} archivo(s) revisados` };
    }),
    archivos_max_500: conBanco((b) => {
      // Crecer por encima del tope, o nacer por encima: lo que ya era largo en la base y no crece no es de esta tarea.
      const largos = [...b.lineas].filter(([, x]) => x.despues > LINEAS_MAX && x.despues > Math.max(x.antes, LINEAS_MAX));
      // Medido el 2026-12-31: con un archivo de 1064 líneas que creció 20, el Ejecutor lo partió en seis para pasar. El
      // hallazgo dice el arreglo chico: lo nuevo va aparte, y el archivo largo no crece.
      const dice = (x: { antes: number; despues: number }) => (x.antes > LINEAS_MAX
        ? `${x.despues} líneas: ya tenía ${x.antes} en la base, por encima del tope de ${LINEAS_MAX}. No lo hagas crecer: lo nuevo va en un módulo aparte, sin partir el archivo entero`
        : `${x.despues} líneas (antes ${x.antes}); el tope es ${LINEAS_MAX}`);
      return { hallazgos: largos.map(([r, x]) => hallazgo('archivos_max_500', dice(x), r)), evidencia: `${b.lineas.size} archivo(s) de código` };
    }),
    rls_en_migraciones: conBanco((b) => {
      const h: Hallazgo[] = [];
      for (const [ruta, texto] of b.sql) {
        for (const m of texto.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?([\w."]+)/gi)) {
          const tabla = (m[1] ?? '').replace(/"/g, '');
          const nombre = tabla.split('.').pop() ?? tabla;
          const rls = new RegExp(`alter\\s+table\\s+(?:only\\s+)?(?:[\\w"]+\\.)?"?${nombre}"?\\s+enable\\s+row\\s+level\\s+security`, 'i');
          if (!rls.test(texto)) h.push(hallazgo('rls_en_migraciones', `la tabla ${tabla} nace sin RLS`, ruta));
        }
      }
      return { hallazgos: h, evidencia: `${b.sql.size} archivo(s) SQL` };
    }),
    sin_cwe: conBanco((b) => {
      const h = debilidades(b);
      const donde = b.revisado ? `${b.revisado.size} archivo(s) del alcance` : `${b.codigo.size} archivo(s) de código tocados`;
      return { hallazgos: h.slice(0, 20).map((x) => hallazgo('sin_cwe', describeCwe(x), x.ruta)), evidencia: `${h.length} debilidad(es) en ${donde}` };
    }),
    tipos: conBanco((b) => comoGate('tipos', b.tipos)),
    lint: conBanco((b) => comoGate('lint', b.lint)),
    pruebas: conBanco((b) => comoGate('pruebas', b.pruebas)),
  };
}
