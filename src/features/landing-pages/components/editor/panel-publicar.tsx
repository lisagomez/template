'use client';

/**
 * Publicar desde el editor (PRP-014, fase 9): solo con la versión actual aprobada. Se elige un dominio del negocio (los
 * que hoy no se pueden usar dicen por qué), se confirma que las promesas de la página siguen siendo ciertas y, si en esa
 * dirección ya hay otra página publicada, se dice que se reemplaza. La galería la vuelve a juzgar con el Supervisor
 * antes de publicarla: tarda. Lo que impida publicar vuelve como lista, uno por uno.
 *
 * Plano, fase 9 (RF-68, la regla del laboratorio del 2026-11-10 «se prueba primero en el laboratorio»): antes, una persona
 * del laboratorio abre esa versión en su vista de laboratorio y deja constancia de que la probó. Sin eso, ningún dominio
 * se puede usar, y la lista lo dice.
 */
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { leePrevia, leePublicacion, mensajeDe, pruebaEnLaboratorio, publicaLanding } from '../../services/cliente';
import type { VistaEditor } from '../../services/editor';
import type { PreviaPublicacion, Publicacion, ResultadoPublicar } from '../../services/tipos';

type Estado =
  | { tipo: 'cerrado' }
  | { tipo: 'cargando' }
  | { tipo: 'fallo'; mensaje: string }
  | { tipo: 'listo'; previa: PreviaPublicacion; activas: readonly Publicacion[] }
  | { tipo: 'publicando'; previa: PreviaPublicacion; activas: readonly Publicacion[] }
  | { tipo: 'hecho'; previa: PreviaPublicacion; activas: readonly Publicacion[]; resultado: ResultadoPublicar };

/** Otra página (u otra versión) publicada hoy en esa dirección: publicar ahí la reemplaza. */
const ocupadaPor = (activas: readonly Publicacion[], previa: PreviaPublicacion, landing: string, dominio: string) =>
  activas.find((p) => p.dominio === dominio && p.ruta === previa.ruta && !(p.landing === landing && p.version === previa.version)) ?? null;

const fecha = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

/** RF-68: la prueba del laboratorio de esta versión, o cómo se hace. */
function PruebaDelLaboratorio({ previa, probando, prueba }: { previa: PreviaPublicacion; probando: boolean; prueba: () => void }) {
  const l = previa.laboratorio;
  if (l.probada) {
    return <p className="rounded-md bg-exito-suave p-2 text-sm text-exito-texto" data-prueba="probada">Probada en el laboratorio el {fecha(l.probada.cuando)}: la versión {previa.version}, con la huella que se aprobó.</p>;
  }
  return (
    <div className="space-y-2 rounded-md border border-border p-2 text-sm" data-prueba="prueba-laboratorio">
      <p className="font-semibold">Antes de publicar, el laboratorio la prueba</p>
      <p className="text-xs text-muted-foreground">
        Una persona del laboratorio abre la versión {previa.version} en su vista de laboratorio, la recorre, envía su formulario si lo tiene y deja
        constancia aquí. Si la página cambia, se prueba otra vez.
      </p>
      {l.vista ? <a href={l.vista} target="_blank" rel="noreferrer" className="block text-xs underline" data-prueba="vista-laboratorio">Abrir la vista de laboratorio</a> : null}
      {l.puedeProbar ? (
        <Button size="sm" variant="outline" disabled={probando} onClick={prueba} data-prueba="la-probe">{probando ? 'Guardando…' : 'La probé en el laboratorio'}</Button>
      ) : <p className="text-xs text-muted-foreground">La deja alguien del laboratorio.</p>}
    </div>
  );
}

/** `motivos-publicar` es solo lo que devolvió el intento de publicar; los de cada dominio llevan su propio gancho. */
function Motivos({ motivos, prueba }: { motivos: readonly string[]; prueba: string }) {
  return <ul className="list-inside list-disc space-y-1 text-xs text-peligro-texto" data-prueba={prueba}>{motivos.map((m) => <li key={m}>{m}</li>)}</ul>;
}

interface PropsFormulario { inquilino: string; landing: string; previa: PreviaPublicacion; activas: readonly Publicacion[]; publicando: boolean; publica: (d: string, promesas: readonly string[], reemplaza: boolean) => void }

function Formulario({ inquilino, landing, previa, activas, publicando, publica }: PropsFormulario) {
  const usables = previa.dominios.filter((d) => d.motivos.length === 0);
  const [dominio, setDominio] = useState(usables[0]?.dominio ?? '');
  const [confirma, setConfirma] = useState(false);
  const [reemplaza, setReemplaza] = useState(false);
  const ocupada = dominio ? ocupadaPor(activas, previa, landing, dominio) : null;
  const bloqueados = previa.dominios.filter((d) => d.motivos.length > 0);
  if (!previa.dominios.length) {
    return <p className="text-sm">Este negocio no tiene dominios. <Link href={`/landing-pages/publicacion/${inquilino}`} className="underline">Da de alta uno en Publicación</Link>.</p>;
  }
  return (
    <div className="space-y-3">
      <label className="flex flex-col gap-1 text-sm">
        <span>Dominio</span>
        <select value={dominio} onChange={(e) => { setDominio(e.target.value); setReemplaza(false); }} disabled={publicando}
          className="min-h-10 rounded-md border border-border bg-background px-2 font-mono text-sm" data-prueba="dominio-publicar">
          {usables.length ? null : <option value="">Ninguno se puede usar hoy</option>}
          {previa.dominios.map((d) => <option key={d.dominio} value={d.dominio} disabled={d.motivos.length > 0}>{d.dominio}{d.motivos.length ? ' (no se puede)' : ''}</option>)}
        </select>
      </label>
      {bloqueados.length ? (
        <details className="text-xs" data-prueba="motivos-dominio">
          <summary className="cursor-pointer text-muted-foreground">Por qué {bloqueados.length === 1 ? 'un dominio no se puede usar' : `${bloqueados.length} dominios no se pueden usar`}</summary>
          {bloqueados.map((d) => <div key={d.dominio} className="mt-2 space-y-1"><p className="font-mono">{d.dominio}</p><Motivos motivos={d.motivos} prueba="motivos-de-dominio" /></div>)}
        </details>
      ) : null}
      <div className="space-y-2 rounded-md border border-border p-2">
        <p className="text-sm font-semibold">Las promesas de esta página</p>
        <ul className="list-inside list-disc space-y-1 text-xs">{previa.promesas.map((p) => <li key={p}>{p}</li>)}</ul>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={confirma} onChange={(e) => { setConfirma(e.target.checked); }} disabled={publicando} className="mt-1" data-prueba="confirma-promesas" />
          <span>Confirmo que estas promesas siguen siendo ciertas hoy</span>
        </label>
      </div>
      {ocupada ? (
        <label className="flex items-start gap-2 rounded-md bg-aviso-suave p-2 text-sm text-aviso-texto">
          <input type="checkbox" checked={reemplaza} onChange={(e) => { setReemplaza(e.target.checked); }} disabled={publicando} className="mt-1" data-prueba="reemplaza" />
          <span>Reemplazar lo publicado en esa dirección (hoy está la versión {ocupada.version}{ocupada.landing === landing ? '' : ' de otra landing'})</span>
        </label>
      ) : null}
      <Button size="sm" disabled={publicando || !dominio || !confirma || (ocupada !== null && !reemplaza)} data-prueba="boton-publicar"
        onClick={() => { publica(dominio, confirma ? previa.promesas : [], reemplaza); }}>
        {publicando ? 'El Supervisor la vuelve a revisar…' : `Publicar la versión ${previa.version}`}
      </Button>
    </div>
  );
}

function Resultado({ inquilino, r }: { inquilino: string; r: ResultadoPublicar }) {
  if (r.ok) {
    return (
      <div className="space-y-1 rounded-md bg-exito-suave p-2 text-sm text-exito-texto">
        <p>Publicada en <span className="break-all font-mono" data-prueba="publicada-url">{r.url}</span></p>
        <Link href={`/landing-pages/publicacion/${inquilino}`} className="underline">Ver lo publicado de este negocio</Link>
      </div>
    );
  }
  return (
    <div className="space-y-1 rounded-md border border-peligro bg-peligro-suave p-2 text-sm text-peligro-texto">
      <p className="font-semibold">{r.error}</p>
      <Motivos motivos={r.motivos} prueba="motivos-publicar" />
    </div>
  );
}

export function PanelPublicar({ vista }: { vista: VistaEditor }) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'cerrado' });
  const [probando, setProbando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const { inquilino, id } = vista.landing;
  if (!vista.aprobacion?.vigente) return null;
  const abre = async () => {
    setEstado({ tipo: 'cargando' });
    try {
      const [previa, publicacion] = await Promise.all([leePrevia(inquilino, id), leePublicacion(inquilino)]);
      setEstado({ tipo: 'listo', previa, activas: publicacion.publicaciones.filter((p) => !p.retiro) });
    } catch (e) {
      setEstado({ tipo: 'fallo', mensaje: mensajeDe(e) });
    }
  };
  const publica = async (dominio: string, promesas: readonly string[], reemplaza: boolean) => {
    if (estado.tipo !== 'listo' && estado.tipo !== 'hecho') return;
    const { previa, activas } = estado;
    setEstado({ tipo: 'publicando', previa, activas });
    const resultado = await publicaLanding(inquilino, id, { dominio, version: previa.version, promesas, reemplaza })
      .catch((e: unknown): ResultadoPublicar => ({ ok: false, error: mensajeDe(e), motivos: [] }));
    setEstado({ tipo: 'hecho', previa, activas, resultado });
  };
  const prueba = async (version: number) => {
    setProbando(true); setAviso(null);
    try { await pruebaEnLaboratorio(inquilino, id, version); await abre(); } catch (e) { setAviso(mensajeDe(e)); }
    setProbando(false);
  };
  return (
    <section className="space-y-3 rounded-lg border border-border p-3" data-prueba="panel-publicar">
      <h2 className="font-semibold">Publicar</h2>
      {estado.tipo === 'cerrado' ? (
        <>
          <p className="text-sm text-muted-foreground">La versión {vista.version.numero} está aprobada. Publicar la vuelve a revisar y la sube al dominio que elijas.</p>
          <Button variant="outline" size="sm" onClick={() => { void abre(); }} data-prueba="publica">Publicar…</Button>
        </>
      ) : null}
      {estado.tipo === 'cargando' ? <p className="text-sm text-muted-foreground" role="status">Preparando la publicación…</p> : null}
      {estado.tipo === 'fallo' ? <p role="alert" className="text-sm text-peligro-texto">{estado.mensaje}</p> : null}
      {aviso ? <p role="alert" className="text-sm text-peligro-texto">{aviso}</p> : null}
      {estado.tipo === 'listo' || estado.tipo === 'publicando' || estado.tipo === 'hecho' ? (
        <PruebaDelLaboratorio previa={estado.previa} probando={probando} prueba={() => { void prueba(estado.previa.version); }} />
      ) : null}
      {estado.tipo === 'listo' || estado.tipo === 'publicando' || estado.tipo === 'hecho' ? (
        <Formulario inquilino={inquilino} landing={id} previa={estado.previa} activas={estado.activas} publicando={estado.tipo === 'publicando'}
          publica={(d, p, r) => { void publica(d, p, r); }} />
      ) : null}
      {estado.tipo === 'hecho' ? <Resultado inquilino={inquilino} r={estado.resultado} /> : null}
    </section>
  );
}
