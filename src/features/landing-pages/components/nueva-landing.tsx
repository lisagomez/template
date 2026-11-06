'use client';

/**
 * El alta de una landing: el formulario pide solo lo que cambia la página, y de ahí en adelante manda el
 * Orquestador. Pregunta lo que le falta, enseña el mapa y reparte; aquí se pinta cada paso.
 */
import Link from 'next/link';
import { Button } from '@/shared/components/ui/button';
import { usePanel } from '../hooks/use-panel';
import { usePedido } from '../hooks/use-pedido';
import { Formulario } from './formulario-nueva';
import { Avance, Conversacion } from './pasos-pedido';

function Rechazo({ motivo, alReiniciar }: { motivo: string; alReiniciar: () => void }) {
  return (
    <div role="alert" className="space-y-3 rounded-lg border border-peligro bg-peligro-suave p-4 text-peligro-texto" data-prueba="rechazo">
      <p className="font-semibold">No se pudo tomar este pedido</p>
      <p className="text-sm">{motivo}</p>
      <Button variant="outline" onClick={alReiniciar}>Empezar de nuevo</Button>
    </div>
  );
}

export function NuevaLanding() {
  const carga = usePanel();
  const { pedido, error, ocupado, crea, contesta, reinicia } = usePedido();
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 p-6" data-prueba="nueva-landing">
      <header className="space-y-2">
        <Link href="/landing-pages" className="text-sm text-muted-foreground underline underline-offset-4">Landing pages</Link>
        <h1 className="text-2xl font-bold tracking-tight">Nueva landing page</h1>
      </header>
      {error ? <p role="alert" className="rounded-lg border border-peligro bg-peligro-suave p-3 text-sm text-peligro-texto" data-prueba="error">{error}</p> : null}
      {carga.tipo === 'cargando' ? <p className="text-muted-foreground" role="status">Cargando…</p> : null}
      {carga.tipo === 'fallo' ? <p role="alert" className="rounded-lg border border-aviso bg-aviso-suave p-3 text-sm text-aviso-texto" data-prueba="sin-herramienta">{carga.mensaje} Pídele a tu agente que la levante.</p> : null}
      {carga.tipo === 'lista' && !pedido ? <Formulario panel={carga.panel} ocupado={ocupado} alPedir={crea} /> : null}
      {pedido?.rechazo ? <Rechazo motivo={pedido.rechazo} alReiniciar={reinicia} /> : null}
      {pedido?.pregunta ? <Conversacion key={pedido.pregunta} pedido={pedido} ocupado={ocupado} alContestar={contesta} /> : null}
      {pedido && !pedido.pregunta && !pedido.rechazo ? <Avance pedido={pedido} /> : null}
    </main>
  );
}
