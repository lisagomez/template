'use client';
/** La lista de cumplimiento: cada término con su regla citada de `tools/conocimiento`, o «por sembrar» con su dictamen pendiente. */
import type { Caso } from '../../../../tools/estratega-360/dist/index.js';
import type { Estrategia } from '../types';

export function VistaCumplimiento({ estrategia, version }: { caso: Caso; estrategia: Estrategia; version: string | null }) {
  const t = estrategia.cumplimiento.terminos;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Reglas de <code>tools/conocimiento</code> {version ?? '(no disponible)'}: {t.filter((x) => x.estado === 'con_regla').length} con regla citada, {t.filter((x) => x.estado === 'por_sembrar').length} por sembrar. Nada se siembra desde aquí: lo que falta lo dictamina el abogado o el contador y lo siembra el laboratorio.</p>
      <ul className="grid gap-2 md:grid-cols-2" data-prueba="cumplimiento">
        {t.map((x) => (
          <li key={x.id} className="rounded-xl bg-card p-3 ring-1 ring-border">
            <p className="flex items-center justify-between gap-2"><b className="text-sm">{x.termino}</b>
              <span className={`rounded px-2 text-xs ${x.estado === 'con_regla' ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100' : 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100'}`}>{x.estado === 'con_regla' ? 'regla citada' : x.estado === 'por_sembrar' ? 'por sembrar' : 'regla no disponible'}</span></p>
            {x.regla ? <p className="pt-1 text-xs text-muted-foreground">{x.regla.clave}: {x.regla.cita}{x.regla.vigenteDesde ? ` · vigente desde ${x.regla.vigenteDesde}` : ''}</p> : <p className="pt-1 text-xs text-muted-foreground">Cita por sembrar: {x.citaPorSembrar}</p>}
            {x.hallazgo ? <p className="pt-1 text-sm">{x.hallazgo}</p> : null}
            <p className="pt-1 text-xs text-muted-foreground">Dictamen pendiente: {x.dictamen}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
