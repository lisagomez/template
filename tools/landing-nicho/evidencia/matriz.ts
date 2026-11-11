/**
 * La matriz: 2 marcas ficticias × 3 nichos × 3 etapas, más Turno 25, por los tres procesos y con
 * modelo real. Las tres solicitudes van a la vez: es también la prueba de dos inquilinos sin cruce.
 * Deja `salida/matriz.json` para la galería y la nota de la parada.
 *
 * Uso: node evidencia/matriz.ts [--plantillas]
 */
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { huellaDe, listaArchivos, resumen, LibroDeGasto, type Veredicto } from '../../trio/dist/index.js';
import type { Laboratorio } from '../../trio/dist/a2a/index.js';
import type { Especificacion } from '../dist/index.js';
import { rutas } from '../servicios/comun.ts';
import { levantaLanding } from '../servicios/levanta.ts';
import { capturaPagina, creaMedidor, sirveCarpeta } from '../servicios/medidor.ts';
import { contextosDe, conversa, esperaTrio, solicitudDe, type PedidoLanding, type TareaVista } from './pide.ts';

const ETAPAS = ['descubre', 'compara', 'decide'];
const r = rutas();
mkdirSync(r.salida, { recursive: true });

const pedido = (inquilino: string, respuestas: PedidoLanding['respuestas']): PedidoLanding => ({
  inquilino, respuestas, entrada: { objetivo: 'Landings de nicho a conversión', etapas: ETAPAS, contextos: contextosDe(inquilino) },
});

const PEDIDOS = [
  pedido('turno-25', [{ respuesta: 'sí' }]),
  pedido('nogal-y-sal', [{ respuesta: 'sí' }]),
  pedido('faro-textil', [{ frase: 'azul marino y arena' }, { respuesta: 'sí' }, { respuesta: 'sí' }]),
];

const PAGINA_SIN_CONTEXTO: PedidoLanding = {
  inquilino: 'nogal-y-sal', entrada: { objetivo: 'Una landing, sin saber nada del tráfico', madre: false },
  respuestas: [{ respuesta: 'quita Capacitaciones y juntas' }, { respuesta: 'quita Eventos de empresa' }, { respuesta: 'sí' }],
};

interface Fila {
  inquilino: string; task_id: string; pagina: string; nicho: string | null; etapa: string; ruta: string; estado: string; intentos: number; huella: string | null; motivo: string | null;
  worktree: string | null; gates: number; gatesPasados: number; costoUsd: number; llamadas: number; sinCosto: number; pesoBytes: number | null;
  movil: { ctaFondoPx: number | null; desborde: boolean; objetivosChicos: number; bajoContraste: number } | null; escritorioContraste: number | null;
  lcpMs: number | null; cls: number | null; naranjaMovilPct: number | null; naranjaEscritorioPct: number | null; huecos: string[]; pendientes: string[]; sinContexto: boolean;
}

interface Traza { fila: { resultado: { worktree: string } | null; veredicto: Veredicto | null } }

async function filaDe(lab: Laboratorio, inq: string, t: TareaVista, medidor: ReturnType<typeof creaMedidor>, sinContexto: boolean): Promise<Fila> {
  const tr = (await lab.cliente().envia(inq, 'traza', { task_id: t.task_id })).artefactos.traza as unknown as Traza;
  const worktree = tr.fila.resultado?.worktree ?? null;
  const dir = worktree ? join(r.volumen, worktree) : null;
  const spec = dir ? (JSON.parse(readFileSync(join(dir, 'revision/especificacion.json'), 'utf8')) as Especificacion) : null;
  const filas = new LibroDeGasto(r.gasto).filas().filter((f) => f.task_id === t.task_id && f.inquilino === inq);
  const g = resumen(filas);
  const medida = dir && spec && t.estado === 'aprobada' ? await medidor.medir(dir, spec.marca.reglasDuras) : null;
  const naranja = 'El naranja ocupa menos del 10 % de una pantalla';
  const peso = dir ? listaArchivos(dir).filter((a) => a.startsWith('sitio/')).reduce((n, a) => n + statSync(join(dir, a)).size, 0) : null;
  const v = tr.fila.veredicto;
  return {
    inquilino: inq, task_id: t.task_id, pagina: spec?.pagina ?? '', nicho: spec?.nicho ?? null, etapa: spec?.etapa ?? '', ruta: spec?.url.ruta ?? '', estado: t.estado, intentos: t.intentos, huella: t.huella, motivo: t.motivo,
    worktree, gates: v?.gates.length ?? 0, gatesPasados: v?.gates.filter((x) => x.estado === 'paso').length ?? 0, costoUsd: g.usd, llamadas: g.llamadas, sinCosto: g.filasSinCosto, pesoBytes: peso,
    movil: medida ? { ctaFondoPx: medida.movil.ctaFondoPx, desborde: medida.movil.desborde, objetivosChicos: medida.movil.objetivosChicos.length, bajoContraste: medida.movil.bajoContraste.length } : null,
    escritorioContraste: medida?.escritorio.bajoContraste.length ?? null, lcpMs: medida?.lcpMs ?? null, cls: medida?.cls ?? null,
    naranjaMovilPct: medida?.movil.proporciones[naranja] ?? null, naranjaEscritorioPct: medida?.escritorio.proporciones[naranja] ?? null, huecos: spec?.huecos ?? [], pendientes: spec?.pendientes ?? [], sinContexto,
  };
}

async function capturas(filas: readonly Fila[]): Promise<void> {
  const b = await chromium.launch();
  for (const f of filas.filter((x) => x.estado === 'aprobada' && x.worktree)) {
    const s = await sirveCarpeta(join(r.volumen, f.worktree!, 'sitio'));
    const nombre = `${f.inquilino}--${f.nicho ?? 'madre'}--${f.etapa}${f.sinContexto ? '--sin-contexto' : ''}`;
    mkdirSync(join(r.salida, 'capturas'), { recursive: true });
    await capturaPagina(s.url, join(r.salida, 'capturas', nombre), b);
    await s.cierra();
  }
  await b.close();
}

const lab = await levantaLanding({ redactor: process.argv.includes('--plantillas') ? 'plantillas' : 'modelo', salida: 'inherit' });
const inicio = Date.now();
try {
  console.log(`PID ${JSON.stringify(lab.pids)}`);
  const c = lab.cliente();
  const solicitudes = await Promise.all([...PEDIDOS, PAGINA_SIN_CONTEXTO].map(async (p) => ({ p, ...(await conversa(c, p)) })));
  writeFileSync(join(r.salida, 'conversaciones.json'), JSON.stringify(solicitudes.map((s) => ({ inquilino: s.p.inquilino, id: s.vista.id, contextId: s.vista.contextId, conversacion: s.conversacion })), null, 1));
  const finales = await Promise.all(solicitudes.map(async (s) => ({ ...s, fin: await esperaTrio(lab, s.p.inquilino, s.vista.id, 3_000_000, (t) => {
    const n = (e: string) => t.filter((x) => x.estado === e).length;
    console.log(`${s.p.inquilino}: ${t.length} tareas, ${n('aprobada')} aprobadas, ${n('escalada')} escaladas, ${n('rechazada')} rechazadas`);
  }) })));
  const medidor = creaMedidor();
  const filas: Fila[] = [];
  for (const s of finales) for (const t of solicitudDe(s.fin).tareas) filas.push(await filaDe(lab, s.p.inquilino, t, medidor, s.p === PAGINA_SIN_CONTEXTO));
  await medidor.cierra();
  await capturas(filas);
  const gasto = resumen(new LibroDeGasto(r.gasto).filas());
  writeFileSync(join(r.salida, 'matriz.json'), JSON.stringify({ generada: new Date().toISOString(), segundos: Math.round((Date.now() - inicio) / 1000), pids: lab.pids, gasto, solicitudes: finales.map((s) => ({ inquilino: s.p.inquilino, id: s.vista.id, contextId: s.vista.contextId })), filas }, null, 1));
  console.log(`LISTO ${filas.length} páginas, ${filas.filter((f) => f.estado === 'aprobada').length} aprobadas, gasto ${JSON.stringify(gasto)}, ${Math.round((Date.now() - inicio) / 1000)} s`);
  for (const f of filas.filter((x) => x.estado !== 'aprobada')) console.log(`NO APROBADA ${f.inquilino} ${f.task_id}: ${f.estado}: ${f.motivo}`);
} finally {
  lab.cierra();
}

export { huellaDe };
