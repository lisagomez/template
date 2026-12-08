'use client';
/**
 * La conversación con el asistente de la capa, arriba de la vista (lo pidió el laboratorio el 2026-12-07). Es la misma
 * conversación de la ventana, por su contexto (`useCapa`): el hilo de la capa, con su tarjeta del freno, y un compositor
 * que manda por `envia`, como el de la capa. El de la capa queda oculto en esta pantalla (`ventana.css`), así que este
 * lleva su propio `id`.
 */
import { useState, type KeyboardEvent } from 'react';
import { BotonDictar, Hilo, useCapa } from '../../../../tools/capa/dist/react/index.js';

export function Conversacion() {
  const { envia, ocupada, producto } = useCapa();
  const [texto, setTexto] = useState('');
  const asistente = producto.composicion.marca.asistente;
  const manda = () => {
    const t = texto.trim();
    if (!t || ocupada) return;
    setTexto('');
    void envia(t, 'teclado');
  };
  const tecla = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); manda(); }
  };
  return (
    <section className="mb-6 overflow-hidden rounded-lg border border-border bg-card" data-prueba="conversacion" data-origen="capa" aria-label={`Conversación con ${asistente}`}>
      <div className="max-h-56 overflow-y-auto p-3">
        <Hilo />
      </div>
      <form className="flex items-end gap-2 border-t border-border p-2" onSubmit={(e) => { e.preventDefault(); manda(); }}>
        <label className="sr-only" htmlFor="cerebro-entrada">Escríbele a {asistente}</label>
        <textarea id="cerebro-entrada" data-prueba="entrada" rows={1} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={tecla}
          placeholder={`Pídele algo a ${asistente}…`} className="min-h-10 flex-1 resize-none rounded-md border border-input bg-background px-3 py-2 text-base" />
        <BotonDictar alDictar={(t) => setTexto((x) => (x ? `${x} ${t}` : t))} />
        <button type="submit" disabled={ocupada || !texto.trim()} data-prueba="enviar"
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">Enviar</button>
      </form>
    </section>
  );
}
