'use client';

/**
 * La barra del editor: volver, deshacer y rehacer, el diseño, celular o escritorio, y si lo último se guardó. Todo
 * se guarda solo; si otra persona o pestaña guardó encima, aquí se ve qué cambió y se sigue desde ahí (Plano, RF-21).
 */
import Link from 'next/link';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/utils/cn';
import { DISENOS } from '../../services/disenos';
import { nombreDeAutor, type VistaEditor } from '../../services/editor';
import { Diferencias } from './diferencias';
import type { Diseno } from '../../services/tipos';
import { useEditor, type Dispositivo } from '../../store/editor';

function Estado({ vista }: { vista: VistaEditor }) {
  const { guardado, abre, inquilino, id } = useEditor();
  if (guardado.estado === 'guardando') return <span data-prueba="estado-guardado" data-estado="guardando" className="text-sm text-muted-foreground">Guardando…</span>;
  if (guardado.estado === 'conflicto') {
    // RF-21: lo de quien guardó primero no se pisa; se enseña qué cambió y se sigue desde ahí, ya revisado.
    const c = guardado.cambios;
    return (
      <div data-prueba="estado-guardado" data-estado="conflicto" role="alert" className="max-w-xl space-y-2 text-sm text-peligro-texto">
        <p>{guardado.mensaje}</p>
        {c ? (
          <details open className="rounded-md border border-border bg-background p-2 text-foreground" data-prueba="cambios-del-otro">
            <summary className="cursor-pointer">Qué cambió {nombreDeAutor(c.b.autor, vista.yo)} en la versión {c.b.numero}</summary>
            <Diferencias c={c} />
          </details>
        ) : null}
        <Button size="sm" variant="outline" onClick={() => { if (inquilino && id) void abre(inquilino, id); }} data-prueba="sigue-tras-conflicto">
          {c ? `Ya lo revisé: seguir desde la versión ${c.b.numero}` : 'Cargar la versión actual'}
        </Button>
      </div>
    );
  }
  return <span data-prueba="estado-guardado" data-estado="guardado" className="text-sm text-muted-foreground">Guardado · versión {vista.version.numero}</span>;
}

function Dispositivos() {
  const { dispositivo, usaDispositivo } = useEditor();
  const opcion = (d: Dispositivo, nombre: string) => (
    <button type="button" aria-pressed={dispositivo === d} onClick={() => { usaDispositivo(d); }} data-prueba={`dispositivo-${d}`}
      className={cn('rounded px-2 py-1 text-sm', dispositivo === d ? 'bg-background font-semibold shadow-sm' : 'text-muted-foreground')}>
      {nombre}
    </button>
  );
  return <div className="flex rounded-md bg-muted p-0.5" role="group" aria-label="Vista">{opcion('escritorio', 'Escritorio')}{opcion('movil', 'Celular')}</div>;
}

export function BarraEditor({ vista }: { vista: VistaEditor }) {
  const { envia, guardado } = useEditor();
  const ocupado = guardado.estado === 'guardando' || guardado.estado === 'conflicto';
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border pb-3">
      <Link href="/landing-pages" className="text-sm text-muted-foreground hover:underline">← Landing pages</Link>
      <div className="min-w-0">
        <h1 className="truncate text-lg font-semibold">{vista.landing.titulo}</h1>
        <p className="text-xs text-muted-foreground">{vista.negocio} · {vista.landing.ruta}</p>
      </div>
      <Estado vista={vista} />
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" disabled={ocupado || !vista.version.puedeDeshacer} onClick={() => { void envia({ tipo: 'deshaz' }); }} data-prueba="deshacer">Deshacer</Button>
        <Button variant="outline" size="sm" disabled={ocupado || !vista.version.puedeRehacer} onClick={() => { void envia({ tipo: 'rehaz' }); }} data-prueba="rehacer">Rehacer</Button>
        <label className="flex items-center gap-2 text-sm">
          <span>Diseño</span>
          <select value={vista.especificacion.diseno} disabled={ocupado} data-prueba="diseno"
            onChange={(e) => { void envia({ tipo: 'parche', parche: { op: 'diseno', diseno: e.target.value as Diseno } }); }}
            className="rounded-md border border-input bg-background px-2 py-1">
            {DISENOS.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
          </select>
        </label>
        <Dispositivos />
      </div>
    </header>
  );
}
