'use client';

/**
 * Los comentarios de la landing (Plano, RF-27 y RF-28): se dejan en la sección elegida o en la página, los ven las
 * personas del laboratorio y del cliente, y los cierra una persona. Un comentario dice en qué versión y en qué sección se
 * dejó: si la página cambió después, se sabe a qué se refería.
 */
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { nombreDeAutor, type ComentarioDeLanding, type VistaEditor } from '../../services/editor';
import { useEditor } from '../../store/editor';

const fecha = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });

function Comentario({ c, vista, ocupado, cierra }: { c: ComentarioDeLanding; vista: VistaEditor; ocupado: boolean; cierra: () => void }) {
  return (
    <li className={c.cerrado ? 'rounded-md bg-muted p-2 text-sm text-muted-foreground' : 'rounded-md border border-border p-2 text-sm'} data-prueba="comentario" data-cerrado={c.cerrado ? 'si' : 'no'}>
      <p className="text-xs text-muted-foreground">
        {c.agente ? 'Un agente' : nombreDeAutor(c.autor, vista.yo)} · {fecha(c.cuando)} · versión {c.numero} · {c.seccion ?? 'la página'}
      </p>
      <p className="whitespace-pre-wrap">{c.texto}</p>
      {c.cerrado ? (
        <p className="text-xs">Cerrado por {nombreDeAutor(c.cerrado.por, vista.yo)} · {fecha(c.cerrado.cuando)}</p>
      ) : (
        <Button size="sm" variant="ghost" disabled={ocupado} onClick={cierra} data-prueba="cerrar-comentario">Cerrar</Button>
      )}
    </li>
  );
}

export function PanelComentarios({ vista }: { vista: VistaEditor }) {
  const { seleccion, comenta, cierraComentario, guardado } = useEditor();
  const [texto, setTexto] = useState('');
  const [todos, setTodos] = useState(false);
  const ocupado = guardado.estado === 'guardando' || guardado.estado === 'conflicto';
  const donde = seleccion === null ? 'la página' : `«${vista.bloques[seleccion]?.nombre ?? 'la sección'}»`;
  const abiertos = vista.comentarios.filter((c) => !c.cerrado).length;
  const visibles = todos ? vista.comentarios : vista.comentarios.filter((c) => c.bloque === seleccion && c.numero <= vista.version.numero);

  const envia = () => {
    const t = texto.trim();
    if (!t) return;
    void comenta(seleccion, t).then((ok) => { if (ok) setTexto(''); });
  };

  return (
    <section className="space-y-3 rounded-lg border border-border p-3" data-prueba="panel-comentarios">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Comentarios{abiertos ? ` · ${abiertos} abiertos` : ''}</h2>
        <Button size="sm" variant="ghost" onClick={() => { setTodos((x) => !x); }} data-prueba="ver-todos-comentarios">{todos ? `Solo ${donde}` : 'Ver todos'}</Button>
      </div>
      <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); envia(); }}>
        <label className="flex flex-col gap-1 text-sm">
          Comentar en {donde}
          <textarea className="min-h-20 rounded-md border border-border bg-background p-2 text-base" maxLength={2000} value={texto} onChange={(e) => { setTexto(e.target.value); }} data-prueba="texto-comentario" />
        </label>
        <Button type="submit" size="sm" disabled={ocupado || !texto.trim()} data-prueba="comentar">Comentar</Button>
      </form>
      {visibles.length ? (
        <ul className="space-y-2">{visibles.map((c) => <Comentario key={c.id} c={c} vista={vista} ocupado={ocupado} cierra={() => { void cierraComentario(c.id); }} />)}</ul>
      ) : <p className="text-sm text-muted-foreground">{todos ? 'Nadie ha comentado esta página.' : `Nadie ha comentado ${donde}.`}</p>}
    </section>
  );
}
