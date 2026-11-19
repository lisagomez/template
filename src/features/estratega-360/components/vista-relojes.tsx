'use client';
/** Los tres relojes de un libro (o del consolidado): producción → devengo → caja, por año y mes, con el puente de un mes. */
import { useMemo, useState } from 'react';
import { simula, type Caso } from '../../../../tools/estratega-360/dist/index.js';
import type { Estrategia } from '../types';
import { anioDe, millones, pct, pesos } from '../lib/formato';

type Fila = ReturnType<typeof simula>['finanzas'][number];
const CAMPOS = ['produccion_bruta', 'ajustes_contractuales', 'ingresos', 'intercompania_ingresos', 'castigos', 'cxc', 'anticipos', 'cobros_operativos', 'cobros_aplicados', 'anticipos_recibidos', 'anticipos_aplicados', 'costo_atencion', 'opex', 'ebitda', 'fco', 'fcl', 'pagos_operativos', 'caja', 'deuda', 'inventario', 'cxp', 'bono_por_pagar', 'retenciones_por_enterar', 'ingreso_diferido', 'impuestos_pagados'] as const;
type Campo = (typeof CAMPOS)[number];

/** Suma los libros mes a mes; los saldos (caja, CxC…) también suman entre libros. */
function serie(filas: Fila[], libro: string): Record<Campo | 'mes', number | string>[] {
  const porMes = new Map<string, Record<string, number | string>>();
  for (const f of filas.filter((x) => libro === 'todos' || x.libro === libro)) {
    const y = porMes.get(f.mes) ?? { mes: f.mes };
    for (const c of CAMPOS) y[c] = ((y[c] as number) ?? 0) + f[c];
    porMes.set(f.mes, y);
  }
  return [...porMes.values()] as Record<Campo | 'mes', number | string>[];
}

function Lineas({ datos }: { datos: { mes: string; ic: number; caja: number }[] }) {
  const max = Math.max(1, ...datos.flatMap((d) => [d.ic, d.caja]));
  const x = (i: number) => (i / Math.max(1, datos.length - 1)) * 600;
  const y = (v: number) => 140 - (v / max) * 130;
  const ruta = (k: 'ic' | 'caja') => datos.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join(' ');
  return (
    <svg viewBox="0 0 600 150" className="h-36 w-full" role="img" aria-label="Ingreso contratado frente a lo cobrado, por mes">
      <path d={ruta('ic')} fill="none" stroke="currentColor" strokeWidth="2" className="text-primary" />
      <path d={ruta('caja')} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 4" className="text-emerald-600 dark:text-emerald-400" />
    </svg>
  );
}

function Puente({ f, p }: { f: Record<string, number | string>; p: Record<string, number | string> | undefined }) {
  const n = (k: Campo) => Number(f[k] ?? 0);
  const prev = (k: Campo) => Number(p?.[k] ?? 0);
  const icServ = n('ingresos') - n('intercompania_ingresos');
  const filas: [string, number, boolean?][] = [
    ['Producción bruta (lista)', n('produccion_bruta') - n('intercompania_ingresos')],
    ['− ajustes contractuales (contra-ingreso)', -n('ajustes_contractuales')],
    ['= Ingreso contratado (devengo)', icServ, true],
    ['− castigos', -n('castigos')],
    ['− Δ cuentas por cobrar', -(n('cxc') - prev('cxc'))],
    ['+ Δ anticipos', n('anticipos') - prev('anticipos')],
    ['= Cash inflow operativo (caja)', n('cobros_operativos'), true],
    ['Base de una regalía: cobros aplicados', n('cobros_aplicados')],
    ['EBITDA devengado', n('ebitda'), true],
    ['FCO (método directo)', n('fco'), true],
    ['FCL del inversionista', n('fcl'), true],
  ];
  return (
    <table className="w-full text-sm" data-prueba="puente">
      <tbody>
        {filas.map(([k, v, total]) => (
          <tr key={k} className={total ? 'border-t border-border font-semibold' : ''}>
            <td className="py-1 pr-2">{k}</td><td className="py-1 text-right tabular-nums">{pesos(v)}</td>
          </tr>
        ))}
        <tr><td className="pt-2 text-xs text-muted-foreground" colSpan={2}>Fórmula vieja (cobrado − costo − opex): {pesos(n('cobros_operativos') - n('costo_atencion') - n('opex'))}; mezcla caja con devengo.</td></tr>
      </tbody>
    </table>
  );
}

/** El saldo de apertura del libro (o de todos): contra él se mide la variación del primer mes. */
function saldoInicial(caso: Caso, libro: string): Record<string, number> {
  const ls = caso.libros.filter((l) => libro === 'todos' || l.id === libro)
  return { cxc: ls.reduce((a, l) => a + l.saldosIniciales.cxc, 0), anticipos: ls.reduce((a, l) => a + l.saldosIniciales.anticipos, 0) }
}

export function VistaRelojes({ caso, estrategia }: { caso: Caso; estrategia: Estrategia }) {
  const [terminos, setTerminos] = useState<'inicial' | 'estratega'>('estratega');
  const [libro, setLibro] = useState(caso.libros.length > 1 && caso.registros.length ? caso.registros[0]!.libro : 'todos');
  const sim = useMemo(() => simula(caso, terminos === 'estratega' ? { ajustes: estrategia.propuesta.ajustes } : {}), [caso, estrategia, terminos]);
  const s = useMemo(() => serie(sim.finanzas, libro), [sim, libro]);
  const [mes, setMes] = useState(caso.registros[0]?.mes ?? s.find((f) => String(f.mes) > caso.corte)?.mes as string ?? caso.corte);
  const anios = [...new Set(s.map((f) => anioDe(String(f.mes))))];
  const sumaAnio = (a: number, k: Campo) => s.filter((f) => anioDe(String(f.mes)) === a).reduce((t, f) => t + Number(f[k]), 0);
  const fin = (a: number, k: Campo) => Number(s.filter((f) => anioDe(String(f.mes)) === a).at(-1)?.[k] ?? 0);
  const i = s.findIndex((f) => f.mes === mes);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label>Libro <select className="rounded border border-border bg-card px-2 py-1" value={libro} onChange={(e) => setLibro(e.target.value)} data-prueba="libro">
          <option value="todos">Todos (suma; la intercompañía se ve en Estructura)</option>
          {caso.libros.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
        </select></label>
        <label>Términos <select className="rounded border border-border bg-card px-2 py-1" value={terminos} onChange={(e) => setTerminos(e.target.value as 'inicial' | 'estratega')}>
          <option value="estratega">Propuesta del estratega</option><option value="inicial">Iniciales</option>
        </select></label>
      </div>
      <section className="overflow-x-auto rounded-xl bg-card p-3 ring-1 ring-border">
        <h2 className="mb-2 font-semibold">Por año: producción → devengo → caja</h2>
        <p className="mb-2 text-xs text-muted-foreground">ISR y PTU del modelo, simplificados (sin pagos provisionales): no son cifras fiscales. El contador las dictamina.</p>
        <table className="w-full min-w-[720px] text-right text-sm tabular-nums" data-prueba="relojes-anual">
          <thead className="text-xs text-muted-foreground"><tr><th className="text-left">Año</th><th>Producción</th><th>Ajustes</th><th>IC</th><th>Cobros op.</th><th>Conv. a caja</th><th>EBITDA</th><th>Margen / IC</th><th>FCO</th><th>FCL</th><th>Caja dic.</th><th>Deuda dic.</th></tr></thead>
          <tbody>{anios.map((a) => {
            const ic = sumaAnio(a, 'ingresos') - sumaAnio(a, 'intercompania_ingresos');
            return (
              <tr key={a} className="border-t border-border">
                <td className="text-left">{a}</td><td>{millones(sumaAnio(a, 'produccion_bruta') - sumaAnio(a, 'intercompania_ingresos'))}</td><td>{millones(sumaAnio(a, 'ajustes_contractuales'))}</td>
                <td>{millones(ic)}</td><td>{millones(sumaAnio(a, 'cobros_operativos'))}</td><td>{pct(ic ? sumaAnio(a, 'cobros_operativos') / ic : null)}</td>
                <td>{millones(sumaAnio(a, 'ebitda'))}</td><td>{pct(ic ? sumaAnio(a, 'ebitda') / ic : null, 1)}</td><td>{millones(sumaAnio(a, 'fco'))}</td><td>{millones(sumaAnio(a, 'fcl'))}</td>
                <td>{millones(fin(a, 'caja'))}</td><td>{millones(fin(a, 'deuda'))}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl bg-card p-3 ring-1 ring-border">
          <h2 className="font-semibold">Devengo frente a caja, mes a mes</h2>
          <p className="text-xs text-muted-foreground">Línea continua: ingreso contratado. Punteada: cash inflow operativo. La distancia es el capital de trabajo que pide el caso.</p>
          <Lineas datos={s.map((f) => ({ mes: String(f.mes), ic: Number(f.ingresos) - Number(f.intercompania_ingresos), caja: Number(f.cobros_operativos) }))} />
        </section>
        <section className="rounded-xl bg-card p-3 ring-1 ring-border">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-semibold">El puente de un mes</h2>
            <select className="rounded border border-border bg-card px-2 py-1 text-sm" value={mes} onChange={(e) => setMes(e.target.value)} data-prueba="mes">{s.map((f) => <option key={String(f.mes)}>{String(f.mes)}</option>)}</select>
          </div>
          {i >= 0 ? <Puente f={s[i]!} p={s[i - 1] ?? saldoInicial(caso, libro)} /> : null}
          {caso.registros.some((r) => r.mes === mes && (libro === r.libro)) ? <p className="mt-2 text-xs text-muted-foreground">Mes registrado: los hechos del cierre sustituyen a la simulación y los términos se aplican igual.</p> : null}
        </section>
      </div>
    </div>
  );
}
