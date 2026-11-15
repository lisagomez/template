'use client';

/**
 * La entrada del panel: las páginas en cards, con categorías por clase de página y por negocio. Sin páginas enseña
 * el estado vacío; sin la herramienta encendida lo dice, porque una lista vacía ahí sería mentira.
 */
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/utils/cn';
import { usePanel } from '../hooks/use-panel';
import { CATEGORIAS, entraEn, type Categoria } from '../services/categorias';
import { conVideo } from '../services/disenos';
import type { Negocio, PaginaLanding } from '../services/tipos';
import { ETAPAS, EstadoPagina } from './estado-pagina';
import { Miniatura } from './miniatura';
import { SinAcceso } from './sin-acceso';

function BotonNueva({ variante = 'default' }: { variante?: 'default' | 'outline' }) {
  return <Button asChild variant={variante}><Link href="/landing-pages/nueva">Nueva landing page</Link></Button>;
}

function ComoFunciona() {
  return (
    <details className="group mx-auto w-full max-w-md text-left" data-prueba="como-funciona">
      <summary className="mx-auto w-fit cursor-pointer list-none rounded-full border border-border bg-muted px-4 py-2 text-sm text-muted-foreground">
        Cómo funcionan <span aria-hidden="true" className="inline-block group-open:rotate-90">→</span>
      </summary>
      <ol className="mt-4 list-inside list-decimal space-y-1 text-sm text-muted-foreground">
        <li>Eliges el negocio y la etapa en la que llega la gente.</li>
        <li>Revisas la marca y el mapa de nichos antes de generar.</li>
        <li>Cada página pasa una revisión automática en un navegador real.</li>
        <li>La ves en móvil y escritorio, y decides si la apruebas.</li>
      </ol>
      <p className="mt-3 text-sm text-muted-foreground">Aprobar no publica: el paquete lo sube una persona al dominio que elija.</p>
    </details>
  );
}

function EstadoVacio() {
  return (
    <section className="space-y-6 py-12 text-center" data-prueba="vacio">
      <div className="mx-auto max-w-md space-y-2">
        <h2 className="text-lg font-semibold">Todavía no hay landing pages</h2>
        <p className="text-muted-foreground">Crea una página por nicho con la marca de tu negocio, adaptada a la etapa en la que llega la gente.</p>
      </div>
      <BotonNueva variante="outline" />
      <ComoFunciona />
    </section>
  );
}

interface PropsFiltro { nombre: string; cuantas: number; activo: boolean; alElegir: () => void }

function Filtro({ nombre, cuantas, activo, alElegir }: PropsFiltro) {
  return (
    <li className="shrink-0">
      <button
        type="button" aria-pressed={activo} onClick={alElegir} data-prueba="filtro"
        className={cn('flex w-full items-center justify-between gap-3 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm transition-colors duration-200', activo ? 'bg-marca-suave font-semibold text-marca-suave-fg' : 'text-muted-foreground hover:bg-muted')}
      >
        {nombre}<span className="font-mono text-xs">{cuantas}</span>
      </button>
    </li>
  );
}

function GrupoFiltros({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <nav aria-label={titulo} className="min-w-0">
      <h2 className="mb-1 hidden px-3 text-sm font-semibold xl:block">{titulo}</h2>
      <ul className="flex gap-1 overflow-x-auto pb-1 xl:flex-col xl:overflow-visible xl:pb-0">{children}</ul>
    </nav>
  );
}

const DE_DONDE: Readonly<Record<PaginaLanding['origen'], string | null>> = { trio: null, plantilla: 'Desde plantilla', copia: 'Copia' };
const chip = 'rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground';

/** La del trío abre su página en la galería; la de plantilla o la copia todavía no tiene una: abre el editor. */
function Tarjeta({ p }: { p: PaginaLanding }) {
  const contenido = (
    <>
      <Miniatura captura={p.captura} />
      <span className="block font-medium group-hover:underline">{p.titulo}</span>
      <span className="block text-sm text-muted-foreground">{p.negocio} · {ETAPAS[p.etapa] ?? p.etapa}</span>
    </>
  );
  return (
    <li data-prueba="pagina" data-origen={p.origen}>
      {p.origen === 'trio'
        ? <a href={p.url} target="_blank" rel="noreferrer" className="group block space-y-2">{contenido}</a>
        : <Link href={p.url} className="group block space-y-2">{contenido}</Link>}
      <span className="mt-2 flex flex-wrap items-center gap-2">
        <EstadoPagina estado={p.estado} />
        {DE_DONDE[p.origen] ? <span className={chip} data-prueba="de-donde">{DE_DONDE[p.origen]}</span> : null}
        {conVideo(p.diseno) ? <span className={chip} data-prueba="con-video">Con video</span> : null}
        {p.landing ? <Link href={`/landing-pages/editor/${p.inquilino}/${p.landing}`} className="ml-auto text-sm font-medium underline-offset-4 hover:underline" data-prueba="editar">Editar</Link> : null}
      </span>
      {p.vista ? (
        <a href={p.vista} target="_blank" rel="noopener noreferrer" className="mt-1 block text-sm text-muted-foreground underline-offset-4 hover:underline" data-prueba="vista-laboratorio">
          Abrir la vista de laboratorio <span aria-hidden="true">↗</span>
        </a>
      ) : null}
    </li>
  );
}

interface PropsLigas { negocios: readonly Negocio[]; titulo: string; de: string; seccion: 'contactos' | 'publicacion' | 'acceso' | 'marca' }

/**
 * Una liga por negocio a una de sus pantallas: sus contactos (quienes llenaron el formulario de sus landings) o su
 * publicación (dominios y lo publicado en ellos).
 */
function LigasPorNegocio({ negocios, titulo, de, seccion }: PropsLigas) {
  return (
    <nav aria-label={`${titulo} por negocio`} className="min-w-0">
      <h2 className="mb-1 hidden px-3 text-sm font-semibold xl:block">{titulo}</h2>
      <ul className="flex gap-1 overflow-x-auto pb-1 xl:flex-col xl:overflow-visible xl:pb-0">
        {negocios.map((n) => (
          <li key={n.slug} className="shrink-0">
            <Link href={`/landing-pages/${seccion}/${n.slug}`} className="block whitespace-nowrap rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors duration-200 hover:bg-muted" data-prueba={`${seccion}-negocio`} data-negocio={n.slug}>
              <span className="xl:hidden">{de} </span>{n.nombre}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function SinResultados({ hayEnCategoria }: { hayEnCategoria: boolean }) {
  return (
    <p className="py-8 text-center text-muted-foreground" data-prueba="sin-resultados">
      {hayEnCategoria ? 'No hay páginas con estos filtros.' : 'Todavía no hay páginas de este tipo: la herramienta aún no las genera.'}
    </p>
  );
}

/**
 * Dos filtros que se cruzan: «Sales» de «Turno 25». Cada cuenta dice cuántas quedarían con el otro filtro puesto.
 * La barra lateral entra hasta `xl`: los paneles de la capa le quitan ancho al lienzo sin que el viewport lo diga.
 */
function Paginas({ paginas, negociosConContactos }: { paginas: readonly PaginaLanding[]; negociosConContactos: readonly Negocio[] }) {
  const [categoria, setCategoria] = useState<Categoria>('my-funnels');
  const [negocio, setNegocio] = useState<string | null>(null);
  const deNegocio = (p: PaginaLanding) => negocio === null || p.negocio === negocio;
  const deCategoria = entraEn(categoria);
  const visibles = paginas.filter((p) => deNegocio(p) && deCategoria(p));
  const negocios = [...new Set(paginas.map((p) => p.negocio))];
  return (
    <div className="grid gap-6 xl:grid-cols-[12rem_minmax(0,1fr)]">
      <aside className="min-w-0 space-y-2 xl:space-y-6">
        <GrupoFiltros titulo="Categorías">
          {CATEGORIAS.map((c) => <Filtro key={c.id} nombre={c.nombre} cuantas={paginas.filter((p) => deNegocio(p) && entraEn(c.id)(p)).length} activo={categoria === c.id} alElegir={() => { setCategoria(c.id); }} />)}
        </GrupoFiltros>
        <GrupoFiltros titulo="Negocios">
          <Filtro nombre="Todos" cuantas={paginas.filter(deCategoria).length} activo={negocio === null} alElegir={() => { setNegocio(null); }} />
          {negocios.map((n) => <Filtro key={n} nombre={n} cuantas={paginas.filter((p) => p.negocio === n && deCategoria(p)).length} activo={negocio === n} alElegir={() => { setNegocio(n); }} />)}
        </GrupoFiltros>
        <LigasPorNegocio negocios={negociosConContactos} titulo="Contactos" de="Contactos de" seccion="contactos" />
        <LigasPorNegocio negocios={negociosConContactos} titulo="Publicación" de="Publicación de" seccion="publicacion" />
        <LigasPorNegocio negocios={negociosConContactos} titulo="Marca" de="Marca de" seccion="marca" />
        <LigasPorNegocio negocios={negociosConContactos} titulo="Personas y permisos" de="Personas de" seccion="acceso" />
      </aside>
      <div className="min-w-0 space-y-4">
        <p className="text-sm text-muted-foreground">Ninguna está en internet: se abren, se aprueban y se publican en el laboratorio de esta máquina.</p>
        {visibles.length ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(12rem,100%),1fr))] gap-x-5 gap-y-8" data-prueba="cards">
            {visibles.map((p) => <Tarjeta key={`${p.inquilino}/${p.taskId}`} p={p} />)}
          </ul>
        ) : <SinResultados hayEnCategoria={paginas.some(deCategoria)} />}
      </div>
    </div>
  );
}

export function ListaLandings() {
  const carga = usePanel();
  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-6" data-prueba="landing-pages">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Landing pages</h1>
        {carga.tipo === 'lista' ? <BotonNueva /> : null}
      </header>
      {carga.tipo === 'cargando' ? <p className="text-muted-foreground" role="status">Cargando las páginas…</p> : null}
      {carga.tipo === 'fallo' ? (
        <div role="alert" className="rounded-lg border border-aviso bg-aviso-suave p-4 text-aviso-texto" data-prueba="sin-herramienta">
          <p className="font-semibold">No pude leer las páginas</p>
          <p className="mt-1 text-sm">{carga.mensaje} Pídele a tu agente que la levante.</p>
        </div>
      ) : null}
      {carga.tipo === 'lista' && !carga.panel.negocios.length ? <SinAcceso alReclamar={() => { window.location.reload(); }} /> : null}
      {carga.tipo === 'lista' && carga.panel.negocios.length ? (carga.panel.paginas.length ? <Paginas paginas={carga.panel.paginas} negociosConContactos={carga.panel.negocios} /> : <EstadoVacio />) : null}
    </main>
  );
}
