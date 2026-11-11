'use client';

/**
 * Duplicar una página: se copia su versión actual en una landing nueva del mismo negocio y se abre en el editor. La
 * copia no hereda la aprobación. Las páginas de Turno 25 van primero: son el punto de partida de la casa.
 */
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { duplicaLanding, mensajeDe } from '../services/cliente';
import { nombreDiseno } from '../services/disenos';
import type { PaginaLanding, Panel } from '../services/tipos';
import { ETAPAS } from './estado-pagina';
import { campo, etiqueta } from './formulario-nueva';
import { Miniatura } from './miniatura';

const DE_DONDE: Readonly<Record<PaginaLanding['origen'], string | null>> = { trio: null, plantilla: 'Desde plantilla', copia: 'Copia' };

export function DuplicaLanding({ panel }: { panel: Panel }) {
  const router = useRouter();
  const [inquilino, setInquilino] = useState(panel.negocios[0]?.slug ?? '');
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const paginas = panel.paginas.filter((p) => p.inquilino === inquilino && p.landing);
  const duplica = async (p: PaginaLanding) => {
    setOcupada(p.landing);
    setError(null);
    try {
      const l = await duplicaLanding(p.inquilino, p.landing!, crypto.randomUUID());
      router.push(`/landing-pages/editor/${l.inquilino}/${l.id}`);
    } catch (e) {
      setError(mensajeDe(e));
      setOcupada(null);
    }
  };
  return (
    <section className="space-y-4" data-prueba="duplica-landing">
      <label className={etiqueta}>¿De qué negocio?
        <select className={campo} value={inquilino} onChange={(e) => { setInquilino(e.target.value); }} data-prueba="negocio-copia">
          {panel.negocios.map((n) => <option key={n.slug} value={n.slug}>{n.nombre}</option>)}
        </select>
      </label>
      <p className="text-sm text-muted-foreground">Se copia la versión de hoy, con sus textos y su diseño. La copia empieza sin aprobar: se revisa y se aprueba aparte.</p>
      {error ? <p role="alert" className="rounded-lg border border-peligro bg-peligro-suave p-3 text-sm text-peligro-texto" data-prueba="error-copia">{error}</p> : null}
      {paginas.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(12rem,100%),1fr))] gap-x-5 gap-y-6">
          {paginas.map((p) => (
            <li key={`${p.inquilino}/${p.taskId}`} className="space-y-2" data-prueba="para-copiar" data-landing={p.landing}>
              <Miniatura captura={p.captura} />
              <span className="block font-medium">{p.titulo}</span>
              <span className="block text-sm text-muted-foreground">
                {[ETAPAS[p.etapa] ?? p.etapa, nombreDiseno(p.diseno), DE_DONDE[p.origen]].filter(Boolean).join(' · ')}
              </span>
              <Button size="sm" variant="outline" disabled={ocupada !== null} onClick={() => { void duplica(p); }} data-prueba="duplica">
                {ocupada === p.landing ? 'Duplicando…' : 'Duplicar'}
              </Button>
            </li>
          ))}
        </ul>
      ) : <p className="py-6 text-center text-muted-foreground">Este negocio todavía no tiene páginas que copiar.</p>}
    </section>
  );
}
