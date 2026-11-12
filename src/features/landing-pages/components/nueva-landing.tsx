'use client';

/**
 * El alta de una landing, por uno de tres caminos. Pedirla al trío con un brief (Plano, spec 016): el formulario trae
 * todo lo que el Orquestador preguntaba (los nichos incluidos), así que el borrador se genera y se revisa sin que nadie
 * conteste nada. Sin la marca confirmada o sin margen de gasto, no se pide y se dice qué falta; aquí se pinta el avance. Desde una plantilla, o duplicando una página: se crea al momento, sin el trío ni gasto, y se abre en el editor.
 */
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/utils/cn';
import { usePanel } from '../hooks/use-panel';
import { usePedido } from '../hooks/use-pedido';
import type { Panel } from '../services/tipos';
import { DesdePlantilla } from './desde-plantilla';
import { DuplicaLanding } from './duplica-landing';
import { Formulario } from './formulario-nueva';
import { Avance, Conversacion } from './pasos-pedido';

type Modo = 'trio' | 'plantilla' | 'copia';

const MODOS: readonly { id: Modo; nombre: string; hace: string }[] = [
  { id: 'trio', nombre: 'Entregar un brief', hace: 'El trío escribe el borrador de cada nicho y el Supervisor lo revisa, sin preguntarte nada.' },
  { id: 'plantilla', nombre: 'Desde una plantilla', hace: 'Eliges página, etapa y diseño; los textos los escribes en el editor.' },
  { id: 'copia', nombre: 'Duplicar una página', hace: 'Copias una que ya tienes y la ajustas en el editor.' },
];

function Rechazo({ motivo, alReiniciar }: { motivo: string; alReiniciar: () => void }) {
  return (
    <div role="alert" className="space-y-3 rounded-lg border border-peligro bg-peligro-suave p-4 text-peligro-texto" data-prueba="rechazo">
      <p className="font-semibold">No se pudo tomar este pedido</p>
      <p className="text-sm">{motivo}</p>
      <Button variant="outline" onClick={alReiniciar}>Empezar de nuevo</Button>
    </div>
  );
}

function Modos({ modo, alElegir }: { modo: Modo; alElegir: (m: Modo) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-medium">¿Cómo quieres empezar?</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {MODOS.map((m) => (
          <label key={m.id} className={cn('block cursor-pointer space-y-1 rounded-xl border bg-card p-3 transition-colors duration-200', modo === m.id ? 'border-primary' : 'border-border')} data-prueba="modo" data-modo={m.id}>
            <span className="flex items-center gap-2 font-medium">
              <input type="radio" name="modo" value={m.id} className="size-4 accent-primary" checked={modo === m.id} onChange={() => { alElegir(m.id); }} />
              {m.nombre}
            </span>
            <span className="block text-sm text-muted-foreground">{m.hace}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Lo que el brief traía sin fuente (RF-13): no se usó, y se dice para que alguien lo confirme. */
function PorConfirmar({ lista }: { lista: readonly string[] }) {
  return (
    <div role="note" className="space-y-1 rounded-lg border border-aviso bg-aviso-suave p-3 text-sm text-aviso-texto" data-prueba="por-confirmar">
      <p className="font-semibold">Del brief quedó POR CONFIRMAR</p>
      <ul className="list-inside list-disc">{lista.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  );
}

/** El camino del trío: el formulario y, con un pedido en curso, su conversación. */
function PedirAlTrio({ panel, trio }: { panel: Panel; trio: ReturnType<typeof usePedido> }) {
  const { pedido, error, ocupado, crea, contesta, reinicia } = trio;
  return (
    <>
      {error ? <p role="alert" className="rounded-lg border border-peligro bg-peligro-suave p-3 text-sm text-peligro-texto" data-prueba="error">{error}</p> : null}
      {!pedido ? <Formulario panel={panel} ocupado={ocupado} alPedir={crea} /> : null}
      {pedido?.rechazo ? <Rechazo motivo={pedido.rechazo} alReiniciar={reinicia} /> : null}
      {pedido?.pregunta ? <Conversacion key={pedido.pregunta} pedido={pedido} ocupado={ocupado} alContestar={contesta} /> : null}
      {pedido?.porConfirmar?.length ? <PorConfirmar lista={pedido.porConfirmar} /> : null}
      {pedido && !pedido.pregunta && !pedido.rechazo ? <Avance pedido={pedido} /> : null}
    </>
  );
}

export function NuevaLanding() {
  const carga = usePanel();
  const [modo, setModo] = useState<Modo>('trio');
  // Con un pedido al trío en curso no se cambia de camino: se sigue su conversación.
  const trio = usePedido();
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 p-6" data-prueba="nueva-landing">
      <header className="space-y-2">
        <Link href="/landing-pages" className="text-sm text-muted-foreground underline underline-offset-4">Landing pages</Link>
        <h1 className="text-2xl font-bold tracking-tight">Nueva landing page</h1>
      </header>
      {carga.tipo === 'cargando' ? <p className="text-muted-foreground" role="status">Cargando…</p> : null}
      {carga.tipo === 'fallo' ? <p role="alert" className="rounded-lg border border-aviso bg-aviso-suave p-3 text-sm text-aviso-texto" data-prueba="sin-herramienta">{carga.mensaje} Pídele a tu agente que la levante.</p> : null}
      {carga.tipo === 'lista' ? (
        <>
          {trio.pedido ? null : <Modos modo={modo} alElegir={setModo} />}
          {modo === 'trio' ? <PedirAlTrio panel={carga.panel} trio={trio} /> : null}
          {modo === 'plantilla' ? <DesdePlantilla panel={carga.panel} /> : null}
          {modo === 'copia' ? <DuplicaLanding panel={carga.panel} /> : null}
        </>
      ) : null}
    </main>
  );
}
