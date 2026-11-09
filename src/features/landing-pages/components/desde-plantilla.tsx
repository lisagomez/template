'use client';

/**
 * Crear desde una plantilla: el negocio, la página (la madre o un nicho), la etapa y el diseño. La página nace con la
 * anatomía de su etapa y las promesas de la lista; los textos que escribe una persona quedan POR CONFIRMAR y se
 * escriben en el editor, que se abre al crearla. No usa el trío ni gasta.
 */
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/utils/cn';
import { ejemploDe } from '../services/categorias';
import { creaDesdePlantilla, mensajeDe } from '../services/cliente';
import type { Diseno, Etapa, Panel } from '../services/tipos';
import { Disenos, OPCIONES, campo, etiqueta } from './formulario-nueva';
import { Miniatura } from './miniatura';

interface PropsEtapa { o: (typeof OPCIONES)[number]; elegida: boolean; deshabilitada: boolean; captura: string | null; alElegir: () => void }

function CardEtapa({ o, elegida, deshabilitada, captura, alElegir }: PropsEtapa) {
  return (
    <label className={cn('relative block space-y-2 rounded-2xl border bg-card p-2 transition-colors duration-200', elegida ? 'border-primary' : 'border-border', deshabilitada ? 'cursor-not-allowed opacity-50' : 'cursor-pointer')} data-prueba="etapa-plantilla">
      <input type="radio" name="etapa" value={o.id} className="absolute left-4 top-4 z-10 size-5 accent-primary" checked={elegida} disabled={deshabilitada} onChange={alElegir} />
      <Miniatura captura={captura} />
      <span className="block px-1 font-medium">{o.nombre}</span>
      <span className="block px-1 pb-1 text-sm text-muted-foreground">{o.hace}</span>
    </label>
  );
}

const nuevoPedido = () => crypto.randomUUID();

export function DesdePlantilla({ panel }: { panel: Panel }) {
  const router = useRouter();
  const [inquilino, setInquilino] = useState(panel.negocios[0]?.slug ?? '');
  const [nicho, setNicho] = useState<string | null>(null);
  const [etapa, setEtapa] = useState<Etapa>('descubre');
  const [diseno, setDiseno] = useState<Diseno>('mosaico');
  // Un pedido por elección: un doble envío cae en la misma landing; cambiar algo es otra.
  const [pedido, setPedido] = useState(nuevoPedido);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const negocio = panel.negocios.find((n) => n.slug === inquilino);
  const cambia = (f: () => void) => { f(); setPedido(nuevoPedido()); };
  const envia = async (ev: FormEvent) => {
    ev.preventDefault();
    setOcupado(true);
    setError(null);
    try {
      const l = await creaDesdePlantilla({ inquilino, nicho, etapa, diseno, pedido });
      router.push(`/landing-pages/editor/${l.inquilino}/${l.id}`);
    } catch (e) {
      setError(mensajeDe(e));
      setOcupado(false);
    }
  };
  return (
    <form className="space-y-6" onSubmit={(ev) => { void envia(ev); }} data-prueba="desde-plantilla">
      <label className={etiqueta}>¿Para qué negocio es?
        <select className={campo} value={inquilino} onChange={(e) => { cambia(() => { setInquilino(e.target.value); setNicho(null); setEtapa('descubre'); }); }} data-prueba="negocio-plantilla">
          {panel.negocios.map((n) => <option key={n.slug} value={n.slug}>{n.nombre}</option>)}
        </select>
      </label>
      <label className={etiqueta}>¿Qué página?
        <select className={campo} value={nicho ?? ''} onChange={(e) => { cambia(() => { const v = e.target.value || null; setNicho(v); if (!v) setEtapa('descubre'); }); }} data-prueba="pagina-plantilla">
          <option value="">Página madre (la entrada que lleva a cada nicho)</option>
          {negocio?.nichos.map((n) => <option key={n.slug} value={n.slug}>{n.nombre}</option>)}
        </select>
      </label>
      <fieldset className="space-y-2">
        <legend className="font-medium">¿En qué etapa llega la gente?</legend>
        <p className="text-sm text-muted-foreground">
          {nicho ? 'La etapa decide qué secciones lleva la página y en qué orden. La foto es una página real de esa etapa.' : 'La página madre es la entrada: va en Descubre.'}
        </p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(10rem,100%),1fr))] gap-3">
          {OPCIONES.map((o) => (
            <CardEtapa key={o.id} o={o} elegida={etapa === o.id} deshabilitada={!nicho && o.id !== 'descubre'}
              captura={ejemploDe(panel.paginas, nicho ? o.id : 'madre', inquilino)?.captura ?? null} alElegir={() => { cambia(() => { setEtapa(o.id); }); }} />
          ))}
        </div>
      </fieldset>
      <Disenos panel={panel} inquilino={inquilino} diseno={diseno} alElegir={(d) => { cambia(() => { setDiseno(d); }); }} />
      <p className="text-sm text-muted-foreground">Las promesas salen de la lista aprobada del negocio. Los textos quedan POR CONFIRMAR: los escribes en el editor, o se los pides al trío sección por sección.</p>
      {error ? <p role="alert" className="rounded-lg border border-peligro bg-peligro-suave p-3 text-sm text-peligro-texto" data-prueba="error-plantilla">{error}</p> : null}
      <Button type="submit" disabled={ocupado || !inquilino} data-prueba="crea-plantilla">{ocupado ? 'Creando…' : 'Crear y abrir el editor'}</Button>
    </form>
  );
}
