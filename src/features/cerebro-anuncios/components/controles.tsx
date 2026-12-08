'use client';
/**
 * Los controles de la clínica sintética: abrir otra (otra semilla), empezar de cero, y hacer lo que la clínica haría en
 * su Administrador de anuncios: aplicar una orden. Esto último no lo hace el sistema nunca; aquí se simula para que el
 * export de la semana siguiente lo muestre y el seguimiento lo lea.
 */
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { reiniciaLaVista, simulaEnLaVista, type ResultadoDeLaVista } from '../services/acciones';

export function Clinica({ semilla, primera }: { readonly semilla: number; readonly primera: number }) {
  const router = useRouter();
  const [ocupado, empieza] = useTransition();
  const reinicia = () => empieza(async () => {
    const r = await reiniciaLaVista(semilla);
    if (r.ok) router.push(`/laboratorio-cerebro-anuncios?clinica=${semilla}&semana=${primera}`);
  });
  return (
    <div className="flex flex-wrap items-end gap-2">
      <form method="get" action="/laboratorio-cerebro-anuncios" className="flex items-end gap-2">
        <label className="text-xs text-muted-foreground">
          Otra clínica sintética (semilla)
          <input name="clinica" type="number" min={1} max={99999} defaultValue={semilla} data-prueba="clinica"
            className="mt-1 block w-28 rounded-md border border-input bg-background px-2 py-1 text-base" />
        </label>
        <button type="submit" className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted" data-prueba="abre-clinica">Abrir</button>
      </form>
      <button type="button" disabled={ocupado} onClick={reinicia} data-prueba="reinicia" className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted">
        Empezar de nuevo
      </button>
    </div>
  );
}

export function SimulaAplicada({ semilla, orden }: { readonly semilla: number; readonly orden: string }) {
  const router = useRouter();
  const [r, setR] = useState<ResultadoDeLaVista | null>(null);
  const [ocupado, empieza] = useTransition();
  const simula = () => empieza(async () => {
    const x = await simulaEnLaVista(semilla, orden);
    setR(x);
    if (x.ok) router.refresh();
  });
  return (
    <div className="mt-2">
      <button type="button" disabled={ocupado} onClick={simula} data-prueba={`simula-${orden}`}
        className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted">
        Simular que la clínica la aplicó en Meta
      </button>
      {r && !r.ok && <p className="mt-1 text-xs text-peligro-texto" data-origen="entrega">No se simula ({r.codigo}): {r.texto}</p>}
    </div>
  );
}
