/**
 * El departamento de software del trío, desde la terminal o desde la skill `/software`.
 *
 *   npm run software -- --objetivo "<qué>" --criterio "<criterio>"… --herramienta <tools/x>… [--notas "<contexto>"]
 *                       [--entrada plan.json] [--clase <clase>] [--presupuesto <usd>] [--intentos <n>] [--base <ref>]
 *                       [--de-cero] [--salida <carpeta>] [--ejecuta]
 *   npm run software -- --revisa-cwe --herramienta <x>… [--presupuesto <usd>] [--auto] [--ejecuta]
 *   npm run software -- --concreta <carpeta de la corrida> --huella <12+ caracteres> [--rama software/<nombre>]
 *
 * `--revisa-cwe` busca las debilidades CWE de esas herramientas en la base, sin modelo y sin gastar, y con `--ejecuta`
 * manda a arreglarlas: el Supervisor vuelve a buscarlas en todo su código y no aprueba mientras quede alguna.
 * `--auto` concreta sola la entrega aprobada en una rama local (reversible, no publica nada).
 *
 * Sin `--ejecuta` no llama a ningún modelo: dice qué plan saldría, con qué modelo cada tarea, con qué topes y qué juzga
 * el Supervisor. Con `--ejecuta`, el enjambre del trío lo reparte: cada tarea la escribe el agente de escritura del
 * trío en su árbol de git (CDC del 2026-12-31), y el Supervisor la juzga aislado. Gasta del plan del laboratorio; el
 * gasto queda en `gasto.jsonl` y el informe en `informe.json`, en la carpeta de la corrida.
 *
 * Aprobado no es concretado. `--concreta` crea la rama local con la entrega, solo con la huella que aprobó una persona;
 * nunca hace push ni toca la rama actual. Publicarla sigue el flujo de siempre: validate completo, push y PR.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import {
  NO_DETECTABLES, PARALELO_DEFAULT, TOPES_DEFAULT, armaTrio, bwrapDisponible, cargaReglasSoftware, concreta, construye, describeCwe, ejecutaAislado,
  entradaDeRevision, escaneaBase, esquemaEntrada, planDe, resuelveBase, type Entrada, type Informe,
} from '../tools/software/dist/index.js';
import { ESCRITURA_NEGADA, ENTORNO_AHORRO, LECTURA_NEGADA, agenteClaude, detenTodos } from '../tools/trio/dist/agente/index.js';
import { costeaUso, modeloArnes } from './lib/arnes.ts';

const raizRepo = resolve(import.meta.dirname, '..');
const TRABAJADOR = '.claude/skills/turno25-mode/trabajador.md';
const RUTA_TRABAJADOR = join(raizRepo, TRABAJADOR);
const USO = 'uso: npm run software -- --objetivo "<qué>" --criterio "<criterio>"… --herramienta <x>… [--entrada plan.json] [--presupuesto <usd>] [--auto] [--ejecuta]\n'
  + '     npm run software -- --revisa-cwe --herramienta <x>… [--auto] [--ejecuta]\n'
  + '     npm run software -- --concreta <carpeta> --huella <12+ caracteres> [--rama software/<nombre>]';

const { values } = parseArgs({
  options: {
    objetivo: { type: 'string' }, criterio: { type: 'string', multiple: true }, herramienta: { type: 'string', multiple: true },
    notas: { type: 'string' }, entrada: { type: 'string' }, clase: { type: 'string' }, presupuesto: { type: 'string' },
    intentos: { type: 'string' }, base: { type: 'string' }, 'de-cero': { type: 'boolean' }, salida: { type: 'string' },
    ejecuta: { type: 'boolean' }, concreta: { type: 'string' }, huella: { type: 'string' }, rama: { type: 'string' },
    'revisa-cwe': { type: 'boolean' }, auto: { type: 'boolean' },
  },
});

const herramientas = () => (values.herramienta ?? []).map((h) => h.replace(/^tools\//, '').replace(/\/$/, ''));

/** La revisión: escanea la base y arma la entrada; `null` si no hay nada que arreglar. Sin modelo. */
function revision(): Record<string, unknown> | null | string {
  const hs = herramientas();
  if (!hs.length || hs.length > 4) return 'la revisión pide de 1 a 4 --herramienta';
  const base = resuelveBase(raizRepo, values.base ?? 'HEAD');
  const encontradas = escaneaBase(raizRepo, base, hs);
  console.log(`revisión CWE de ${hs.map((h) => `tools/${h}`).join(', ')} en ${base.slice(0, 12)}: ${encontradas.length} debilidad(es) detectable(s)`);
  for (const h of encontradas.slice(0, 40)) console.log(`  ${h.ruta}: ${describeCwe(h)}`.slice(0, 260));
  if (encontradas.length > 40) console.log(`  … y ${encontradas.length - 40} más`);
  console.log('no se buscan con un patrón (las juzga una persona):');
  for (const x of NO_DETECTABLES) console.log(`  ${x.cwe.join(', ')}: ${x.motivo}`);
  return entradaDeRevision(encontradas, base, {
    ...(values.presupuesto ? { presupuesto_usd: Number(values.presupuesto) } : {}),
    ...(values.intentos ? { intentos_max: Number(values.intentos) } : {}),
  });
}

function entrada(): ReturnType<typeof esquemaEntrada.safeParse> {
  const archivo = values.entrada ? (JSON.parse(readFileSync(resolve(values.entrada), 'utf8')) as Record<string, unknown>) : {};
  return esquemaEntrada.safeParse({
    ...archivo,
    ...(values.objetivo ? { objetivo: values.objetivo } : {}),
    ...(values.criterio ? { criterios_aceptacion: values.criterio } : {}),
    ...(values.herramienta ? { herramientas: herramientas() } : {}),
    ...(values.notas ? { notas: values.notas } : {}),
    ...(values.clase ? { clase: values.clase } : {}),
    ...(values.presupuesto ? { presupuesto_usd: Number(values.presupuesto) } : {}),
    ...(values.intentos ? { intentos_max: Number(values.intentos) } : {}),
    base: resuelveBase(raizRepo, values.base ?? (typeof archivo.base === 'string' ? archivo.base : 'HEAD')),
  });
}

function plan(e: Entrada, aislado: boolean): void {
  const s = { id: 'solicitud', inquilino: 'laboratorio', departamento: 'software', fase: 'nueva', tareas: [], datos: {} } as unknown as Parameters<typeof planDe>[0];
  const { plan: p, entrega } = planDe(s, e, PARALELO_DEFAULT);
  console.log(`objetivo: ${e.objetivo}`);
  console.log(`base: ${e.base.slice(0, 12)} · alcance: ${e.herramientas.map((h) => `tools/${h}/`).join(', ')} · intentos por tarea: ${e.intentos_max}\n`);
  for (const t of p.sub_tareas) {
    const c = t.contexto as { tipo: string; clase: string };
    const modelo = c.tipo === 'integrar' ? 'sin modelo (git apply en orden)' : modeloArnes(c.clase);
    console.log(`  ${t.task_id === entrega ? '★' : '·'} ${c.tipo.padEnd(11)} ${c.clase.padEnd(20)} → ${modelo}`);
    console.log(`      ${t.objetivo.slice(0, 110)}${t.depende_de?.length ? `\n      depende de: ${t.depende_de.join(', ')}` : ''}`);
  }
  console.log(`\nplan del enjambre: hasta ${p.fan_out_max} tareas a la vez; presupuesto US$${p.presupuesto_usd}, mirado antes de lanzar cada una; si una no pasa, se detiene`);
  console.log(`topes de la corrida (USD equivalentes de API): por tarea ${TOPES_DEFAULT.porTareaUsd}, total ${TOPES_DEFAULT.totalUsd}`);
  console.log(`agente: claude -p de escritura en su árbol; sin terminal, hooks, MCP ni skills; lectura negada a ${LECTURA_NEGADA.length} patrones y escritura a ${ESCRITURA_NEGADA.length} (package.json, configuración, .claude, .git…)`);
  console.log(`ahorro: ${Object.keys(ENTORNO_AHORRO).join(' y ')} · tras un rechazo: ${values['de-cero'] ? 'empieza de cero' : 'retoma la conversación en el mismo árbol'}`);
  const reglas = cargaReglasSoftware();
  console.log(`\nSupervisor (${reglas.gates.filter((g) => g.activo).length} gates): ${reglas.gates.filter((g) => g.activo).map((g) => g.regla).join(', ')}`);
  for (const g of reglas.gates.filter((x) => !x.activo)) console.log(`  inactivo: ${g.regla} — ${g.descripcion ?? ''}`.slice(0, 200));
  console.log(`aislamiento (bwrap, sin red, sin carpeta personal, entorno vacío): ${aislado ? 'disponible' : 'NO disponible: no se corre nada'}`);
}

function claudeDisponible(): string | null {
  const r = spawnSync('claude', ['--version'], { encoding: 'utf8' });
  if (r.error) return `no arrancó claude: ${(r.error as NodeJS.ErrnoException).code ?? r.error.message}`;
  return r.status === 0 ? null : `claude --version salió con ${r.status}: ${(r.stderr ?? '').trim().slice(0, 200)}`;
}

function reporta(inf: Informe, raiz: string, segundos: number): void {
  console.log(`\nfase: ${inf.fase}${inf.rechazo ? ` · ${inf.rechazo}` : ''} · ${segundos} s`);
  if (inf.enjambre?.motivo) console.log(`plan ${inf.enjambre.estado}: ${inf.enjambre.motivo}`);
  const usd = (x: number | null) => (x === null ? 'sin dato' : `US$${x.toFixed(4)}`);
  for (const t of inf.tareas) {
    console.log(`  ${t.estado === 'aprobada' ? '✔' : '✖'} ${t.task_id} ${t.estado} en ${t.intentos} intento(s)${t.motivo ? ` · ${t.motivo.slice(0, 300)}` : ''}`);
    for (const x of t.intentosGasto) console.log(`      intento ${x.intento}: ${x.llamadas} llamada(s), ${usd(x.proveedorUsd)} según claude`);
    for (const h of t.ultimosHallazgos) console.log(`      último hallazgo: ${h.replace(/\s+/g, ' ').slice(0, 300)}`);
  }
  if (inf.entrega) {
    console.log(`\nentrega aprobada por el Supervisor, ESPERA A UNA PERSONA: huella ${inf.entrega.huella.slice(0, 12)}`);
    for (const a of inf.entrega.archivos) console.log(`  ${a}`);
    console.log(`paquete: ${inf.entrega.paquete}`);
    console.log(values.auto
      ? 'con --auto se concreta sola en una rama local; publicar (push y PR) y fusionar siguen siendo de una persona'
      : 'aprobado no es concretado: con el sí de una persona a esa huella, --concreta crea la rama local; nada se publica');
  }
  const g = inf.gasto;
  console.log(`\ngasto: ${g.llamadas} llamada(s), US$${g.usd.toFixed(4)} por las tarifas del routing, US$${g.proveedorUsd.toFixed(4)} según claude${g.filasSinCosto ? ` (${g.filasSinCosto} sin dato de uso: el total no está completo)` : ''}`);
  console.log(`informe: ${join(raiz, 'informe.json')}`);
}

function concretaDesde(carpeta: string, huella = values.huella, sola = false): number {
  const inf = JSON.parse(readFileSync(join(resolve(carpeta), 'informe.json'), 'utf8')) as Informe;
  if (!inf.entrega) { console.error(`esa corrida no tiene entrega aprobada (fase ${inf.fase})`); return 2; }
  if (!huella) { console.error('falta --huella: la que aprobó la persona'); return 2; }
  const rama = values.rama ?? `software/${inf.solicitud.replace(/[^a-z0-9]/gi, '').slice(-12).toLowerCase()}`;
  // Con --auto nadie la aprobó: el mensaje lo dice, y aprobarla sigue siendo revisar la rama antes del PR.
  const quien = sola ? 'Concretada sola (--auto) con la huella que juzgó el Supervisor' : 'Huella aprobada por el laboratorio';
  const mensaje = `software: ${inf.objetivo.slice(0, 72)}\n\nEntrega ${inf.entrega.task_id} del departamento de software del trío (solicitud ${inf.solicitud}).\n${quien}: ${inf.entrega.huella}`;
  const r = concreta({ repo: raizRepo, paquete: inf.entrega.paquete, huella, juzgada: inf.entrega.huella, rama, mensaje });
  console.log(`rama ${r.rama} creada en ${r.commit.slice(0, 12)}, sobre ${inf.entrega.base.slice(0, 12)}. No se hizo push ni se tocó la rama actual.`);
  return 0;
}

async function principal(): Promise<number> {
  if (values.concreta) return concretaDesde(values.concreta);
  let r: ReturnType<typeof esquemaEntrada.safeParse>;
  if (values['revisa-cwe']) {
    const e = revision();
    if (typeof e === 'string') { console.error(e); return 2; }
    if (!e) { console.log('\nnada que arreglar: ninguna debilidad detectable. No se gasta nada.'); return 0; }
    console.log('');
    r = esquemaEntrada.safeParse(e);
  } else {
    r = entrada();
  }
  if (!r.success) {
    console.error(`entrada inválida: ${r.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
    console.error(USO);
    return 2;
  }
  if (!existsSync(RUTA_TRABAJADOR)) { console.error(`falta ${RUTA_TRABAJADOR}: cada encargo abre con él`); return 2; }
  const aislado = bwrapDisponible();
  plan(r.data, aislado);
  if (!values.ejecuta) { console.log('\nplan, sin llamar a ningún modelo. Con --ejecuta corre y gasta del plan del laboratorio.'); return 0; }
  // Sin aislamiento, nada de lo escrito se podría aprobar: no se gasta.
  if (!aislado) { console.error('sin bwrap el Supervisor no puede correr lo escrito por el modelo: no se ejecuta'); return 2; }
  const falla = claudeDisponible();
  if (falla) { console.error(falla); return 2; }
  const raiz = values.salida ? resolve(values.salida) : mkdtempSync(join(homedir(), '.cache', 'trio-software-'));
  mkdirSync(raiz, { recursive: true });
  const agente = agenteClaude({ repo: raizRepo, superficie: 'escritura' });
  process.on('SIGINT', () => { detenTodos(); agente.cierra(); console.error('\ncortado: los agentes en vuelo se detuvieron'); process.exit(130); });
  const inicio = Date.now();
  const trio = armaTrio({
    repo: raizRepo, raiz, agente, modelo: modeloArnes, costea: costeaUso, trabajador: TRABAJADOR,
    ejecuta: ejecutaAislado(), retomar: !values['de-cero'],
  });
  let inf: Informe;
  try {
    inf = await construye(trio, r.data);
  } finally {
    agente.cierra();
  }
  const segundos = Math.round((Date.now() - inicio) / 1000);
  writeFileSync(join(raiz, 'informe.json'), `${JSON.stringify({ ...inf, duracionS: segundos }, null, 1)}\n`);
  reporta(inf, raiz, segundos);
  // Concretar en una rama local es reversible y no publica: con --auto no espera a nadie. Publicar y fusionar, sí.
  if (values.auto && inf.entrega) return concretaDesde(raiz, inf.entrega.huella, true);
  return inf.fase === 'lista' ? 0 : 1;
}

principal().then((c) => { process.exitCode = c; }, (e: unknown) => { console.error(e instanceof Error ? e.message : String(e)); process.exitCode = 1; });
