'use client';

/**
 * Las secciones de la página, en orden. Se eligen con un clic, se reordenan arrastrando o con las flechas, y se agregan
 * de la biblioteca. La primera pantalla va siempre arriba y el cierre siempre abajo: esas dos no se mueven.
 */
import { useRef, useState } from 'react';
import { cn } from '@/shared/utils/cn';
import type { Parche, VistaEditor } from '../../services/editor';

type Agregable = Extract<Parche, { op: 'agrega-bloque' }>['tipo'];
import { useEditor } from '../../store/editor';

/** Dónde puede quedar una sección que se mueve o se agrega: entre la primera pantalla y el cierre. */
export function limites(vista: VistaEditor): { min: number; max: number; insertaHasta: number } {
  const n = vista.bloques.length;
  const conHero = vista.bloques[0]?.tipo === 'hero';
  const conCierre = vista.bloques[n - 1]?.tipo === 'cierre';
  return { min: conHero ? 1 : 0, max: conCierre ? n - 2 : n - 1, insertaHasta: conCierre ? n - 1 : n };
}

function Flecha({ etiqueta, simbolo, activa, alPulsar }: { etiqueta: string; simbolo: string; activa: boolean; alPulsar: () => void }) {
  return (
    <button type="button" aria-label={etiqueta} disabled={!activa} onClick={alPulsar}
      className="rounded px-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30">
      {simbolo}
    </button>
  );
}

function Agregar({ vista }: { vista: VistaEditor }) {
  const { seleccion, envia } = useEditor();
  const { min, insertaHasta } = limites(vista);
  const agrega = (valor: string) => {
    const posicion = Math.min(Math.max((seleccion ?? insertaHasta - 1) + 1, min), insertaHasta);
    const guardado = valor.startsWith('guardado:') ? vista.biblioteca.find((g) => `guardado:${g.id}` === valor) : null;
    const parche: Parche = guardado ? { op: 'inserta-bloque', posicion, bloque: guardado.bloque } : { op: 'agrega-bloque', tipo: valor as Agregable, posicion };
    void envia({ tipo: 'parche', parche }, posicion);
  };
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">Agregar sección</span>
      <select value="" onChange={(e) => { if (e.target.value) agrega(e.target.value); }} data-prueba="agregar-seccion"
        className="w-full rounded-md border border-input bg-background px-2 py-1.5">
        <option value="">Elige una de la biblioteca…</option>
        <optgroup label="Nuevas">
          {vista.catalogo.agregables.map((a) => <option key={a.tipo} value={a.tipo}>{a.nombre}</option>)}
        </optgroup>
        {vista.biblioteca.length ? (
          <optgroup label="De la biblioteca del negocio">
            {vista.biblioteca.map((g) => <option key={g.id} value={`guardado:${g.id}`}>{g.nombre} · {g.tipo}</option>)}
          </optgroup>
        ) : null}
      </select>
      <span className="block text-xs text-muted-foreground">Entra después de la sección elegida. Las nuevas nacen con sus textos POR CONFIRMAR; las de la biblioteca se revisan contra esta página.</span>
    </label>
  );
}

export function ListaBloques({ vista }: { vista: VistaEditor }) {
  const { seleccion, selecciona, envia } = useEditor();
  const [arrastrado, setArrastrado] = useState<number | null>(null);
  /** El índice que se arrastra, sin esperar a que se pinte: `dragover` llega antes del siguiente render. */
  const arrastre = useRef<number | null>(null);
  const suelta = () => { arrastre.current = null; setArrastrado(null); };
  const { min, max } = limites(vista);
  const mueve = (desde: number, hasta: number) => {
    if (desde === hasta || hasta < min || hasta > max) return;
    void envia({ tipo: 'parche', parche: { op: 'mueve-bloque', desde, hasta } }, hasta);
  };
  return (
    <div className="space-y-4">
      <ol className="space-y-1" aria-label="Secciones de la página">
        {vista.bloques.map((b) => (
          <li key={`${b.indice}-${b.tipo}`} data-prueba="seccion" data-tipo={b.tipo}
            draggable={!b.fijo}
            onDragStart={(e) => { arrastre.current = b.indice; setArrastrado(b.indice); e.dataTransfer.effectAllowed = 'move'; }}
            onDragOver={(e) => { if (arrastre.current !== null && !b.fijo) e.preventDefault(); }}
            onDrop={(e) => { e.preventDefault(); if (arrastre.current !== null) mueve(arrastre.current, b.indice); suelta(); }}
            onDragEnd={suelta}
            className={cn('flex items-center gap-1 rounded-md border border-transparent pr-1', seleccion === b.indice && 'border-border bg-marca-suave', arrastrado === b.indice && 'opacity-50')}>
            <span aria-hidden="true" className={cn('px-1 text-muted-foreground', b.fijo ? 'invisible' : 'cursor-grab')}>⋮⋮</span>
            <button type="button" onClick={() => { selecciona(b.indice); }} aria-pressed={seleccion === b.indice}
              className="min-w-0 flex-1 truncate py-2 text-left text-sm">
              {b.nombre}
            </button>
            {b.fijo ? <span className="text-xs text-muted-foreground">fija</span> : (
              <>
                <Flecha etiqueta={`Subir ${b.nombre}`} simbolo="↑" activa={b.indice > min} alPulsar={() => { mueve(b.indice, b.indice - 1); }} />
                <Flecha etiqueta={`Bajar ${b.nombre}`} simbolo="↓" activa={b.indice < max} alPulsar={() => { mueve(b.indice, b.indice + 1); }} />
              </>
            )}
          </li>
        ))}
      </ol>
      <Agregar vista={vista} />
    </div>
  );
}
