'use client';
/**
 * Tablero con agente (RF-20 a RF-22): la instrucción se interpreta sin modelo de lenguaje, se muestra lo que se
 * entendió ANTES de aplicar, y el tablero resultante se valida con el Estudio (`validaDashboard`) contra el catálogo
 * de la capa semántica. Una métrica fuera del catálogo no se sustituye: se dice qué falta. Cada cambio es una versión.
 */
import { useMemo, useState } from 'react';
import { construyeCatalogo, validaDashboard, type Dashboard } from '../../../../tools/estudio-dashboards/dist/index.js';
import { simula, type Caso } from '../../../../tools/estratega-360/dist/index.js';
import foto from '../../../../tools/estratega-360/laboratorio/catalogo-semantico.json';
import base from '../../../../tools/estratega-360/laboratorio/tableros/ejecutivo.json';
import type { Estrategia } from '../types';
import { interpreta, textoEntendido, type Entendido } from '../lib/instruccion';
import { cifra, esPorcentaje } from '../lib/cifras';
import { pct, pesos } from '../lib/formato';

const catalogo = construyeCatalogo(foto as Parameters<typeof construyeCatalogo>[0], (foto as { dominios?: Record<string, string[]> }).dominios ?? {});
type Version = { n: number; tablero: Dashboard; nota: string };

/** La dimensión corta («libro») se resuelve al nombre que la capa da para esa métrica (p. ej. `finanzas_mes__libro`). */
function resuelve(metrica: string, corta: string | null): string | null {
  if (!corta) return null
  const m = catalogo.metricas.get(metrica)
  const preferidas = [corta, `__${corta}`, `__${corta}_nombre`, `__${corta}_id`]
  for (const p of preferidas) { const d = m?.dimensiones.find((x) => (p === corta ? x.nombre === p : x.nombre.endsWith(p))); if (d) return d.nombre }
  return corta
}

function componente(e: Entendido, n: number): Dashboard['componentes'][number] {
  const id = `c${n}_${e.tipo}`
  const dim = resuelve(e.metricas[0] ?? '', e.dimension)
  if (e.tipo === 'linea') return { id, tipo: 'linea', metrica: e.metricas[0] ?? '', grano: 'month' } as Dashboard['componentes'][number]
  if (e.tipo === 'barras') return { id, tipo: 'barras', metrica: e.metricas[0] ?? '', dimension: dim ?? '' } as Dashboard['componentes'][number]
  if (e.tipo === 'tabla') return { id, tipo: 'tabla', metricas: e.metricas, dimension: dim ?? '', top: 12 } as Dashboard['componentes'][number]
  return { id, tipo: 'kpis', metricas: e.metricas } as Dashboard['componentes'][number]
}

const metricasDe = (c: Dashboard['componentes'][number]): string[] => ('metricas' in c && Array.isArray(c.metricas) ? c.metricas : 'metrica' in c && typeof c.metrica === 'string' ? [c.metrica] : [])

export function VistaTablero({ caso, estrategia }: { caso: Caso; estrategia: Estrategia }) {
  const inicial = useMemo(() => ({ ...(base as unknown as Dashboard), filtros: { ...(base as unknown as Dashboard).filtros, periodo: { desde: `${Number(caso.corte.slice(0, 4)) + 1}-01`, hasta: caso.fin } } }), [caso])
  const [versiones, setVersiones] = useState<Version[]>([{ n: 1, tablero: inicial, nota: 'tablero ejecutivo del laboratorio' }])
  const [abierta, setAbierta] = useState(1)
  const [texto, setTexto] = useState('')
  const [entendido, setEntendido] = useState<Entendido | null>(null)
  const [errores, setErrores] = useState<string[]>([])
  const sim = useMemo(() => simula(caso, { ajustes: estrategia.propuesta.ajustes }), [caso, estrategia])
  const actual = versiones.find((v) => v.n === abierta)!.tablero
  const propuesto = entendido ? { ...actual, componentes: [...actual.componentes, componente(entendido, actual.componentes.length + 1)], ...(entendido.periodo ? { filtros: { ...actual.filtros, periodo: entendido.periodo } } : {}) } : null
  const aplica = () => {
    if (!propuesto) return
    const v = validaDashboard(catalogo, propuesto)
    if (!v.ok) { setErrores(v.errores.map((e) => e.mensaje)); return }
    const n = Math.max(...versiones.map((x) => x.n)) + 1
    setVersiones([...versiones, { n, tablero: v.valor, nota: texto }]); setAbierta(n); setEntendido(null); setTexto(''); setErrores([])
  }
  const periodo = actual.filtros.periodo
  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <section className="space-y-3 rounded-xl bg-card p-4 ring-1 ring-border" data-prueba="tablero">
        <h2 className="font-semibold">{actual.titulo} · versión {abierta} · {periodo.desde} a {periodo.hasta}</h2>
        {actual.componentes.map((c) => (
          <div key={c.id} className="rounded-lg bg-muted/40 p-3">
            <p className="text-xs text-muted-foreground">{c.tipo} · {c.id}</p>
            <ul className="grid gap-2 sm:grid-cols-3">{metricasDe(c).map((m) => { const v = cifra(sim, m, periodo); return (
              <li key={m}><p className="text-xs text-muted-foreground">{catalogo.metricas.get(m)?.etiqueta ?? m}</p><p className="font-semibold tabular-nums">{v === null ? 'se consulta en la capa semántica' : esPorcentaje(m) ? pct(v, 1) : pesos(v)}</p></li>
            ) })}</ul>
          </div>
        ))}
      </section>
      <section className="space-y-3 rounded-xl bg-card p-4 ring-1 ring-border">
        <label className="block text-sm font-medium">Pide una vista en una frase
          <input className="mt-1 w-full rounded border border-border bg-background px-2 py-1" value={texto} onChange={(e) => { setTexto(e.target.value); setEntendido(null); setErrores([]) }}
            onKeyDown={(e) => { if (e.key === 'Enter') setEntendido(interpreta(texto)) }} placeholder="p. ej. muestra flujo operativo y ebitda por libro en 2028" data-prueba="instruccion" />
        </label>
        <button className="rounded bg-primary px-3 py-1.5 text-sm text-primary-foreground" onClick={() => setEntendido(interpreta(texto))} data-prueba="entender">Entender</button>
        {entendido ? (
          <div className="space-y-2 rounded-lg bg-muted/50 p-3 text-sm" data-prueba="entendido">
            <p><b>Entendí:</b> {textoEntendido(entendido)}</p>
            <p className="text-xs text-muted-foreground">Toca: agrega el componente {componente(entendido, actual.componentes.length + 1).id}{entendido.periodo ? ' y cambia el periodo' : ''}. Nada cambia hasta que apliques.</p>
            <button className="rounded bg-primary px-3 py-1 text-primary-foreground" onClick={aplica} data-prueba="aplicar">Aplicar</button>
          </div>
        ) : null}
        {errores.length ? <ul className="rounded-lg bg-red-50 p-3 text-sm text-red-900 dark:bg-red-950/50 dark:text-red-100" data-prueba="rechazo">{errores.map((e) => <li key={e}>{e}</li>)}<li className="pt-1 text-xs">No se sustituye por otra métrica: si hace falta, se propone al catálogo.</li></ul> : null}
        <div>
          <h3 className="text-sm font-semibold">Versiones</h3>
          <ul className="text-sm">{versiones.map((v) => <li key={v.n}><button className={`underline-offset-2 ${v.n === abierta ? 'font-semibold' : 'underline'}`} onClick={() => setAbierta(v.n)}>v{v.n}</button> · {v.nota}</li>)}</ul>
        </div>
        <p className="text-xs text-muted-foreground">Catálogo {catalogo.version}: {catalogo.metricas.size} métricas de la capa semántica del Estratega. Las cifras las calcula el motor con la misma definición; la paridad SQL = motor la prueba dbt.</p>
      </section>
    </div>
  );
}
