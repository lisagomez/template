/**
 * Emulación del guion sin gastar: lee las corridas grabadas (~/.documental, o DOCUMENTAL_DATOS) y responde con evaluaciones
 * binarias (PASA/FALLA) si los arreglos del 2026-11-20 atacan lo que frenó al crítico real, y proyecta cuánto cuesta
 * aprobar un guion. No llama a ningún modelo: un modelo falso sirve, ronda por ronda, lo que el crítico real dijo.
 * Uso: node scripts/documental/emula-guion.ts [--corridas 20000] [--semilla 20261120] [--resto 0.6] [--margen <USD>]
 */
import { mkdtemp, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hechosEnTension, lapsoEnAnios, lapsosQueNoCuadran, TopeExcedido, type Encargo, type Expediente, type Tension } from '../../tools/documental/dist/index.js';
import { cargaRevisor } from './estilo.ts';
import { modeloPara, type ClaseDeTarea } from '../../src/lib/ai/routing.ts';
import { escribeGuion, GuionNoAprobado, guionCriticado, HECHOS_MINIMOS, hechosDeReserva, HOLGURA_DE_RESERVA, PALABRAS_POR_HECHO, type Contexto } from '../../tools/documental/dist/node/index.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DATOS = process.env.DOCUMENTAL_DATOS || join(homedir(), '.documental');
const arg = (n: string, d: number) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? Number(process.argv[i + 1]) : d; };
const CABECERA = new Set(['titulo', 'tesis', 'resumen', 'miniatura']);
/** Desde cuándo rige el prompt de capítulo actual («PARAFRASEA… nunca relleno»): se editó a esa hora del 2026-11-18. */
const PROMPT_ACTUAL = '2026-11-18T13:41:29Z';
const RANGO = [1104, 1587] as const;

interface Hallazgo { frase: string; problema: string; sugerencia?: string; bloquea: boolean }
interface Critica { cuando: number; costo: number; bloquean: Hallazgo[] }
interface Corrida { id: string; x: Expediente; tensiones: Tension[];
  /** Sus críticas grabadas son todas las de su bitácora (una corrida repetida de la caché no graba las que reusó). */
  completa: boolean;
  /** Bloqueantes de la revisión que siguió a una poda final, si la hubo. */
  trasPodaFinal: number | null; rondas: Array<{ codigo: number; critico: number; cuando: string; podable: boolean; evitable: boolean }>; criticas: Critica[]; costos: { inicial: number[]; trasCodigo: number[]; trasCritico: number[] } }

async function leeCorridas(): Promise<Corrida[]> {
  const base = join(DATOS, 'a2a');
  const criticas = await leeCriticas();
  const out: Corrida[] = [];
  for (const f of (await readdir(join(base, 'tareas'))).filter((n) => n.endsWith('.json'))) {
    const t = JSON.parse(await readFile(join(base, 'tareas', f), 'utf8')) as { id: string; creada: string; actualizada: string };
    const dir = join(base, 'producciones', t.id);
    let x: Expediente, bitacora: string, conta: string;
    try { x = JSON.parse(await readFile(join(dir, 'expediente.json'), 'utf8')).expediente; bitacora = await readFile(join(dir, 'bitacora.log'), 'utf8'); conta = await readFile(join(dir, 'contabilidad.jsonl'), 'utf8'); } catch { continue; }
    const bloques = bitacora.split(/^(?=\S+ crítica ronda )/m).filter((b) => /^\S+ crítica ronda /.test(b));
    const rondas = bloques.map((b) => {
      const m = /^(\S+) crítica ronda \d+: (\d+) hallazgos de código, (\d+) del crítico/.exec(b)!;
      const donde = [...b.matchAll(/· [a-z-]+ \(([^)]+)\)/g)].map((d) => d[1]!);
      const podable = Number(m[2]) > 0 && donde.length > 0 && donde.every((d) => /^f\d+$/.test(d));
      return { cuando: m[1]!, codigo: Number(m[2]), critico: Number(m[3]), podable, evitable: podable || (Number(m[2]) > 0 && donde.every((d) => d === 'guion' || /^f\d+$/.test(d)) && / crítica ronda 1:/.test(b) && /largo-fuera-de-rango/.test(b)) };
    });
    if (!rondas.length) continue;
    const escritas = conta.split('\n').filter(Boolean).map((l) => JSON.parse(l) as { tarea: string; costoUsd: number | null; cuando: string }).filter((r) => r.tarea === 'guion-de-video');
    const desde = Date.parse(t.creada), hasta = Date.parse(t.actualizada) + 5000;
    const suyas = criticas.filter((c) => c.cuando >= desde && c.cuando <= hasta);
    const tras = /poda final[^\n]*\n(?:[^\n]*\n)*?\S+ crítica ronda \d+: 0 hallazgos de código, (\d+) del crítico/.exec(bitacora);
    out.push({ id: t.id, x, tensiones: hechosEnTension(x), rondas, criticas: suyas, costos: costosPorRonda(rondas, escritas),
      completa: suyas.length === rondas.filter((r) => r.codigo === 0).length, trasPodaFinal: tras ? Number(tras[1]) : null });
  }
  return out;
}

/** Lo que costó escribir entre una marca de ronda y la siguiente; un tramo con algo servido de la caché no cuenta. */
function costosPorRonda(rondas: Corrida['rondas'], escritas: Array<{ costoUsd: number | null; cuando: string }>): Corrida['costos'] {
  const tramo = (a: string, b: string) => { const s = escritas.filter((r) => r.cuando >= a && r.cuando < b); return s.length && s.every((r) => r.costoUsd !== null) ? s.reduce((t, r) => t + r.costoUsd!, 0) : null; };
  const out: Corrida['costos'] = { inicial: [], trasCodigo: [], trasCritico: [] };
  const ini = tramo('', rondas[0]!.cuando);
  if (ini !== null) out.inicial.push(ini);
  for (let i = 0; i + 1 < rondas.length; i++) {
    const v = tramo(rondas[i]!.cuando, rondas[i + 1]!.cuando);
    if (v !== null) (rondas[i]!.codigo ? out.trasCodigo : out.trasCritico).push(v);
  }
  return out;
}

async function leeCriticas(): Promise<Critica[]> {
  const dir = join(DATOS, 'cache-llm');
  const out: Critica[] = [];
  for (const f of (await readdir(dir)).filter((n) => n.startsWith('critica-de-guion-') && n.endsWith('.json'))) {
    const d = JSON.parse(await readFile(join(dir, f), 'utf8')) as { texto: string; costoUsd: number | null };
    const r = JSON.parse(/\{[\s\S]*\}/.exec(d.texto)![0]) as { hallazgos: Hallazgo[] };
    out.push({ cuando: (await stat(join(dir, f))).mtime.getTime(), costo: d.costoUsd ?? 0, bloquean: r.hallazgos.filter((h) => h.bloquea) });
  }
  return out.sort((a, b) => a.cuando - b.cuando);
}

/** Un hallazgo toca una tensión si cita los dos hechos del par, o uno de ellos junto a la marca que choca. */
const MARCA = /primer|segund|\d+\s?%|cuatro parques|todos los parques/i;
function tocaTension(h: Hallazgo, ts: readonly Tension[]): boolean {
  const cita = (id: string) => new RegExp(`(?<![\\w])${id}(?![\\w])`).test(h.problema);
  return ts.some((t) => (cita(t.a) && cita(t.b)) || ((cita(t.a) || cita(t.b) || t.nombres.some((n) => h.problema.includes(n))) && MARCA.test(h.problema)));
}

const veredicto = (ok: boolean) => (ok ? 'PASA ' : 'FALLA');
const pct = (a: number, b: number) => `${b ? Math.round((100 * a) / b) : 0} %`;

/** E1: el detector encuentra los pares que el crítico co-citó en 2 o más hallazgos, y no inunda el expediente. */
function e1(corridas: readonly Corrida[]): boolean {
  let ok = true;
  const vistos = new Set<string>();
  for (const c of corridas) {
    const clave = c.x.hechos.map((h) => h.id + h.texto).join('|');
    if (vistos.has(clave) || !c.criticas.length) continue;
    vistos.add(clave);
    const mismas = corridas.filter((o) => o.x.hechos.map((h) => h.id + h.texto).join('|') === clave).flatMap((o) => o.criticas);
    const co = new Map<string, number>();
    for (const h of mismas.flatMap((k) => k.bloquean)) {
      const ids = [...new Set(h.problema.match(/(?<![\w])h\d{3}(?![\w])/g) ?? [])].sort();
      if (ids.length === 2 && /contradic|frente a|choca|omit/i.test(h.problema)) co.set(ids.join('↔'), (co.get(ids.join('↔')) ?? 0) + 1);
    }
    const recurrentes = [...co].filter(([, n]) => n >= 2).map(([k]) => k);
    const detectados = new Set(c.tensiones.map((t) => [t.a, t.b].sort().join('↔')));
    const faltan = recurrentes.filter((k) => !detectados.has(k));
    const inunda = c.tensiones.length > c.x.hechos.length * 0.05;
    ok &&= !faltan.length && !inunda;
    console.log(`  expediente de ${c.x.hechos.length} hechos: detecta ${[...detectados].join(', ') || 'ninguno'} · el crítico co-citó en 2+ hallazgos ${recurrentes.join(', ') || 'ninguno'}${faltan.length ? ` · FALTAN ${faltan.join(', ')}` : ''}${inunda ? ' · INUNDA' : ''}`);
  }
  return ok;
}

/** El modelo falso: el esqueleto y los capítulos son sintéticos (pasan el código); el crítico dice lo que dijo el real. */
async function modeloFalso(x: Expediente, criticasReales: readonly Hallazgo[][]): Promise<{ ctx: Contexto; pedidos: string[] }> {
  const pedidos: string[] = [];
  const hecho = x.hechos.find((h) => !h.sensible && h.anio && /^\d{4}$/.test(h.anio) && (h.texto.match(/\d+/g) ?? []).every((n) => n === h.anio))!;
  const capitulos = [{ id: 'c0', titulo: 'Prólogo', tipo: 'prologo' }, ...[1, 2, 3, 4].map((i) => ({ id: `c${i}`, titulo: `Acto ${i}`, tipo: 'acto' })), { id: 'c5', titulo: 'Otra cara', tipo: 'contrapunto' }, { id: 'c6', titulo: 'Cierre', tipo: 'cierre' }];
  let k = 0, n = 0;
  const falso = (async (_u: unknown, init?: { body?: unknown }) => {
    const c = (JSON.parse(String(init?.body)) as { messages: Array<{ content: unknown }> }).messages[1]!.content;
    const usuario = typeof c === 'string' ? c : (c as Array<{ text?: string }>).map((b) => b.text ?? '').join('\n\n');
    pedidos.push(usuario);
    const palabra = `${'abcdefghijklmnopqrstuvwxyz'[k % 26]}${'x'.repeat(Math.floor(k / 26))}`;
    const frase = { texto: `Aquello ocurrió en ${hecho.anio}, y la historia ${palabra} siguió su curso sin pausa alguna.`, hechos: [hecho.id] };
    // Una corrección por frase sustituye cada señalada por una del mismo largo (las del falso miden lo mismo).
    const senaladas = [...(usuario.split('HALLAZGOS QUE HAY QUE RESOLVER:')[1] ?? '').matchAll(/^- (f\d+) \(/gm)].map((m) => m[1]!);
    const contenido = usuario.includes('ESCRIBE EL CAPÍTULO') ? (k++, { frases: Array.from({ length: 13 }, () => frase) })
      : usuario.includes('CORRIGE ESTAS FRASES') ? (k++, { cambios: senaladas.map((id) => ({ frase: id, nuevas: [frase] })) })
      : usuario.includes('FRASES:') ? { hallazgos: criticasReales[Math.min(n++, criticasReales.length - 1)] }
      : usuario.includes('CORRIGE SOLO') ? { titulo: 'La juguetera', tesis: 'Una empresa puede volver a empezar.', resumen: 'Una empresa vuelve a empezar.', miniatura: 'Volver' }
      : { titulo: 'La juguetera', tesis: 'Una empresa puede volver a empezar.', resumen: 'Una empresa vuelve.', miniatura: 'Volver', acento: '#C8402F', capitulos: capitulos.map((c) => ({ ...c, idea: 'idea', hechos: [hecho.id] })) };
    return new Response(JSON.stringify({ usage: { cost: 0 }, choices: [{ message: { content: JSON.stringify(contenido) } }] }));
  }) as typeof fetch;
  const m = { clase: 'guion-de-video', modelo: 'emulado', precio: { entrada: 0, salida: 0 } };
  return { pedidos, ctx: { llm: { llave: 'emulado', cache: await mkdtemp(join(tmpdir(), 'emula-guion-')), topeUsd: 1, gastos: [], fetch: falso }, modelos: { investigacion: m, guion: m, critica: m, escaleta: m, revisionImagen: m, supervisor: m, imagen: m }, prompts: join(RAIZ, 'tools/documental/prompts'), log: () => {} } };
}

const capDe = (frase: string) => (CABECERA.has(frase) ? 'cabecera' : `c${Math.min(6, Math.floor((Number(frase.slice(1)) - 1) / 13))}`);

/** E2: con el expediente y las dos críticas reales de una corrida, cada reescritura lleva tensiones y memoria. */
async function e2(c: Corrida, e: Encargo): Promise<boolean> {
  const [a, b] = c.criticas;
  const { ctx, pedidos } = await modeloFalso(c.x, [a!.bloquean, b!.bloquean, []]);
  const r = await guionCriticado(e, c.x, ctx);
  const escritura = pedidos.filter((p) => !p.includes('FRASES:'));
  const pares = c.tensiones.map((t) => `${t.a} ↔ ${t.b}`);
  const conTensiones = escritura.every((p) => pares.every((q) => p.includes(q)));
  const criticoLimpio = pedidos.filter((p) => p.includes('FRASES:')).every((p) => !p.includes('HECHOS EN TENSIÓN'));
  const segunda = pedidos.slice(pedidos.findIndex((p, i) => p.includes('FRASES:') && pedidos.slice(0, i).some((q) => q.includes('FRASES:'))));
  const enAmbas = [...new Set(b!.bloquean.map((h) => capDe(h.frase)))].filter((k) => a!.bloquean.some((h) => capDe(h.frase) === k));
  const recuerda = enAmbas.every((k) => {
    const p = segunda.find((q) => (k === 'cabecera' ? q.includes('CORRIGE SOLO') : q.includes(`ESCRIBE EL CAPÍTULO ${k} `) || q.includes(`CORRIGE ESTAS FRASES DEL CAPÍTULO ${k} `)));
    const previos = a!.bloquean.filter((h) => capDe(h.frase) === k).slice(-10);
    return p?.includes('YA TE LO SEÑALARON') && previos.every((h) => p.includes(h.problema.slice(0, 60)));
  });
  console.log(`  corrida ${c.id.slice(0, 8)}: críticas reales de ${a!.bloquean.length} y ${b!.bloquean.length} hallazgos · ${r.rondas.length} rondas`);
  console.log(`  ${veredicto(conTensiones)} los ${escritura.length} textos al guionista llevan ${pares.join(' y ')}`);
  console.log(`  ${veredicto(criticoLimpio)} el crítico no ve las tensiones (su vara no cambia)`);
  console.log(`  ${veredicto(recuerda)} en la segunda reescritura, ${enAmbas.join(', ')} recuerdan lo que el crítico real señaló antes ahí`);
  return conTensiones && criticoLimpio && recuerda;
}

/** E3: un crítico que repite su última crítica real frena en su sexta ronda. */
async function e3(c: Corrida, e: Encargo): Promise<boolean> {
  const { ctx } = await modeloFalso(c.x, [c.criticas.at(-1)!.bloquean]);
  try { await guionCriticado(e, c.x, ctx); return false; } catch (err) { return err instanceof GuionNoAprobado && err.rondas.filter((r) => !r.codigo.length).length === 6; }
}

export interface Parametros {
  q: number; qEvitable: number; ahorroCache: number; primeras: number[]; tau: number;
  /** De una crítica a la siguiente: la parte de los bloqueantes que sigue (`persiste`) y los nuevos de cada pasada (`piso`). */
  persiste: number; piso: number; pares: Array<[number, number]>; cabecera: number;
  criticoUsd: number; inicialUsd: number; codigoUsd: number; reescrituraUsd: number;
}

const media = (v: readonly number[]) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN);

/** Ajuste por mínimos cuadrados de y = persiste·x + piso sobre los pares de críticas seguidas (persiste en [0, 1]). */
function ajustaPiso(pares: ReadonlyArray<[number, number]>): { persiste: number; piso: number } {
  const mx = media(pares.map(([x]) => x)), my = media(pares.map(([, y]) => y));
  const vx = pares.reduce((t, [x]) => t + (x - mx) ** 2, 0), cxy = pares.reduce((t, [x, y]) => t + (x - mx) * (y - my), 0);
  const persiste = Math.min(1, Math.max(0, vx ? cxy / vx : 0));
  return { persiste, piso: Math.max(0, my - persiste * mx) };
}

/** Lo medido en las corridas: nada de esto es un supuesto (los supuestos van en los escenarios). */
function mide(todas: readonly Corrida[]): Omit<Parametros, 'ahorroCache'> {
  const corridas = todas.filter((c) => c.completa);
  const rondas = corridas.flatMap((c) => c.rondas);
  const conCritica = corridas.filter((c) => c.criticas.length);
  const primeras = conCritica.map((c) => c.criticas[0]!);
  const tPrim = primeras.reduce((s, k, i) => s + k.bloquean.filter((h) => tocaTension(h, conCritica[i]!.tensiones)).length, 0);
  // Tras una poda final no queda nada de lo anterior: lo que encuentre el crítico es piso puro (el par «0 → n»).
  const pares = [...corridas.flatMap((c) => c.criticas.slice(1).map((k, i) => [c.criticas[i]!.bloquean.length, k.bloquean.length] as [number, number])),
    ...todas.filter((c) => c.trasPodaFinal !== null).map((c) => [0, c.trasPodaFinal!] as [number, number])];
  const todos = corridas.flatMap((c) => c.criticas.flatMap((k) => k.bloquean));
  const evitables = rondas.filter((r) => r.evitable).length;
  return { q: rondas.filter((r) => r.codigo > 0).length / rondas.length, qEvitable: (rondas.filter((r) => r.codigo > 0).length - evitables) / (rondas.length - evitables),
    primeras: primeras.map((k) => k.bloquean.length), tau: tPrim / primeras.reduce((s, k) => s + k.bloquean.length, 0),
    ...ajustaPiso(pares), pares, cabecera: todos.filter((h) => CABECERA.has(h.frase)).length / todos.length,
    criticoUsd: media(corridas.flatMap((c) => c.criticas).filter((k) => k.costo > 0).map((k) => k.costo)),
    inicialUsd: media(conCritica.flatMap((c) => c.costos.inicial)), codigoUsd: media(conCritica.flatMap((c) => c.costos.trasCodigo)), reescrituraUsd: media(conCritica.flatMap((c) => c.costos.trasCritico)) };
}

function azar(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function poisson(l: number, r: () => number): number { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
const binomial = (n: number, p: number, r: () => number) => Array.from({ length: n }, () => r() < p).filter(Boolean).length;

interface Escenario { nombre: string; rondas: number; codigoAparte: boolean; eficacia: number; largoYPoda?: boolean; cache?: boolean; podaFinal?: boolean; personaAlFinal?: boolean; grafo?: number; piso?: number }
const REPARACIONES = 6, PODA_FINAL = 3;

/** Cuántos bloqueantes da una pasada del crítico: la primera, de lo medido; las demás, lo que persiste más el piso. */
function bloqueantes(p: Parametros, e: Escenario, previos: number, r: () => number): number {
  // Lo que el revisor del grafo atrapa (`e.grafo`, la cobertura medida en E8) se arregla antes de la crítica.
  const queda = (b: number) => binomial(b, 1 - (e.grafo ?? 0), r);
  if (previos < 0) { const b = p.primeras[Math.floor(r() * p.primeras.length)]!; const t = binomial(b, p.tau, r); return queda(b - t + binomial(t, 1 - e.eficacia, r)); }
  return binomial(previos, p.persiste, r) + queda(poisson(p.piso * (e.piso ?? 1) * (1 - p.tau * e.eficacia), r));
}

/**
 * Una corrida emulada, con las mismas reglas que `guionCriticado`: cada vuelta es de código (probabilidad q) o del crítico.
 * Con poda final, al agotar las rondas se quitan hasta 3 frases bloqueadas (si ninguna es de la cabecera) y el crítico
 * pasa una vez más sobre lo que queda: solo aparecen las del piso. «Persona al final» es una propuesta, no código.
 */
function unaCorrida(p0: Parametros, e: Escenario, r: () => number): { aprobado: boolean; usd: number } {
  const k = e.cache ? 1 - p0.ahorroCache : 1;
  const p = { ...p0, inicialUsd: p0.inicialUsd * k, codigoUsd: p0.codigoUsd * k, reescrituraUsd: p0.reescrituraUsd * k };
  let usd = p.inicialUsd, B = -1, criticas = 0, arreglos = 0, extra = 0, trasPoda = false;
  for (let vuelta = 1; ; vuelta++) {
    if (!trasPoda && r() < (e.largoYPoda ? p.qEvitable : p.q)) {
      if (e.codigoAparte ? arreglos >= REPARACIONES : vuelta >= e.rondas) return { aprobado: false, usd };
      arreglos++; usd += p.codigoUsd; continue;
    }
    criticas++; usd += p.criticoUsd + (e.grafo ? p.codigoUsd * 0.5 : 0); trasPoda = false; // lo que marca el grafo: la mitad se poda gratis
    B = bloqueantes(p, e, B, r);
    if (B === 0) return { aprobado: true, usd };
    if (e.personaAlFinal && B <= PODA_FINAL) return { aprobado: true, usd: usd + p.criticoUsd };
    if (e.codigoAparte ? criticas >= e.rondas + extra : vuelta >= e.rondas) {
      const sinCabecera = Array.from({ length: B }, () => r() >= p.cabecera).every(Boolean);
      if (e.podaFinal && extra === 0 && B <= PODA_FINAL && sinCabecera) { extra = 1; B = 0; trasPoda = true; continue; }
      return { aprobado: false, usd };
    }
    usd += p.reescrituraUsd;
  }
}

function proyecta(p: Parametros, e: Escenario, corridas: number, semilla: number): { aprueba: number; medio: number; p90: number } {
  const r = azar(semilla);
  const res = Array.from({ length: corridas }, () => unaCorrida(p, e, r));
  const usd = res.map((x) => x.usd).sort((a, b) => a - b);
  return { aprueba: res.filter((x) => x.aprobado).length / corridas, medio: usd.reduce((s, v) => s + v, 0) / corridas, p90: usd[Math.floor(corridas * 0.9)]! };
}

interface Escritura { id: string; creada: string; x: Expediente; capitulos: Array<{ id: string; tipo: string; anio?: string; hechos: string[] }>; previstos: number; citados: number; palabras: number }

/** Cada guion escrito de cero que quedó grabado: su esqueleto (el último antes de la ronda 1) y sus capítulos. */
async function leeEscrituras(corridas: readonly Corrida[]): Promise<Escritura[]> {
  const dir = join(DATOS, 'cache-llm');
  const cache: Array<{ cuando: number; o: { capitulos?: Escritura['capitulos']; frases?: Array<{ texto: string; hechos?: string[] }> } }> = [];
  for (const f of (await readdir(dir)).filter((n) => n.startsWith('guion-de-video-') && n.endsWith('.json'))) {
    const m = /\{[\s\S]*\}/.exec((JSON.parse(await readFile(join(dir, f), 'utf8')) as { texto: string }).texto);
    try { cache.push({ cuando: (await stat(join(dir, f))).mtime.getTime(), o: JSON.parse(m![0]) }); } catch { /* respuesta cortada: no cuenta */ }
  }
  const out: Escritura[] = [];
  for (const c of corridas) {
    const t = JSON.parse(await readFile(join(DATOS, 'a2a', 'tareas', `${c.id}.json`), 'utf8')) as { creada: string };
    const r1 = Date.parse(c.rondas[0]!.cuando) + 1000;
    const caps = cache.filter((k) => k.cuando >= Date.parse(t.creada) && k.cuando <= r1 && k.o.frases).map((k) => k.o.frases!);
    // El esqueleto que usó (pudo salir de la caché, con su fecha vieja): el de más hechos previstos entre los citados.
    const citados = new Set(caps.flat().flatMap((f) => f.hechos ?? []));
    const coincide = (k: (typeof cache)[number]) => k.o.capitulos!.flatMap((q) => q.hechos).filter((h) => citados.has(h)).length;
    const esq = cache.filter((k) => k.cuando <= r1 && k.o.capitulos).sort((a, b) => coincide(b) - coincide(a) || b.cuando - a.cuando)[0]?.o.capitulos;
    if (!esq || !caps.length) continue;
    out.push({ id: c.id, creada: t.creada, x: c.x, capitulos: esq, previstos: esq.reduce((s, k) => s + k.hechos.length, 0),
      citados: caps.reduce((s, k) => s + new Set(k.flatMap((f) => f.hechos ?? [])).size, 0), palabras: caps.flat().reduce((s, f) => s + f.texto.split(/\s+/).filter(Boolean).length, 0) });
  }
  return out;
}

/**
 * E5: con el reparto de reserva, el guion de cero cae en rango. Cotas: el guionista cita al menos el mínimo (o lo
 * previsto, si es más) y como mucho todo lo que tiene; cada hecho rinde las palabras medidas con el prompt actual.
 */
function e5(escrituras: readonly Escritura[], desde: string, rango: readonly [number, number]): boolean {
  const actuales = escrituras.filter((w) => w.creada >= desde);
  const porHecho = actuales.map((w) => Math.round((10 * w.palabras) / w.citados) / 10);
  const [pmin, pmax] = [Math.min(...porHecho), Math.max(...porHecho)];
  console.log(`  palabras por hecho con el prompt actual (${actuales.length} corridas desde ${desde.slice(0, 16)}): ${porHecho.map((v) => v.toFixed(1)).join(', ')} · tope de hechos ${Math.floor(rango[1] / pmax)}`);
  for (const w of escrituras) console.log(`  ${w.id.slice(0, 8)}: ${w.previstos} previstos, ${w.citados} citados → ${w.palabras} palabras ${w.palabras >= rango[0] && w.palabras <= rango[1] ? 'en rango' : 'FUERA'}`);
  const pasan: number[] = [];
  for (const holgura of [0, 1, 2]) {
    const cotas = escrituras.map((w) => {
      const r = hechosDeReserva({ capitulos: w.capitulos }, w.x, holgura, Math.floor(rango[1] / pmax));
      const bajo = w.capitulos.reduce((s, k) => s + Math.max(k.hechos.length, Math.min(HECHOS_MINIMOS[k.tipo] ?? 5, k.hechos.length + r.get(k.id)!.length)), 0);
      const alto = w.capitulos.reduce((s, k) => s + k.hechos.length + r.get(k.id)!.length, 0);
      return [Math.round(bajo * pmin), Math.round(alto * pmax)] as const;
    });
    const ok = cotas.every(([a, b]) => a >= rango[0] && b <= rango[1]);
    console.log(`  holgura ${holgura}${holgura === HOLGURA_DE_RESERVA ? ' (la del código)' : ''}: ${veredicto(ok)} ${cotas.map(([a, b]) => `${a}–${b}`).join(' · ')}`);
    if (ok) pasan.push(holgura);
  }
  const alDia = pmin === PALABRAS_POR_HECHO[0] && pmax === PALABRAS_POR_HECHO[1];
  console.log(`  ${veredicto(alDia)} PALABRAS_POR_HECHO del código (${PALABRAS_POR_HECHO.join('–')}) coincide con lo medido (${pmin.toFixed(1)}–${pmax.toFixed(1)})`);
  return alDia && pasan.includes(HOLGURA_DE_RESERVA);
}

/**
 * E6: la caché del proveedor. Construye las peticiones reales de los capítulos (esqueleto y expediente de una corrida
 * grabada) y mide qué parte es prefijo común. El ahorro sale de esa estructura y de los precios: es estimado hasta que
 * una corrida lo registre (`cacheLeidos` en gasto.json).
 */
async function e6(w: Escritura, parteEntrada: number): Promise<{ ok: boolean; ahorro: number }> {
  const cuerpos: Array<Array<{ text: string; cache_control?: unknown }>> = [];
  let sistema = '';
  const falso = (async (_u: unknown, init?: { body?: unknown }) => {
    const b = JSON.parse(String(init?.body)) as { messages: Array<{ content: unknown }> };
    if (Array.isArray(b.messages[1]!.content)) { cuerpos.push(b.messages[1]!.content as Array<{ text: string }>); sistema = String(b.messages[0]!.content); }
    const esCapitulo = Array.isArray(b.messages[1]!.content);
    const contenido = esCapitulo ? { frases: [{ texto: 'x', hechos: [] }] } : { titulo: 't', tesis: 't', resumen: 'r', miniatura: 'm', acento: '#C8402F', capitulos: w.capitulos.map((c) => ({ ...c, titulo: c.id, idea: 'idea' })) };
    return new Response(JSON.stringify({ usage: { cost: 0 }, choices: [{ message: { content: JSON.stringify(contenido) } }] }));
  }) as typeof fetch;
  const m = { clase: 'guion-de-video', modelo: 'anthropic/emulado', precio: { entrada: 0, salida: 0 } };
  const ctx: Contexto = { llm: { llave: 'emulado', cache: await mkdtemp(join(tmpdir(), 'emula-cache-')), topeUsd: 1, gastos: [], fetch: falso }, modelos: { investigacion: m, guion: m, critica: m, escaleta: m, revisionImagen: m, supervisor: m, imagen: m }, prompts: join(RAIZ, 'tools/documental/prompts'), log: () => {}, tensiones: hechosEnTension(w.x) };
  await escribeGuion({ tema: 'emulación', idioma: 'es', minutos: 10, topeUsd: 1 }, w.x, ctx);
  const n = cuerpos.length, comun = cuerpos[0]![0]!.text.length, propio = cuerpos.reduce((t, b) => t + b[1]!.text.length, 0) / n;
  const identicos = new Set(cuerpos.map((b) => b[0]!.text)).size === 1 && cuerpos.every((b) => b[0]!.cache_control);
  const tokensComun = Math.floor((sistema.length + comun) / 4); // 4 caracteres por token: cota baja para el mínimo
  const sin = n * (sistema.length + comun + propio), con = (sistema.length + comun) * (1.25 + (n - 1) * 0.1) + n * propio;
  const ahorroEntrada = 1 - con / sin;
  console.log(`  corrida ${w.id.slice(0, 8)}: ${n} capítulos · común ${sistema.length + comun} caracteres (sistema ${sistema.length} + hechos y esqueleto ${comun}) · propio ${Math.round(propio)} por capítulo`);
  console.log(`  ${veredicto(identicos)} el prefijo es idéntico en los ${n} capítulos y lleva la marca de caché`);
  console.log(`  ${veredicto(tokensComun >= 1024)} el prefijo pasa el mínimo cacheable de Sonnet 5 (≥ ${tokensComun} tokens de 1024)`);
  console.log(`  ahorro estimado en una escritura de cero: ${pct(ahorroEntrada, 1)} de la entrada × ${pct(parteEntrada, 1)} que es entrada = ${pct(ahorroEntrada * parteEntrada, 1)} de su costo`);
  return { ok: identicos && tokensComun >= 1024, ahorro: ahorroEntrada * parteEntrada };
}

/** Qué parte del costo de escribir es entrada, con los tokens medidos y la razón de precios de Sonnet 5 (1:5). */
async function parteDeEntrada(corridas: readonly Corrida[]): Promise<number> {
  let entrada = 0, salida = 0;
  for (const c of corridas) {
    const filas = (await readFile(join(DATOS, 'a2a', 'producciones', c.id, 'contabilidad.jsonl'), 'utf8')).split('\n').filter(Boolean).map((l) => JSON.parse(l) as { tarea: string; uso: { entrada: number; salida: number } | null });
    for (const f of filas) if (f.tarea === 'guion-de-video' && f.uso) { entrada += f.uso.entrada; salida += f.uso.salida; }
  }
  return entrada / (entrada + 5 * salida);
}

/**
 * E7: la última corrida, repetida solo de la caché (sin red y con tope 0): sus vueltas tienen que salir idénticas a las de
 * su bitácora, y lo único nuevo que pediría el código de hoy es lo que se paga. Así se sabe, antes de gastar, qué cuesta
 * relanzar el mismo encargo con el expediente reusado.
 */
async function e7(c: Corrida): Promise<boolean> {
  const t = JSON.parse(await readFile(join(DATOS, 'a2a', 'tareas', `${c.id}.json`), 'utf8')) as { encargo: Encargo };
  const elige = (clase: ClaseDeTarea) => { const m = modeloPara(clase); return { clase, modelo: m.modelo, precio: { entrada: m.precio.entrada, salida: m.precio.salida } }; };
  const log: string[] = [];
  const sinRed = (async () => { throw new Error('emulación: esta llamada no estaba en la caché'); }) as typeof fetch;
  const ctx: Contexto = { log: (l) => log.push(l), prompts: join(RAIZ, 'tools/documental/prompts'),
    modelos: { investigacion: elige('investigacion-de-hechos'), guion: elige('guion-de-video'), critica: elige('critica-de-guion'), escaleta: elige('escaleta-de-documental'), revisionImagen: elige('revision-de-imagen'), supervisor: elige('supervision-de-documental'), imagen: elige('revision-de-imagen') },
    llm: { llave: 'emulado', cache: join(DATOS, 'cache-llm'), topeUsd: 0, gastos: [], fetch: sinRed } };
  let final = 'aprobado de la caché';
  try { await guionCriticado(t.encargo, c.x, ctx); } catch (err) { final = err instanceof TopeExcedido ? `pide algo nuevo: hasta ${/podría costar ([\d.]+)/.exec(err.message)?.[1] ?? '?'} USD` : (err as Error).message.slice(0, 120); }
  const rondas = (l: string[]) => l.filter((x) => / ?crítica ronda /.test(x)).map((x) => x.replace(/^.*crítica ronda /, ''));
  const reales = rondas((await readFile(join(DATOS, 'a2a', 'producciones', c.id, 'bitacora.log'), 'utf8')).split('\n'));
  const repetidas = rondas(log);
  const iguales = reales.length > 0 && reales.every((r, i) => repetidas[i] === r);
  const poda = log.find((l) => l.includes('poda final'));
  console.log(`  corrida ${c.id.slice(0, 8)}: ${reales.length} vueltas en su bitácora; repetidas de la caché: ${repetidas.length}`);
  console.log(`  ${veredicto(iguales)} las ${reales.length} vueltas salen idénticas (${reales.map((r) => r.split(':')[0]).join(', ')})`);
  console.log(`  ${veredicto(!!poda)} ${poda?.trim() ?? 'no hay poda final'}`);
  console.log(`  y después: ${final}`);
  if (!repetidas.length) console.log('  → el código de hoy pide algo distinto desde la primera llamada: relanzar este encargo cuesta un guion entero, no solo lo nuevo');
  return iguales && !!poda && final.startsWith('pide algo nuevo');
}

/**
 * E8: el revisor del grafo (`mx-guion-documental`, conocimiento 0.4.0) y los lapsos, sobre datos reales. Cobertura: cuántos
 * bloqueantes del crítico habría atrapado gratis (cota alta sin apoyo de hechos; baja, con todo el expediente de apoyo).
 * Falsas alarmas: cuántas frases reales de la última corrida marca con sus propios hechos. Deja un guion de muestra para
 * el CLI (`revisa-guion.ts`).
 */
async function e8(corridas: readonly Corrida[], salida: string): Promise<{ ok: boolean; cobertura: number }> {
  const revisa = cargaRevisor();
  const criticas = await leeCriticas();
  let total = 0, alta = 0, baja = 0, lapsos = 0;
  for (const k of criticas) {
    const c = corridas.find((o) => o.criticas.includes(k));
    const todo = c ? c.x.hechos.map((h) => h.texto).join(' ') : '';
    for (const h of k.bloquean) {
      total++;
      const frag = [...h.problema.matchAll(/[«'"‘“]([^»'"’”]{3,200})[»'"’”]/g)].map((m) => m[1]!).join(' ');
      if (!frag) continue;
      if (revisa(frag, '')) alta++;
      if (revisa(frag, todo)) baja++;
      if (lapsoEnAnios(frag) !== null) lapsos++;
    }
  }
  const ultima = corridas.filter((c) => c.completa && c.criticas.length).sort((a, b) => a.rondas[0]!.cuando.localeCompare(b.rondas[0]!.cuando)).at(-1)!;
  const t = JSON.parse(await readFile(join(DATOS, 'a2a', 'tareas', `${ultima.id}.json`), 'utf8')) as { creada: string; actualizada: string };
  const dir = join(DATOS, 'cache-llm');
  const caps: Array<{ cuando: number; frases: Array<{ texto: string; hechos: string[] }> }> = [];
  for (const f of (await readdir(dir)).filter((n) => n.startsWith('guion-de-video-') && n.endsWith('.json'))) {
    const cuando = (await stat(join(dir, f))).mtime.getTime();
    if (cuando < Date.parse(t.creada) || cuando > Date.parse(t.actualizada) + 5000) continue;
    try { const o = JSON.parse(/\{[\s\S]*\}/.exec((JSON.parse(await readFile(join(dir, f), 'utf8')) as { texto: string }).texto)![0]) as { frases?: Array<{ texto: string; hechos?: string[] }> }; if (o.frases) caps.push({ cuando, frases: o.frases.map((x) => ({ texto: x.texto, hechos: x.hechos ?? [] })) }); } catch { /* cortada */ }
  }
  caps.sort((a, b) => a.cuando - b.cuando);
  const textoDe = new Map(ultima.x.hechos.map((h) => [h.id, h.texto]));
  let frases = 0, marcadas = 0, n = 0;
  for (const [i, cap] of caps.entries()) {
    const fr = cap.frases.map((x) => ({ id: `f${++n}`, capitulo: `c${i}`, texto: x.texto, hechos: x.hechos }));
    const malas = new Set([...lapsosQueNoCuadran({ frases: fr }, ultima.x).map((h) => h.donde), ...fr.filter((x) => revisa(x.texto, x.hechos.map((id) => textoDe.get(id) ?? '').join(' '))).map((x) => x.id)]);
    frases += fr.length; marcadas += malas.size;
  }
  const primero = caps.slice(0, 8).flatMap((cap, i) => cap.frases.map((x, j) => ({ id: `f${i}${String(j).padStart(2, '0')}`, capitulo: `c${i}`, texto: x.texto, hechos: x.hechos })));
  await writeFile(join(salida, 'guion-muestra.json'), JSON.stringify({ titulo: 'Muestra', tesis: 'Muestra.', acento: '#C8402F', capitulos: [...new Set(primero.map((x) => x.capitulo))].map((id) => ({ id, titulo: id, tipo: 'acto' })), frases: primero }, null, 1));
  await writeFile(join(salida, 'expediente-muestra.json'), JSON.stringify(ultima.x));
  const cobertura = total ? baja / total : 0, tasa = frases ? marcadas / frases : 1;
  console.log(`  el dominio sembrado (conocimiento 0.4.0) valida y el motor lo carga (${revisa.length === 2 ? 'revisor listo' : '?'})`);
  console.log(`  cobertura sobre ${total} bloqueantes del crítico: ${pct(baja / total, 1)}–${pct(alta / total, 1)} por estilo, y ${lapsos} citan un lapso (se comprueban con la cuenta)`);
  console.log(`  falsas alarmas posibles: marca ${marcadas} de ${frases} frases reales de ${ultima.id.slice(0, 8)} (${pct(tasa, 1)}) con sus propios hechos`);
  console.log(`  guion de muestra para el CLI: ${join(salida, 'guion-muestra.json')}`);
  return { ok: cobertura >= 0.25 && tasa <= 0.2, cobertura };
}

const corridas = await leeCorridas();
const conCritica = corridas.filter((c) => c.criticas.length);
console.log(`Datos: ${corridas.length} corridas con rondas, ${conCritica.length} con crítico, ${conCritica.reduce((s, c) => s + c.criticas.length, 0)} críticas reales.\n`);
console.log('E1 · el detector encuentra los pares que el crítico real señaló una y otra vez');
const r1 = e1(corridas);
console.log(`  ${veredicto(r1)}\n`);
const dos = conCritica.filter((c) => c.criticas.length >= 2).at(-1);
const encargo: Encargo = { tema: 'emulación', idioma: 'es', minutos: 10, topeUsd: 1 };
console.log('E2 · el ciclo, con el expediente y las críticas reales, lleva tensiones y memoria a cada reescritura');
const r2 = dos ? await e2(dos, encargo) : false;
if (!dos) console.log('  FALLA: no hay una corrida con dos críticas grabadas');
const r3 = dos ? await e3(dos, encargo) : false;
console.log(`\nE3 · un crítico que nunca aprueba frena en su sexta ronda\n  ${veredicto(r3)}\n`);

console.log(`\nE5 · con el reparto de hechos de reserva, el guion de cero cae en rango (${RANGO.join('–')} palabras) en todos los esqueletos grabados`);
const escrituras = await leeEscrituras(corridas);
const r5 = e5(escrituras, PROMPT_ACTUAL, RANGO);
console.log(`  ${veredicto(r5)}\n`);
console.log('E6 · la caché del proveedor: el prefijo común de los capítulos se puede cachear');
const { ok: r6, ahorro: ahorroCache } = await e6(escrituras.filter((w) => w.creada >= PROMPT_ACTUAL).sort((a, b) => a.creada.localeCompare(b.creada)).at(-1)!, await parteDeEntrada(corridas));
console.log(`  ${veredicto(r6)}\n`);
console.log('E7 · la última corrida se repite gratis desde la caché hasta la poda final, y solo la revisión extra es nueva');
const ultima = corridas.filter((c) => c.criticas.length).sort((a, b) => a.rondas[0]!.cuando.localeCompare(b.rondas[0]!.cuando)).at(-1)!;
const r7 = await e7(ultima);
console.log(`  ${veredicto(r7)}\n`);
console.log('E8 · el revisor del grafo atrapa gratis una parte de lo que bloquea el crítico, sin marcar de más');
const salida = await mkdtemp(join(tmpdir(), 'emula-e8-'));
const { ok: r8, cobertura } = await e8(corridas, salida);
console.log(`  ${veredicto(r8)} (cobertura ≥ 25 % y falsas alarmas ≤ 20 %)\n`);

const p = { ...mide(corridas), ahorroCache };
console.log('Medido en las corridas grabadas:');
console.log(`  vueltas que se van en el código: ${pct(p.q, 1)} (${pct(p.qEvitable, 1)} sin las podables ni el largo de la ronda 1) · hallazgos de la primera crítica: ${p.primeras.join(', ')} · tocan una tensión: ${pct(p.tau, 1)}`);
console.log(`  de una crítica a la siguiente (${p.pares.length} pares: ${p.pares.map(([a, b]) => `${a}→${b}`).join(', ')}): sigue el ${pct(p.persiste, 1)} de lo anterior y aparecen ${p.piso.toFixed(1)} nuevos en cada pasada`);
console.log(`  en la cabecera cae el ${pct(p.cabecera, 1)} de los bloqueantes · USD: escritura inicial ${p.inicialUsd.toFixed(3)} · reparación de código ${p.codigoUsd.toFixed(3)} · crítico ${p.criticoUsd.toFixed(3)} · reescritura tras el crítico ${p.reescrituraUsd.toFixed(3)}`);
console.log(`  OJO: con un piso de ${p.piso.toFixed(1)}, una pasada sale limpia el ${pct(Math.exp(-p.piso), 1)} de las veces aunque todo lo anterior esté arreglado.\n`);
const N = arg('corridas', 20000), S = arg('semilla', 20261120), resto = arg('resto', 0.6), margen = arg('margen', NaN);
console.log(`Proyección (${N} corridas emuladas, semilla ${S}). La eficacia contra las tensiones es SUPUESTO, y también que la persona resuelva lo que se le pide. La persona al final se enciende con DOCUMENTAL_PERSONA=1; el revisor del grafo, con el conocimiento 0.4.0.`);
console.log('  escenario                                              aprueba   USD medio   USD p90');
const base = { rondas: 6, codigoAparte: true, largoYPoda: true, cache: true };
const escenarios: Escenario[] = [
  { nombre: 'antes: 4 vueltas, el código las gasta', rondas: 4, codigoAparte: false, eficacia: 0 },
  { nombre: 'implementado sin poda final, tensiones al 50 %', ...base, eficacia: 0.5 },
  { nombre: 'implementado con poda final, tensiones al 50 %', ...base, eficacia: 0.5, podaFinal: true },
  { nombre: 'implementado con poda final, tensiones al 100 % (cota)', ...base, eficacia: 1, podaFinal: true },
  { nombre: '+ una persona al final', ...base, eficacia: 0.5, podaFinal: true, personaAlFinal: true },
  { nombre: '+ revisor del grafo (E8), tensiones al 50 %', ...base, eficacia: 0.5, podaFinal: true, grafo: cobertura },
  { nombre: '+ revisor del grafo y persona al final', ...base, eficacia: 0.5, podaFinal: true, personaAlFinal: true, grafo: cobertura },
  // Corrección por frase. Medido el 2026-11-21 repitiendo de la caché 33e576f3 y 77404c5f: de los bloqueantes de las rondas
  // 2 en adelante, 8 de 29 y 1 de 9 cayeron en frases que el guionista cambió sin que se le pidiera (9 de 38 juntas). Que
  // el piso baje en esa proporción es SUPUESTO: el central, las dos juntas; el prudente, la corrida con menos efecto.
  { nombre: '+ corrección por frase (SUPUESTO: piso −24 %)', ...base, eficacia: 0.5, podaFinal: true, personaAlFinal: true, grafo: cobertura, piso: 1 - 9 / 38 },
  { nombre: '+ corrección por frase, prudente (SUPUESTO: −11 %)', ...base, eficacia: 0.5, podaFinal: true, personaAlFinal: true, grafo: cobertura, piso: 1 - 1 / 9 },
];
const out = escenarios.map((e) => { const x = proyecta(p, e, N, S); console.log(`  ${e.nombre.padEnd(53)} ${pct(x.aprueba, 1).padStart(6)}   ${x.medio.toFixed(2).padStart(8)}   ${x.p90.toFixed(2).padStart(7)}`); return x; });
const central = out[6]!;
const r4 = central.aprueba >= 0.8;
console.log(`\nE4 · con todo lo implementado ENCENDIDO (grafo y persona) y el supuesto central (50 %), el guion aprueba al menos 8 de cada 10 veces\n  ${veredicto(r4)} (${pct(central.aprueba, 1)})`);
const necesita = central.p90 + resto;
console.log(`\nPresupuesto: guion p90 ${central.p90.toFixed(2)} + resto de la producción ${resto.toFixed(2)} (estimado del spec, no medido) = ${necesita.toFixed(2)} USD${Number.isFinite(margen) ? ` · margen de la llave ${margen.toFixed(2)}: ${veredicto(margen >= necesita).trim()}` : ''}`);
console.log(`\n${[r1, r2, r3, r4, r5, r6, r7, r8].filter(Boolean).length}/8 evaluaciones pasan`);
process.exitCode = r1 && r2 && r3 && r5 && r6 && r8 ? 0 : 1;
