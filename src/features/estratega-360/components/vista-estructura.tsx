'use client';
/** La estructura: libros, entidades y flujos intercompañía, y su eliminación al consolidar (CI_red = Σ CI − intercompañía). */
import { useMemo } from 'react';
import { consolida, simula, type Caso, type Movimiento } from '../../../../tools/estratega-360/dist/index.js';
import type { Estrategia } from '../types';
import { pct, pesos, sinFicticio } from '../lib/formato';

export function VistaEstructura({ caso, estrategia }: { caso: Caso; estrategia: Estrategia }) {
  const anio = Number(caso.corte.slice(0, 4)) + 1;
  const movs = useMemo(() => simula(caso, { ajustes: estrategia.propuesta.ajustes }).movimientos.filter((m) => m.mes.startsWith(String(anio))), [caso, estrategia, anio]);
  const ents = [...new Set(movs.map((m) => m.entidad))];
  const de = (xs: Movimiento[], dir: 'entrada' | 'salida') => xs.filter((m) => m.direccion === dir && m.actividad === 'operacion').reduce((a, m) => a + m.monto, 0);
  const c = consolida(movs.filter((m) => m.actividad === 'operacion'));
  const e = estrategia.estructura;
  return (
    <div className="space-y-4">
      <section className="grid gap-3 md:grid-cols-2 lg:grid-cols-3" data-prueba="libros">
        {e.entidades.map((x) => (
          <div key={x.id} className="rounded-xl bg-card p-3 ring-1 ring-border">
            <p className="font-semibold">{x.nombre}</p>
            <p className="text-xs text-muted-foreground">{x.figura.toUpperCase()} · IVA {x.iva}</p>
            <p className="pt-1 text-sm">{x.rol}</p>
            <p className="pt-1 text-xs text-muted-foreground">{x.responsabilidad}</p>
          </div>
        ))}
      </section>
      <section className="overflow-x-auto rounded-xl bg-card p-3 ring-1 ring-border">
        <h2 className="mb-2 font-semibold">Flujos intercompañía ({anio})</h2>
        {e.flujos.length ? (
          <table className="w-full min-w-[560px] text-sm" data-prueba="flujos">
            <thead className="text-xs text-muted-foreground"><tr><th className="text-left">Flujo</th><th className="text-left">Paga → recibe</th><th className="text-left">Base</th><th className="text-right">Anual</th><th className="text-left">Al consolidar</th></tr></thead>
            <tbody>{e.flujos.map((f) => (
              <tr key={f.id} className="border-t border-border"><td>{f.concepto}{f.restringido ? ' (restringido)' : ''}</td><td>{f.de} → {f.a}</td><td>{f.base === 'cobros_aplicados' ? `${pct(f.pct, 1)} de cobros aplicados` : f.base === 'ingresos' ? `${pct(f.pct, 1)} de ingresos` : f.base === 'fijo' ? `${pesos(f.monto)} al mes` : `${pesos(f.monto)} una vez`}</td><td className="text-right tabular-nums">{pesos(f.anual)}</td><td>se elimina</td></tr>
            ))}</tbody>
          </table>
        ) : <p className="text-sm text-muted-foreground">Este caso no tiene flujos entre sociedades: no hay nada que eliminar al consolidar.</p>}
      </section>
      <section className="overflow-x-auto rounded-xl bg-card p-3 ring-1 ring-border">
        <h2 className="mb-2 font-semibold">Consolidado operativo ({anio}): CI_red = Σ CI − intercompañía</h2>
        <table className="w-full min-w-[520px] text-right text-sm tabular-nums" data-prueba="consolidado">
          <thead className="text-xs text-muted-foreground"><tr><th className="text-left">Entidad</th><th>Cash inflow</th><th>Cash outflow</th><th>de lo cual intercompañía (entra / sale)</th></tr></thead>
          <tbody>
            {ents.map((x) => { const m = movs.filter((y) => y.entidad === x); const i = m.filter((y) => y.esIntercompania); return (
              <tr key={x} className="border-t border-border"><td className="text-left">{caso.entidades.find((y) => y.id === x)?.nombre ?? x}</td><td>{pesos(de(m, 'entrada'))}</td><td>{pesos(de(m, 'salida'))}</td><td>{pesos(de(i, 'entrada'))} / {pesos(de(i, 'salida'))}</td></tr>
            ) })}
            <tr className="border-t border-border"><td className="text-left">Suma sin eliminar</td><td>{pesos(c.sinEliminar.inflow)}</td><td>{pesos(c.sinEliminar.outflow)}</td><td>{pesos(c.intercompania.inflow)} / {pesos(c.intercompania.outflow)}</td></tr>
            <tr className="border-t-2 border-border font-semibold"><td className="text-left">Red consolidada</td><td>{pesos(c.red.inflow)}</td><td>{pesos(c.red.outflow)}</td><td>flujo neto {pesos(c.red.neto)} = {pesos(c.sinEliminar.neto)}</td></tr>
          </tbody>
        </table>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl bg-card p-3 ring-1 ring-border" data-prueba="beneficiarios">
          <h2 className="mb-1 font-semibold">Beneficiarios con 25 % o más</h2>
          <ul className="text-sm">{e.beneficiarios.length ? e.beneficiarios.map((b) => <li key={`${b.libro}-${b.parte}`}>{sinFicticio(b.nombre)}: {pct(b.pct)} de {caso.libros.find((l) => l.id === b.libro)?.nombre}</li>) : <li>Nadie llega a 25 % después de la ronda.</li>}</ul>
        </section>
        <section className="rounded-xl bg-card p-3 ring-1 ring-border" data-prueba="alertas">
          <h2 className="mb-1 font-semibold">Alertas de estructura</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">{e.alertas.map((a) => <li key={a.id}>{a.texto}{a.dictamen ? <span className="text-muted-foreground"> (dictamen: {a.dictamen})</span> : null}</li>)}</ul>
          <ul className="mt-2 text-xs text-muted-foreground">{e.ivaPorFigura.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      </div>
    </div>
  );
}
