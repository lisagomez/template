'use client';

/**
 * El historial de la landing (Plano, RF-24 a RF-26): cada versión con qué se hizo, quién, cuándo, qué dijo el
 * Supervisor y si se aprobó. Se vuelve a una versión creando otra igual (las de en medio no se borran) y se comparan dos.
 */
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { comparaVersiones, nombreDeAutor, type Comparacion, type EntradaHistorial, type VistaEditor } from '../../services/editor';
import { useEditor } from '../../store/editor';
import { Diferencias } from './diferencias';

const fecha = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
const VISIBLES = 12;

function Insignias({ e }: { e: EntradaHistorial }) {
  return (
    <span className="flex flex-wrap gap-1 text-xs">
      {e.veredicto ? <span className={e.veredicto === 'aprobado' ? 'text-exito-texto' : 'text-peligro-texto'}>{e.veredicto === 'aprobado' ? 'Supervisor: aprobada' : 'Supervisor: con hallazgos'}</span> : null}
      {e.aprobada ? <span className="text-exito-texto">· aprobada por una persona</span> : null}
    </span>
  );
}

export function PanelHistorial({ vista }: { vista: VistaEditor }) {
  const { envia, guardado, inquilino, id } = useEditor();
  const [todas, setTodas] = useState(false);
  const [elegidas, setElegidas] = useState<number[]>([]);
  const [comparacion, setComparacion] = useState<Comparacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ocupado = guardado.estado === 'guardando' || guardado.estado === 'conflicto';
  const lista = todas ? vista.historial : vista.historial.slice(0, VISIBLES);

  const elige = (n: number) => {
    setComparacion(null);
    setElegidas((x) => (x.includes(n) ? x.filter((y) => y !== n) : [...x.slice(-1), n]));
  };
  const compara = () => {
    const [a, b] = [...elegidas].sort((x, y) => x - y);
    if (!inquilino || !id || a === undefined || b === undefined) return;
    setError(null);
    comparaVersiones(inquilino, id, a, b).then(setComparacion, (e: unknown) => { setError(e instanceof Error ? e.message : String(e)); });
  };

  return (
    <details className="rounded-lg border border-border p-3" data-prueba="panel-historial">
      <summary className="cursor-pointer font-semibold">Historial · {vista.historial.length} versiones</summary>
      <ol className="mt-3 space-y-2">
        {lista.map((e) => (
          <li key={e.numero} className="space-y-1 rounded-md border border-border p-2 text-sm" data-prueba="version" data-numero={e.numero}>
            <div className="flex items-start justify-between gap-2">
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={elegidas.includes(e.numero)} onChange={() => { elige(e.numero); }} aria-label={`Elegir la versión ${e.numero} para comparar`} />
                <span>
                  <span className="font-medium">Versión {e.numero}</span>{e.numero === vista.version.numero ? ' (actual)' : ''}: {e.que}
                  <span className="block text-xs text-muted-foreground">{e.agente ? `${e.agente === 'trío' ? 'El trío' : e.agente} (agente)` : nombreDeAutor(e.autor, vista.yo)} · {fecha(e.cuando)}</span>
                </span>
              </label>
              {e.numero === vista.version.numero ? null : (
                <Button size="sm" variant="outline" disabled={ocupado} onClick={() => { void envia({ tipo: 'vuelve', a: e.numero }); }} data-prueba="volver-a">Volver a esta</Button>
              )}
            </div>
            <Insignias e={e} />
          </li>
        ))}
      </ol>
      {vista.historial.length > VISIBLES ? (
        <Button size="sm" variant="ghost" className="mt-2" onClick={() => { setTodas((x) => !x); }}>{todas ? 'Ver menos' : `Ver las ${vista.historial.length}`}</Button>
      ) : null}
      <div className="mt-3 space-y-2">
        <Button size="sm" disabled={elegidas.length !== 2} onClick={compara} data-prueba="comparar">
          {elegidas.length === 2 ? `Comparar la ${Math.min(...elegidas)} y la ${Math.max(...elegidas)}` : 'Elige dos versiones para comparar'}
        </Button>
        {error ? <p role="alert" className="text-sm text-aviso-texto">{error}</p> : null}
        {comparacion ? <Diferencias c={comparacion} /> : null}
      </div>
    </details>
  );
}
