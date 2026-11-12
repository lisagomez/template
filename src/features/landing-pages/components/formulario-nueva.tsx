'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/utils/cn';
import { ejemploDe, type ClasePagina } from '../services/categorias';
import { DISENOS, ejemploDeDiseno, type OpcionDiseno } from '../services/disenos';
import type { Diseno, Etapa, Panel, PedidoNuevo } from '../services/tipos';
import { Boceto } from './boceto';
import { Miniatura } from './miniatura';

export const OPCIONES: readonly { id: Etapa; nombre: string; hace: string }[] = [
  { id: 'descubre', nombre: 'Descubre', hace: 'Nombra la situación del nicho y enseña casos.' },
  { id: 'compara', nombre: 'Compara', hace: 'Resuelve preguntas y dice en qué punto está cada cosa.' },
  { id: 'decide', nombre: 'Decide', hace: 'Deja una oferta y una acción.' },
];

export const campo = 'w-full rounded-md border border-input bg-background px-3 py-2 text-base';
export const etiqueta = 'block space-y-1 font-medium';

interface PropsCard { nombre: string; hace: string; elegida: boolean; captura: string | null; alCambiar: () => void }

function CardClase({ nombre, hace, elegida, captura, alCambiar }: PropsCard) {
  return (
    <label className={cn('relative block cursor-pointer space-y-2 rounded-2xl border bg-card p-2 transition-colors duration-200', elegida ? 'border-primary' : 'border-border')} data-prueba="clase">
      <input type="checkbox" className="absolute left-4 top-4 size-5 accent-primary" checked={elegida} onChange={alCambiar} />
      <Miniatura captura={captura} />
      <span className="block px-1 font-medium">{nombre}</span>
      <span className="block px-1 pb-1 text-sm text-muted-foreground">{hace}</span>
    </label>
  );
}

interface PropsClases { panel: Panel; inquilino: string; etapas: readonly Etapa[]; madre: boolean; alCambiarEtapa: (e: Etapa) => void; alCambiarMadre: () => void }

/** Cada clase de página con una real de ejemplo: la del negocio elegido si ya tiene, si no la de otro. */
function Clases({ panel, inquilino, etapas, madre, alCambiarEtapa, alCambiarMadre }: PropsClases) {
  const foto = (id: ClasePagina) => ejemploDe(panel.paginas, id, inquilino)?.captura ?? null;
  return (
    <fieldset className="space-y-2">
      <legend className="font-medium">¿Qué páginas quieres?</legend>
      <p className="text-sm text-muted-foreground">Cada etapa se genera para cada nicho. Elige al menos una; la foto es una página real de ejemplo.</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(10rem,100%),1fr))] gap-3">
        <CardClase nombre="Página madre" hace="La entrada que lleva a cada nicho." elegida={madre} captura={foto('madre')} alCambiar={alCambiarMadre} />
        {OPCIONES.map((o) => <CardClase key={o.id} nombre={o.nombre} hace={o.hace} elegida={etapas.includes(o.id)} captura={foto(o.id)} alCambiar={() => { alCambiarEtapa(o.id); }} />)}
      </div>
    </fieldset>
  );
}

interface PropsCardDiseno { o: OpcionDiseno; elegido: boolean; captura: string | null; alElegir: () => void }

function CardDiseno({ o, elegido, captura, alElegir }: PropsCardDiseno) {
  return (
    <label className={cn('relative block cursor-pointer space-y-2 rounded-2xl border bg-card p-2 transition-colors duration-200', elegido ? 'border-primary' : 'border-border')} data-prueba="diseno">
      <input type="radio" name="diseno" value={o.id} className="absolute left-4 top-4 z-10 size-5 accent-primary" checked={elegido} onChange={alElegir} />
      {captura ? <Miniatura captura={captura} /> : <Boceto diseno={o.id} />}
      <span className="flex items-center justify-between gap-2 px-1 font-medium">
        {o.nombre}
        {o.video ? <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">Video</span> : null}
      </span>
      <span className="block px-1 pb-1 text-sm text-muted-foreground">{o.hace}</span>
    </label>
  );
}

interface PropsDisenos { panel: Panel; inquilino: string; diseno: Diseno; alElegir: (d: Diseno) => void }

/** Como en una galería de plantillas: cada diseño con una página real que ya lo usa, o su boceto si todavía no hay. */
export function Disenos({ panel, inquilino, diseno, alElegir }: PropsDisenos) {
  const elegido = DISENOS.find((o) => o.id === diseno);
  return (
    <fieldset className="space-y-2">
      <legend className="font-medium">¿Qué diseño?</legend>
      <p className="text-sm text-muted-foreground">Cambia cómo se ve, no lo que dice: el texto y la revisión son los mismos.</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(10rem,100%),1fr))] gap-3">
        {DISENOS.map((o) => <CardDiseno key={o.id} o={o} elegido={o.id === diseno} captura={ejemploDeDiseno(panel.paginas, o.id, inquilino)?.captura ?? null} alElegir={() => { alElegir(o.id); }} />)}
      </div>
      {elegido?.video ? <p className="text-sm text-muted-foreground" data-prueba="aviso-video">El espacio del video queda reservado y POR CONFIRMAR: la página no se publica hasta que entregues tu video.</p> : null}
    </fieldset>
  );
}

interface Funnel { origen: string; conversion: string; objeciones: string }

function CamposFunnel({ f, alCambiar }: { f: Funnel; alCambiar: (f: Funnel) => void }) {
  return (
    <fieldset className="space-y-3">
      <legend className="font-medium">Lo que sabes del funnel</legend>
      <p className="text-sm text-muted-foreground">Es opcional. Lo que dejes vacío no se inventa: la herramienta te dirá qué le faltó.</p>
      <label className={etiqueta}>¿De dónde llega la gente?
        <input className={campo} maxLength={200} value={f.origen} onChange={(e) => { alCambiar({ ...f, origen: e.target.value }); }} />
      </label>
      <label className={etiqueta}>¿Qué quieres que haga al final?
        <input className={campo} maxLength={200} value={f.conversion} onChange={(e) => { alCambiar({ ...f, conversion: e.target.value }); }} />
      </label>
      <label className={etiqueta}>¿Qué preguntas frenan la decisión? Una por línea.
        <textarea className={campo} rows={3} value={f.objeciones} onChange={(e) => { alCambiar({ ...f, objeciones: e.target.value }); }} />
      </label>
    </fieldset>
  );
}

/** Los nichos del negocio que se generan: lo que antes se confirmaba en el mapa. */
function Nichos({ nichos, elegidos, alCambiar }: { nichos: readonly { slug: string; nombre: string }[]; elegidos: readonly string[]; alCambiar: (l: readonly string[]) => void }) {
  return (
    <fieldset className="space-y-2" data-prueba="nichos">
      <legend className="font-medium">¿Para qué nichos?</legend>
      <div className="flex flex-wrap gap-3">
        {nichos.map((n) => (
          <label key={n.slug} className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={elegidos.includes(n.slug)} onChange={() => { alCambiar(elegidos.includes(n.slug) ? elegidos.filter((x) => x !== n.slug) : [...elegidos, n.slug]); }} />
            {n.nombre}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const lineas = (t: string) => t.split('\n').map((l) => l.trim().slice(0, 200)).filter(Boolean).slice(0, 8);

export function Formulario({ panel, ocupado, alPedir }: { panel: Panel; ocupado: boolean; alPedir: (p: PedidoNuevo) => void }) {
  const [inquilino, setInquilino] = useState('');
  const [etapas, setEtapas] = useState<readonly Etapa[]>(['descubre']);
  const [madre, setMadre] = useState(true);
  const [diseno, setDiseno] = useState<Diseno>('mosaico');
  const [funnel, setFunnel] = useState<Funnel>({ origen: '', conversion: '', objeciones: '' });
  const [nichos, setNichos] = useState<readonly string[]>([]);
  const negocio = panel.negocios.find((n) => n.slug === inquilino);
  const eligeNegocio = (slug: string) => { setInquilino(slug); setNichos(panel.negocios.find((n) => n.slug === slug)?.nichos.map((x) => x.slug) ?? []); };
  const alterna = (e: Etapa) => { setEtapas((a) => (a.includes(e) ? a.filter((x) => x !== e) : OPCIONES.map((o) => o.id).filter((x) => x === e || a.includes(x)))); };
  const envia = (ev: FormEvent) => {
    ev.preventDefault();
    alPedir({ inquilino, etapas, madre, diseno, nichos, contexto: { origen: funnel.origen.trim(), conversion: funnel.conversion.trim(), objeciones: lineas(funnel.objeciones) } });
  };
  return (
    <form className="space-y-6" onSubmit={envia} data-prueba="formulario">
      <label className={etiqueta}>¿Para qué negocio es?
        <select className={campo} required value={inquilino} onChange={(e) => { eligeNegocio(e.target.value); }}>
          <option value="" disabled>Elige un negocio</option>
          {panel.negocios.map((n) => <option key={n.slug} value={n.slug}>{n.nombre}</option>)}
        </select>
      </label>
      <Disenos panel={panel} inquilino={inquilino} diseno={diseno} alElegir={setDiseno} />
      <Clases panel={panel} inquilino={inquilino} etapas={etapas} madre={madre} alCambiarEtapa={alterna} alCambiarMadre={() => { setMadre((m) => !m); }} />
      {negocio ? <Nichos nichos={negocio.nichos} elegidos={nichos} alCambiar={setNichos} /> : null}
      <CamposFunnel f={funnel} alCambiar={setFunnel} />
      {panel.redactor === 'plantillas' ? <p className="text-sm text-muted-foreground" data-prueba="plantillas">El texto saldrá de plantillas: esta máquina no llama al modelo y no gasta.</p> : null}
      <Button type="submit" disabled={ocupado || etapas.length === 0 || (!madre && nichos.length === 0)} data-prueba="generar">{ocupado ? 'Pidiendo el borrador…' : 'Generar el borrador'}</Button>
    </form>
  );
}
