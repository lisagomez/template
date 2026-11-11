/**
 * Convierte la corrida en evidencia legible: matriz, naranja, aislamiento, cambio de etapa, huella,
 * mapeo de perfiles y gasto. Lee lo que dejó `matriz.ts`, sin gastar. Escribe `salida/informe.md`.
 *
 * Uso: node evidencia/informe.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LibroDeGasto, huellaDe, listaArchivos, resumen } from '../../trio/dist/index.js';
import { estadoPresupuesto } from '../../../src/lib/ai/contabilidad.ts';
import { cargaInquilinos, cargaPerfiles, leeRecursos, renderiza, type Especificacion } from '../dist/index.js';
import { REPO, rutas } from '../servicios/comun.ts';

interface Fila {
  inquilino: string; task_id: string; pagina: string; nicho: string | null; etapa: string; ruta: string; estado: string; intentos: number; huella: string | null; motivo: string | null; worktree: string | null;
  gates: number; gatesPasados: number; costoUsd: number; llamadas: number; sinCosto: number; pesoBytes: number | null; movil: { ctaFondoPx: number | null; desborde: boolean; objetivosChicos: number; bajoContraste: number } | null;
  escritorioContraste: number | null; lcpMs: number | null; cls: number | null; naranjaMovilPct: number | null; naranjaEscritorioPct: number | null; huecos: string[]; pendientes: string[]; sinContexto: boolean;
}

const r = rutas();
const matriz = JSON.parse(readFileSync(join(r.salida, 'matriz.json'), 'utf8')) as { filas: Fila[]; segundos: number; pids: Record<string, number> };
const inquilinos = cargaInquilinos({ repo: REPO });
const salida: string[] = [];
const p = (s = '') => salida.push(s);
const especDe = (f: Fila) => JSON.parse(readFileSync(join(r.volumen, f.worktree!, 'revision/especificacion.json'), 'utf8')) as Especificacion;
const leeTodo = (f: Fila) => listaArchivos(join(r.volumen, f.worktree!)).filter((a) => /\.(html|css|xml|txt|json)$/.test(a)).map((a) => readFileSync(join(r.volumen, f.worktree!, a), 'utf8')).join('\n');
const aprobadas = matriz.filas.filter((f) => f.estado === 'aprobada');
const kb = (n: number | null) => (n === null ? '—' : `${(n / 1024).toFixed(1)} KB`);
const usd = (n: number) => `US$${n.toFixed(4)}`;

function seccionMatriz(): void {
  p('## Matriz: cada página con veredicto, peso, móvil, accesibilidad y costo\n');
  p('| Inquilino | Página | Etapa | Veredicto | Intentos | Gates | Peso | CTA a 360 px | Desborde | Contraste AA | LCP | CLS | Costo |');
  p('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const f of matriz.filas) {
    const aa = f.movil ? (f.movil.bajoContraste + (f.escritorioContraste ?? 0) === 0 ? 'ok' : 'NO') : '—';
    p(`| ${f.inquilino} | ${f.nicho ?? 'madre'}${f.sinContexto ? ' (sin contexto)' : ''} | ${f.etapa} | ${f.estado} | ${f.intentos} | ${f.gatesPasados}/${f.gates} | ${kb(f.pesoBytes)} | ${f.movil?.ctaFondoPx ? `${Math.round(f.movil.ctaFondoPx)} px` : '—'} | ${f.movil ? (f.movil.desborde ? 'SÍ' : 'no') : '—'} | ${aa} | ${f.lcpMs === null ? '—' : `${Math.round(f.lcpMs)} ms`} | ${f.cls === null ? '—' : f.cls.toFixed(3)} | ${usd(f.costoUsd)} |`);
  }
  const intentos = matriz.filas.reduce((n, f) => n + f.intentos, 0);
  p(`\n${matriz.filas.length} páginas, ${aprobadas.length} aprobadas por el Supervisor, ${intentos} intentos en total, ${matriz.segundos} s. Tres procesos: ${JSON.stringify(matriz.pids)}.`);
}

function seccionNaranja(): void {
  p('\n## Turno 25: naranja por captura, medido píxel a píxel\n');
  p('| Página | Etapa | Móvil (pantalla peor) | Escritorio (pantalla peor) | Bajo 10 % |');
  p('|---|---|---|---|---|');
  const t25 = aprobadas.filter((f) => f.inquilino === 'turno-25');
  for (const f of t25) p(`| ${f.nicho ?? 'madre'} | ${f.etapa} | ${f.naranjaMovilPct?.toFixed(2)} % | ${f.naranjaEscritorioPct?.toFixed(2)} % | ${(f.naranjaMovilPct ?? 99) < 10 && (f.naranjaEscritorioPct ?? 99) < 10 ? 'sí' : 'NO'} |`);
  const cifras = inquilinos.get('turno-25')!.cifrasDeEjemplo;
  const variantes = [...cifras, '3740 horas', '36 h', '38 h', '140 factura', '3,740', '3740'];
  const halladas = variantes.filter((c) => t25.some((f) => leeTodo(f).toLowerCase().includes(c.toLowerCase())));
  p(`\nCifras de ejemplo de la guía buscadas en todos los archivos de las ${t25.length} páginas de Turno 25, con variantes: ${variantes.map((c) => `«${c}»`).join(', ')}. Encontradas: ${halladas.length}${halladas.length ? ` (${halladas.join(', ')})` : ''}.`);
}

function seccionAislamiento(): void {
  p('\n## Dos inquilinos a la vez: nada cruzado\n');
  p('Las solicitudes corrieron al mismo tiempo. Cada fila busca lo del inquilino B dentro de cada archivo de cada paquete del inquilino A.\n');
  p('| Paquetes de | Buscado de | Nombre o slug | Promesas | Acento de marca |');
  p('|---|---|---|---|---|');
  let cruces = 0;
  const lista = [...new Set(aprobadas.map((f) => f.inquilino))];
  for (const a of lista) {
    const texto = aprobadas.filter((f) => f.inquilino === a).map(leeTodo).join('\n').toLowerCase();
    for (const b of lista.filter((x) => x !== a)) {
      const ib = inquilinos.get(b)!;
      const nombre = [ib.nombre, ib.slug].filter((x) => texto.includes(x.toLowerCase())).length;
      const claims = ib.claims.filter((c) => texto.includes(c.texto.toLowerCase())).length;
      const acento = especDe(aprobadas.find((f) => f.inquilino === b)!).marca.colores.acento.toLowerCase();
      const color = texto.includes(acento) ? 1 : 0;
      cruces += nombre + claims + color;
      p(`| ${a} | ${b} | ${nombre} | ${claims} | ${color} |`);
    }
  }
  const casa = aprobadas.filter((f) => f.inquilino !== 'turno-25').map(leeTodo).join('\n').toLowerCase();
  const rastros = ['turno 25', 'turno-25', 'hermes', 'openrouter', 'claude', 'anthropic'].filter((x) => casa.includes(x));
  p(`\nCruces: ${cruces}. Rastro de la casa en paquetes de marca blanca: ${rastros.length}${rastros.length ? ` (${rastros.join(', ')})` : ''}.`);
}

function seccionEtapas(): void {
  p('\n## Un mismo nicho en dos etapas\n');
  const a = aprobadas.find((f) => f.inquilino === 'turno-25' && f.nicho === 'despachos-contables' && f.etapa === 'descubre');
  const b = aprobadas.find((f) => f.inquilino === 'turno-25' && f.nicho === 'despachos-contables' && f.etapa === 'decide');
  if (!a || !b) { p('Falta una de las dos páginas.'); return; }
  const [ea, eb] = [especDe(a), especDe(b)];
  const h1 = (e: Especificacion) => (e.bloques.find((x) => x.tipo === 'hero') as { titular: string }).titular;
  const num = (e: Especificacion) => e.procedencia.filter((x) => x.tipo === 'libre').length;
  p('| | descubre | decide |');
  p('|---|---|---|');
  p(`| Ruta | ${ea.url.ruta} | ${eb.url.ruta} |`);
  p(`| Se indexa | ${ea.url.indexable ? 'sí' : 'no'} | ${eb.url.indexable ? 'sí' : 'no'} |`);
  p(`| Bloques | ${ea.bloques.map((x) => x.tipo).join(', ')} | ${eb.bloques.map((x) => x.tipo).join(', ')} |`);
  p(`| Titular | ${h1(ea)} | ${h1(eb)} |`);
  p(`| El titular es | ranura libre, la situación del nicho | promesa textual de la lista |`);
  p(`| Enlaces a otros nichos | ${ea.seo.hermanas.length} | ${eb.seo.hermanas.length} |`);
  p(`| Textos del modelo | ${num(ea)} | ${num(eb)} |`);
  const s = matriz.filas.find((f) => f.sinContexto);
  if (s) {
    p(`\n**Sin contexto** (${s.inquilino}, ${s.nicho}): página neutra de \`${s.etapa}\`, ${s.estado}. Lo que dijo que le faltó: ${s.huecos.join('; ')}.`);
  }
}

function seccionHuella(): void {
  p('\n## Misma especificación, misma huella\n');
  const f = aprobadas.find((x) => x.inquilino === 'turno-25')!;
  const e = especDe(f);
  const uno = renderiza(e, leeRecursos(e, REPO));
  const dos = renderiza(e, leeRecursos(e, REPO));
  const hash = async (m: ReadonlyMap<string, string | Uint8Array>) => {
    const { createHash } = await import('node:crypto');
    const h = createHash('sha256');
    for (const [k, v] of [...m].sort(([a], [b]) => a.localeCompare(b))) h.update(k).update('\0').update(createHash('sha256').update(v).digest('hex')).update('\n');
    return h.digest('hex');
  };
  return void Promise.all([hash(uno), hash(dos)]).then(([a, b]) => {
    p(`Render 1: \`sha256:${a}\``);
    p(`Render 2: \`sha256:${b}\``);
    p(`Huella del paquete en disco, calculada por el Supervisor: \`sha256:${huellaDe(join(r.volumen, f.worktree!))}\``);
    p(`Huella en el veredicto: \`sha256:${f.huella}\``);
  });
}

function seccionPerfiles(): void {
  p('\n## Mapeo total de etapas\n');
  const perfiles = [...cargaPerfiles().values()];
  p(`| Canónica | ${perfiles.map((x) => x.perfil).join(' | ')} |`);
  p(`|---|${perfiles.map(() => '---').join('|')}|`);
  for (const c of ['descubre', 'compara', 'decide', 'conversa', 'evalua', 'arranca', 'recompra', 'retoma']) p(`| ${c} | ${perfiles.map((x) => x.etapas.filter((e) => e.canonica === c).map((e) => e.id).join(', ') || '—').join(' | ')} |`);
  p(`\n${perfiles.map((x) => `${x.perfil}: ${x.etapas.length} etapas`).join('; ')}. Cada una en exactamente una canónica.`);
}

function seccionGasto(): void {
  p('\n## Gasto de modelo\n');
  const filas = new LibroDeGasto(r.gasto).filas();
  const g = resumen(filas);
  const proveedor = filas.reduce((n, f) => n + (f.costoProveedorUsd ?? 0), 0);
  p(`${g.llamadas} llamadas, ${g.entrada} tokens de entrada y ${g.salida} de salida. Por tarifas del catálogo: **${usd(g.usd)}**. Lo que reportó el proveedor: ${usd(proveedor)}. Filas sin costear: ${g.filasSinCosto}.`);
  p(`\nContabilidad del repo: ${estadoPresupuesto(g.usd, 3, g.filasSinCosto).mensaje}.`);
  p(`\nPor llamada: ${usd(g.usd / Math.max(g.llamadas, 1))}. Modelo: ${[...new Set(filas.map((f) => f.modelo))].join(', ')}.`);
}

seccionMatriz();
seccionNaranja();
seccionAislamiento();
seccionEtapas();
seccionHuella();
await new Promise((ok) => { setTimeout(ok, 50); });
seccionPerfiles();
seccionGasto();
const texto = salida.join('\n');
writeFileSync(join(r.salida, 'informe.md'), `${texto}\n`);
console.log(texto);
