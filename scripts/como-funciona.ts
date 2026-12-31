/**
 * El departamento `como-funciona` del trío, desde la terminal o desde la skill `/como-funciona`.
 *
 *   npm run como-funciona -- --pregunta "<pregunta>" [--angulo "<ángulo>"]… [--criticar] [--riesgo]
 *                            [--presupuesto <usd>] [--de-cero] [--ejecuta]
 *
 * Sin `--ejecuta` no llama a ningún modelo: dice qué plan saldría, con qué modelo cada tarea y con qué topes. Con
 * `--ejecuta`, el enjambre del trío lo reparte y cada tarea corre el agente de solo lectura del trío (CDC del
 * 2026-12-30), que gasta del plan del laboratorio; el gasto queda en `gasto.jsonl` y el informe en `informe.json`, en
 * la carpeta de la corrida. Un intento tras un rechazo retoma la conversación del anterior; `--de-cero` lo apaga.
 *
 * El modelo de cada clase sale de `routing-modelos.json` (C8): el nivel de la clase da el modelo del catálogo, y el
 * bloque `arnes` da su identificador en Claude Code. Una clase sin modelo en el arnés no corre: no hereda un default.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import catalogo from '../.claude/routing-modelos.json' with { type: 'json' };
import {
  CLASES, PARALELO_DEFAULT, PRESUPUESTOS_DEFAULT, RETOMAR_DEFAULT, TOPES_DEFAULT, armaTrio, esquemaEntrada, explica,
} from '../tools/como-funciona/dist/index.js';
import { ENTORNO_AHORRO, LECTURA_NEGADA, agenteClaude, detenTodos, type Uso } from '../tools/trio/dist/agente/index.js';
import { costeUsd, modeloPara, type ClaseDeTarea } from '../src/lib/ai/routing.ts';

const raizRepo = resolve(import.meta.dirname, '..');
const RUTA_TRABAJADOR = join(raizRepo, '.claude/skills/turno25-mode/trabajador.md');

const { values } = parseArgs({
  options: {
    pregunta: { type: 'string' }, angulo: { type: 'string', multiple: true }, criticar: { type: 'boolean' }, riesgo: { type: 'boolean' },
    intentos: { type: 'string' }, presupuesto: { type: 'string' }, 'de-cero': { type: 'boolean' }, salida: { type: 'string' }, ejecuta: { type: 'boolean' },
  },
});

/** La clase del routing → el identificador del modelo en el arnés. Lanza si no hay: nada hereda un default caro. */
export function modeloArnes(clase: string): string {
  if (!Object.hasOwn(catalogo.tareas, clase) || clase.startsWith('_')) throw new Error(`clase sin asignar en routing-modelos.json: ${clase}`);
  const { modelo } = modeloPara(clase as ClaseDeTarea);
  const id = Object.entries(catalogo.arnes.modelos).find(([, m]) => (m as { catalogo?: string }).catalogo === modelo)?.[0];
  if (!id) throw new Error(`la clase ${clase} usa ${modelo}, que no tiene identificador en el bloque arnes de routing-modelos.json`);
  return id;
}

const retomar = () => (values['de-cero'] ? false : RETOMAR_DEFAULT);

const costea = (clase: string, u: Uso) => costeUsd(clase as ClaseDeTarea, { entrada: u.entrada, salida: u.salida, cacheados: u.cacheLeida });

function plan(e: ReturnType<typeof esquemaEntrada.parse>): void {
  const fila = (papel: string, clase: string, n: number, tipo: keyof typeof PRESUPUESTOS_DEFAULT) =>
    console.log(`  ${papel.padEnd(12)} ×${n}  ${clase.padEnd(24)} → ${modeloArnes(clase).padEnd(28)} tope por llamada US$${PRESUPUESTOS_DEFAULT[tipo]}`);
  console.log(`pregunta: ${e.pregunta}`);
  console.log(`modo: ${e.modo}${e.riesgo ? ' (toca riesgo: los críticos no se abaratan)' : ''} · intentos por tarea: ${e.intentos_max}\n`);
  if (e.angulos.length) fila('explorador', CLASES.explorar, e.angulos.length, 'explorar');
  e.angulos.forEach((a, i) => console.log(`      ${i + 1}. ${a}`));
  fila('explicador', CLASES.explicar, 1, 'explicar');
  if (e.angulos.length) console.log('      cuando terminan los exploradores, con lo que el Supervisor les aprobó');
  if (e.modo === 'criticar') for (const c of e.riesgo ? CLASES.criticarConRiesgo : CLASES.criticar) fila('crítico', c, 1, 'criticar');
  console.log(`\nplan del enjambre: hasta ${PARALELO_DEFAULT} tareas a la vez; presupuesto US$${e.presupuesto_usd}, mirado antes de lanzar cada una; si una no pasa, las demás siguen`);
  console.log(`topes de la corrida (USD equivalentes de API): por tarea ${TOPES_DEFAULT.porTareaUsd}, total ${TOPES_DEFAULT.totalUsd}`);
  console.log(`agente: claude -p con Read, Grep y Glob; sin terminal, hooks, MCP ni skills; lectura negada a ${LECTURA_NEGADA.length} patrones (.env*, .git, worktrees, trayectorias, node_modules)`);
  console.log(`ahorro: ${Object.keys(ENTORNO_AHORRO).join(' y ')} (caché de cinco minutos, sin las instrucciones de la casa)`);
  console.log(`tras un rechazo: ${retomar() ? 'retoma la conversación y manda solo lo rechazado' : 'empieza de cero con el encargo entero'}`);
}

function claudeDisponible(): string | null {
  const r = spawnSync('claude', ['--version'], { encoding: 'utf8' });
  if (r.error) return `no arrancó claude: ${(r.error as NodeJS.ErrnoException).code ?? r.error.message}`;
  return r.status === 0 ? null : `claude --version salió con ${r.status}: ${(r.stderr ?? '').trim().slice(0, 200)}`;
}

async function principal(): Promise<number> {
  const r = esquemaEntrada.safeParse({
    pregunta: values.pregunta, angulos: values.angulo ?? [], modo: values.criticar ? 'criticar' : 'explicar', riesgo: Boolean(values.riesgo),
    ...(values.intentos ? { intentos_max: Number(values.intentos) } : {}),
    ...(values.presupuesto ? { presupuesto_usd: Number(values.presupuesto) } : {}),
  });
  if (!r.success) {
    console.error(`entrada inválida: ${r.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
    console.error('uso: npm run como-funciona -- --pregunta "<pregunta>" [--angulo "<ángulo>"]… [--criticar] [--riesgo] [--presupuesto <usd>] [--de-cero] [--ejecuta]');
    return 2;
  }
  if (!existsSync(RUTA_TRABAJADOR)) { console.error(`falta ${RUTA_TRABAJADOR}: cada encargo abre con él`); return 2; }
  plan(r.data);
  if (!values.ejecuta) { console.log('\nplan, sin llamar a ningún modelo. Con --ejecuta corre y gasta del plan del laboratorio.'); return 0; }

  const falla = claudeDisponible();
  if (falla) { console.error(falla); return 2; }
  const raiz = values.salida ? resolve(values.salida) : mkdtempSync(join(tmpdir(), 'como-funciona-'));
  mkdirSync(raiz, { recursive: true });
  const agente = agenteClaude({ repo: raizRepo });
  // Un Ctrl-C no deja agentes gastando solos, ni conversaciones guardadas.
  process.on('SIGINT', () => { detenTodos(); agente.cierra(); console.error('\ncortado: los agentes en vuelo se detuvieron'); process.exit(130); });
  const inicio = Date.now();
  const trio = armaTrio({
    repo: raizRepo, raiz, agente, modelo: modeloArnes, costea, trabajador: `Lee ${RUTA_TRABAJADOR} antes que nada.`, retomar: retomar(),
  });
  let inf;
  try {
    inf = await explica(trio, r.data);
  } finally {
    agente.cierra();
  }
  writeFileSync(join(raiz, 'informe.json'), `${JSON.stringify({ ...inf, duracionS: Math.round((Date.now() - inicio) / 1000) }, null, 1)}\n`);

  console.log(`\nfase: ${inf.fase}${inf.rechazo ? ` · ${inf.rechazo}` : ''} · ${Math.round((Date.now() - inicio) / 1000)} s`);
  if (inf.enjambre?.motivo) console.log(`plan ${inf.enjambre.estado}: ${inf.enjambre.motivo}`);
  const usd = (x: number | null) => (x === null ? 'sin dato' : `US$${x.toFixed(4)}`);
  for (const t of inf.tareas) {
    console.log(`  ${t.estado === 'aprobada' ? '✔' : '✖'} ${t.tipo.padEnd(9)} ${t.estado} en ${t.intentos} intento(s)${t.motivo ? ` · ${t.motivo}` : ''}`);
    if (t.intentosGasto.length > 1) for (const x of t.intentosGasto) console.log(`      intento ${x.intento}: ${x.llamadas} llamada(s), ${usd(x.proveedorUsd)} según claude`);
  }
  if (inf.explicacion) console.log(`\nexplicación: ${inf.explicacion}`);
  for (const t of inf.tareas.filter((x) => x.tipo === 'criticar' && x.archivos.length)) console.log(`crítica: ${t.archivos[0]}`);
  const g = inf.gasto;
  console.log(`\ngasto: ${g.llamadas} llamada(s), US$${g.usd.toFixed(4)} por las tarifas del routing, US$${g.proveedorUsd.toFixed(4)} según claude${g.filasSinCosto ? ` (${g.filasSinCosto} sin dato de uso: el total no está completo)` : ''}`);
  console.log(`informe: ${join(raiz, 'informe.json')}`);
  return inf.fase === 'lista' ? 0 : 1;
}

principal().then((c) => { process.exitCode = c; }, (e: unknown) => { console.error(e instanceof Error ? e.message : String(e)); process.exitCode = 1; });
