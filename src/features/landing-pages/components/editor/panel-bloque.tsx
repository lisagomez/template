'use client';

/**
 * El panel de la derecha: lo editable de la sección elegida (sus textos, sus promesas, sus elementos y su diseño), o lo
 * de la página entera si no hay ninguna elegida. Lo que no se ofrece aquí no se edita: el botón principal, el precio y
 * el formulario son datos del negocio.
 */
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import type { Parche, Ranura, VistaBloque, VistaEditor } from '../../services/editor';

type Figura = Extract<Parche, { op: 'figura' }>['figura'];
import { FIGURAS, elementoDe } from '../../services/rotulos';
import { useEditor } from '../../store/editor';
import { Ajustes, Campo } from './campos';
import { PanelLibre } from './panel-libre';
import { FotoEnSeccion } from './foto';
import { ReescribeConIA } from './reescribe-con-ia';

function Aviso() {
  const guardado = useEditor((s) => s.guardado);
  if (guardado.estado !== 'rechazado' && guardado.estado !== 'error') return null;
  return <p role="alert" data-prueba="rechazo" className="rounded-md border border-peligro bg-peligro-suave p-2 text-sm text-peligro-texto">No se guardó: {guardado.mensaje}</p>;
}

function figuraDe(vista: VistaEditor, bloque: number, elemento: number): string | null {
  const b = vista.especificacion.bloques[bloque];
  if (!b || (b.tipo !== 'casos' && b.tipo !== 'indice')) return null;
  return b.items[elemento]?.figura ?? null;
}

interface PropsElemento { vista: VistaEditor; bloque: VistaBloque; elemento: number; ranuras: readonly Ranura[] }

function Elemento({ vista, bloque, elemento, ranuras }: PropsElemento) {
  const envia = useEditor((s) => s.envia);
  const total = bloque.elementos ?? 0;
  const op = (parche: Parameters<typeof envia>[0]) => { void envia(parche); };
  const figura = bloque.conFigura ? figuraDe(vista, bloque.indice, elemento) : null;
  return (
    <li className="space-y-2 rounded-md border border-border p-2" data-prueba="elemento">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Elemento {elemento + 1}</span>
        {bloque.elementos === null ? null : (
          <span className="flex gap-1">
            <button type="button" disabled={elemento === 0} onClick={() => { op({ tipo: 'parche', parche: { op: 'mueve-elemento', bloque: bloque.indice, desde: elemento, hasta: elemento - 1 } }); }} aria-label="Subir elemento" className="px-1 disabled:opacity-30">↑</button>
            <button type="button" disabled={elemento === total - 1} onClick={() => { op({ tipo: 'parche', parche: { op: 'mueve-elemento', bloque: bloque.indice, desde: elemento, hasta: elemento + 1 } }); }} aria-label="Bajar elemento" className="px-1 disabled:opacity-30">↓</button>
            <button type="button" disabled={total <= 1} onClick={() => { op({ tipo: 'parche', parche: { op: 'quita-elemento', bloque: bloque.indice, elemento } }); }} aria-label="Quitar elemento" className="px-1 disabled:opacity-30">✕</button>
          </span>
        )}
      </div>
      {ranuras.map((r) => <Campo key={r.ruta} ranura={r} vista={vista} />)}
      {figura ? (
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Figura</span>
          <select value={figura} onChange={(e) => { op({ tipo: 'parche', parche: { op: 'figura', bloque: bloque.indice, elemento, figura: e.target.value as Figura } }); }} className="w-40 rounded-md border border-input bg-background px-2 py-1">
            {vista.catalogo.figuras.map((f) => <option key={f} value={f}>{FIGURAS[f] ?? f}</option>)}
          </select>
        </label>
      ) : null}
    </li>
  );
}

/** Guarda la sección en la biblioteca del negocio con un nombre, para reusarla en otra landing. */
function GuardarEnBiblioteca({ bloque }: { bloque: VistaBloque }) {
  const guardaEnBiblioteca = useEditor((s) => s.guardaEnBiblioteca);
  const [nombre, setNombre] = useState('');
  const [hecho, setHecho] = useState<string | null>(null);
  const guarda = async () => {
    const n = nombre.trim();
    if (!n) return;
    if (await guardaEnBiblioteca(bloque.indice, n)) { setHecho(n); setNombre(''); }
  };
  return (
    <form className="space-y-1 border-t border-border pt-3" onSubmit={(e) => { e.preventDefault(); void guarda(); }} data-prueba="guardar-bloque">
      <label className="block text-sm font-semibold" htmlFor="nombre-bloque">Guardar en la biblioteca</label>
      <div className="flex gap-2">
        <input id="nombre-bloque" value={nombre} onChange={(e) => { setNombre(e.target.value); setHecho(null); }} maxLength={80} placeholder="Nombre de la sección"
          className="min-w-0 flex-1 rounded-md border border-input bg-background px-2 py-1.5 text-sm" />
        <Button type="submit" variant="outline" size="sm" disabled={!nombre.trim()}>Guardar</Button>
      </div>
      {hecho ? <p className="text-xs text-muted-foreground" role="status">«{hecho}» quedó en la biblioteca de este negocio.</p> : null}
    </form>
  );
}

/** La foto de la primera pantalla, en lugar del mosaico. Con un diseño de video, ahí va el video. */
function FotoDePortada({ vista, indice }: { vista: VistaEditor; indice: number }) {
  const envia = useEditor((s) => s.envia);
  const b = vista.especificacion.bloques[indice];
  if (b?.tipo !== 'hero') return null;
  const conVideo = vista.especificacion.diseno === 'video-lateral' || vista.especificacion.diseno === 'video-central';
  return (
    <section className="space-y-2 border-t border-border pt-3" data-prueba="foto-portada">
      <h3 className="text-sm font-semibold">Foto de la primera pantalla</h3>
      {conVideo ? <p className="text-sm text-muted-foreground">Con un diseño de video, la primera pantalla lleva el video. Cambia el diseño para poner una foto.</p> : (
        <FotoEnSeccion vista={vista} lugar={{ bloque: indice }} imagen={b.imagen} quitar={() => { void envia({ tipo: 'parche', parche: { op: 'quita-imagen', bloque: indice } }); }} />
      )}
    </section>
  );
}

function Seccion({ vista, bloque }: { vista: VistaEditor; bloque: VistaBloque }) {
  const envia = useEditor((s) => s.envia);
  const propias = vista.ranuras.filter((r) => r.bloque === bloque.indice);
  // El alternativo de la foto va junto a la foto.
  const delBloque = propias.filter((r) => elementoDe(r.campo) === null && !r.campo.endsWith('imagen.alt'));
  const elementos = [...new Set(propias.map((r) => elementoDe(r.campo)).filter((n): n is number => n !== null))];
  const lleno = bloque.elementos !== null && bloque.elementos >= bloque.maxElementos;
  return (
    <div className="space-y-4" data-prueba="panel-seccion" data-tipo={bloque.tipo}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{bloque.nombre}</h2>
        {bloque.fijo ? null : <Button variant="outline" size="sm" onClick={() => { void envia({ tipo: 'parche', parche: { op: 'quita-bloque', bloque: bloque.indice } }, null); }}>Quitar sección</Button>}
      </div>
      {bloque.tipo === 'libre' ? <PanelLibre vista={vista} bloque={bloque} /> : delBloque.map((r) => <Campo key={r.ruta} ranura={r} vista={vista} />)}
      {bloque.tipo === 'hero' ? <FotoDePortada vista={vista} indice={bloque.indice} /> : null}
      {bloque.tipo !== 'libre' && elementos.length ? <ol className="space-y-2">{elementos.map((n) => <Elemento key={n} vista={vista} bloque={bloque} elemento={n} ranuras={propias.filter((r) => elementoDe(r.campo) === n)} />)}</ol> : null}
      {bloque.elementos === null ? null : (
        <Button variant="outline" size="sm" disabled={lleno} onClick={() => { void envia({ tipo: 'parche', parche: { op: 'agrega-elemento', bloque: bloque.indice } }); }}>
          {lleno ? `Ya lleva ${bloque.maxElementos}, el máximo` : 'Agregar elemento'}
        </Button>
      )}
      <Ajustes bloque={bloque} />
      {bloque.reescribible ? <ReescribeConIA vista={vista} bloque={bloque} /> : null}
      {bloque.guardable ? <GuardarEnBiblioteca bloque={bloque} /> : null}
    </div>
  );
}

function Pagina({ vista }: { vista: VistaEditor }) {
  return (
    <div className="space-y-4" data-prueba="panel-pagina">
      <p className="text-sm text-muted-foreground">Haz clic en una sección de la página, o elígela en la lista, para editarla.</p>
      <h2 className="font-semibold">La página en buscadores</h2>
      {vista.ranuras.filter((r) => r.bloque === null).map((r) => <Campo key={r.ruta} ranura={r} vista={vista} />)}
    </div>
  );
}

export function PanelBloque({ vista }: { vista: VistaEditor }) {
  const seleccion = useEditor((s) => s.seleccion);
  const bloque = seleccion === null ? null : vista.bloques[seleccion] ?? null;
  return (
    <div className="space-y-4">
      <Aviso />
      {bloque ? <Seccion key={`${bloque.indice}-${bloque.tipo}`} vista={vista} bloque={bloque} /> : <Pagina vista={vista} />}
    </div>
  );
}
