'use client';
/**
 * Entrevista de una parte: su plan de vida y su cobertura con la propuesta del estratega. RF-3 y RF-4: quien mira ve
 * sus montos; de las demás partes solo ve la cobertura agregada (porcentaje), nunca sus montos.
 */
import { useMemo, useState } from 'react';
import { lecturaPartes, simula, type Caso } from '../../../../tools/estratega-360/dist/index.js';
import type { Estrategia } from '../types';
import { COLOR_BANDA, eq, pct, pesos, sinFicticio } from '../lib/formato';

type Plan = Caso['planVida'][number];

export function VistaEntrevista({ caso, estrategia }: { caso: Caso; estrategia: Estrategia }) {
  const conPlan = caso.partes.filter((p) => caso.planVida.some((v) => v.id === p.id));
  const [quien, setQuien] = useState(conPlan[0]!.id);
  const [planes, setPlanes] = useState<Record<string, Plan>>(() => Object.fromEntries(caso.planVida.map((v) => [v.id, v])));
  const casoVivo = useMemo(() => ({ ...caso, planVida: Object.values(planes) }), [caso, planes]);
  const lectura = useMemo(() => lecturaPartes(simula(casoVivo, { ajustes: estrategia.propuesta.ajustes })), [casoVivo, estrategia]);
  const mia = lectura.partes.find((p) => p.id === quien)!;
  const plan = planes[quien]!;
  const cambia = (k: keyof Plan, v: string) => setPlanes((x) => ({ ...x, [quien]: { ...x[quien]!, [k]: ['prioridad', 'nota', 'riesgo', 'dedicacion'].includes(k) ? v : Number(v) } }));
  const numero = (k: 'objetivoHoy' | 'objetivo3a' | 'patrimonio10a', etiqueta: string) => (
    <label className="block text-sm">{etiqueta}
      <input type="number" min={0} step={1000} className="mt-1 w-full rounded border border-border bg-background px-2 py-1 tabular-nums" value={plan[k]} onChange={(e) => cambia(k, e.target.value)} data-prueba={`campo-${k}`} />
    </label>
  );
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
      <section className="space-y-3 rounded-xl bg-card p-4 ring-1 ring-border" data-prueba="entrevista">
        <label className="block text-sm font-medium">Quién responde (la vista es suya)
          <select className="mt-1 w-full rounded border border-border bg-background px-2 py-1" value={quien} onChange={(e) => setQuien(e.target.value)} data-prueba="quien">
            {conPlan.map((p) => <option key={p.id} value={p.id}>{sinFicticio(p.nombre)} · {p.rol}</option>)}
          </select>
        </label>
        <p className="text-xs text-muted-foreground">Aporta {pesos(mia.vpAporta)} en valor presente (efectivo, propiedad intelectual, red y su tiempo a valor de mercado) y recibe {pesos(mia.vpRecibe)}.</p>
        {numero('objetivoHoy', `Ingreso mensual que necesita hoy (${mia.anioHoy})`)}
        {numero('objetivo3a', `Ingreso mensual a tres años (${mia.anio3a})`)}
        {numero('patrimonio10a', 'Patrimonio objetivo a diez años')}
        <label className="block text-sm">Prioridad
          <select className="mt-1 w-full rounded border border-border bg-background px-2 py-1" value={plan.prioridad} onChange={(e) => cambia('prioridad', e.target.value)}>
            {['liquidez', 'equilibrio', 'crecimiento', 'patrimonio'].map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <p className="text-sm italic text-muted-foreground">«{plan.nota}»</p>
      </section>
      <section className="space-y-3 rounded-xl bg-card p-4 ring-1 ring-border" data-prueba="cobertura">
        <h2 className="font-semibold">Su plan de vida con la propuesta del estratega</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {[['Hoy', mia.coberturaHoy, mia.ingresoMensualHoy, plan.objetivoHoy], ['A tres años', mia.cobertura3a, mia.ingresoMensual3a, plan.objetivo3a], ['Patrimonio', mia.coberturaPatrimonio, mia.patrimonioFin, plan.patrimonio10a]].map(([k, c, recibe, objetivo]) => (
            <div key={String(k)} className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">{k}</p>
              <p className="text-2xl font-bold tabular-nums" data-prueba={`cobertura-${k}`}>{pct(c as number | null)}</p>
              <p className="text-xs text-muted-foreground">{pesos(recibe as number)} de {pesos(objetivo as number)}</p>
            </div>
          ))}
        </div>
        <p className="text-sm">Índice de equilibrio: <span className={`rounded px-2 py-0.5 ${COLOR_BANDA[mia.banda]}`}>{eq(mia.equilibrio)} · {mia.banda}</span></p>
        <h3 className="pt-2 text-sm font-semibold">Las demás partes (solo cobertura agregada; sus montos no se muestran)</h3>
        <ul className="grid gap-1 text-sm sm:grid-cols-2" data-prueba="otras-partes">
          {lectura.partes.filter((p) => p.id !== quien && caso.planVida.some((v) => v.id === p.id)).map((p) => (
            <li key={p.id} className="flex justify-between rounded bg-muted/40 px-2 py-1"><span>{sinFicticio(p.nombre)}</span><span className="tabular-nums">{pct(p.cobertura3a)} a tres años</span></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
