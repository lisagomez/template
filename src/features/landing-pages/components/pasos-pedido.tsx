'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Button } from '@/shared/components/ui/button';
import type { MapaPrevio, MarcaPrevia, Pedido } from '../services/tipos';
import { ETAPAS, EstadoPagina } from './estado-pagina';

function Mapa({ mapa }: { mapa: MapaPrevio }) {
  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-card" data-prueba="mapa">
      {mapa.madre ? <li className="px-4 py-3"><span className="block font-medium">Página madre</span><span className="block text-sm text-muted-foreground">{mapa.madre.titulo}</span></li> : null}
      {mapa.nichos.map((n) => <li key={n.slug} className="px-4 py-3"><span className="block font-medium">{n.nombre}</span><span className="block text-sm text-muted-foreground">{n.promesa}</span></li>)}
    </ul>
  );
}

function Muestra({ color, nombre }: { color: string; nombre: string }) {
  return <span className="flex items-center gap-2 text-sm"><span className="size-6 rounded border border-border" style={{ backgroundColor: color }} />{nombre}</span>;
}

function Marca({ marca }: { marca: MarcaPrevia }) {
  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-4" data-prueba="marca">
      <p className="font-medium">{marca.nombre}</p>
      <div className="flex flex-wrap gap-4">
        <Muestra color={marca.colores.principal} nombre="Principal" />
        <Muestra color={marca.colores.fondo} nombre="Fondo" />
        <Muestra color={marca.colores.texto} nombre="Texto" />
      </div>
      {[...marca.notas, ...marca.conflictos].map((n) => <p key={n} className="text-sm text-muted-foreground">{n}</p>)}
    </div>
  );
}

function Previa({ pedido }: { pedido: Pedido }) {
  if (!pedido.vistaPrevia) return null;
  return pedido.fase === 'espera_mapa' ? <Mapa mapa={pedido.vistaPrevia as MapaPrevio} /> : <Marca marca={pedido.vistaPrevia as MarcaPrevia} />;
}

interface PropsConversacion { pedido: Pedido; ocupado: boolean; alContestar: (texto: string) => void }

export function Conversacion({ pedido, ocupado, alContestar }: PropsConversacion) {
  const [texto, setTexto] = useState('');
  const sinMarca = pedido.fase === 'espera_marca';
  const envia = (ev: FormEvent) => { ev.preventDefault(); if (texto.trim()) alContestar(texto.trim()); };
  return (
    <section className="space-y-4" data-prueba="conversacion" data-fase={pedido.fase}>
      <p className="rounded-lg border border-border bg-muted p-4" aria-live="polite">{pedido.pregunta}</p>
      <Previa pedido={pedido} />
      {sinMarca ? null : <Button disabled={ocupado} onClick={() => { alContestar('sí'); }}>{pedido.fase === 'espera_mapa' ? 'Sí, generar las páginas' : 'Sí, usar esta marca'}</Button>}
      <form className="space-y-2" onSubmit={envia}>
        <label className="block space-y-1 font-medium">{sinMarca ? 'Tu respuesta' : 'O corrígelo con una frase'}
          <input className="w-full rounded-md border border-input bg-background px-3 py-2 text-base" maxLength={200} value={texto} onChange={(e) => { setTexto(e.target.value); }} />
        </label>
        <Button type="submit" variant="outline" disabled={ocupado || !texto.trim()}>Enviar</Button>
      </form>
    </section>
  );
}

const paginas = (n: number) => (n === 1 ? '1 página' : `${n} páginas`);

export function Avance({ pedido }: { pedido: Pedido }) {
  const trabajando = pedido.estado === 'trabajando';
  return (
    <section className="space-y-4" data-prueba="avance" data-estado={pedido.estado}>
      <div aria-live="polite">
        <h2 className="text-lg font-semibold">{trabajando ? `Generando ${paginas(pedido.tareas.length)}` : `Terminó: ${paginas(pedido.tareas.length)}`}</h2>
        <p className="text-muted-foreground">{trabajando ? 'Cada una pasa una revisión automática en un navegador real. Puedes salir de aquí: el trabajo sigue.' : 'Ábrelas para verlas en móvil y escritorio. Aprobar no publica.'}</p>
      </div>
      <ul className="divide-y divide-border rounded-lg border border-border bg-card">
        {pedido.tareas.map((t) => (
          <li key={t.taskId} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
            <span className="min-w-0 flex-1 basis-48 font-medium">{t.titulo}</span>
            <span className="text-sm text-muted-foreground">{ETAPAS[t.etapa] ?? t.etapa}</span>
            <EstadoPagina estado={t.estado} />
            {trabajando ? null : <a href={t.url} target="_blank" rel="noreferrer" className="py-1 text-sm font-medium underline underline-offset-4">Abrir</a>}
          </li>
        ))}
      </ul>
      <Button asChild variant="outline"><Link href="/landing-pages">Ver todas las landing pages</Link></Button>
    </section>
  );
}
