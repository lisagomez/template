'use client';

/**
 * La publicación de un negocio (PRP-014, fase 9, tras la revisión 2 del C3 y la AISIA de la publicación): sus dominios
 * (darlos de alta y verificarlos) y lo publicado en ellos, con despublicar y la historia. Publicar se pide desde el
 * editor de cada landing aprobada. En el laboratorio todo se sirve en un Caddy de esta máquina: lo dice arriba, siempre.
 */
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Button } from '@/shared/components/ui/button';
import { usePublicacion } from '../hooks/use-publicacion';
import { agregaDominio, despublica, mensajeDe, verificaDominio } from '../services/cliente';
import type { Dominio, Publicacion, RespuestaPublicacion } from '../services/tipos';

const fecha = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
const chip = 'rounded-full border border-border px-2 py-0.5 text-xs';
const RETIRO: Readonly<Record<'despublicada' | 'reemplazada', string>> = { despublicada: 'Despublicada', reemplazada: 'Reemplazada por otra versión' };

function NotaLaboratorio() {
  return (
    <div role="note" className="rounded-lg border border-aviso bg-aviso-suave p-4 text-sm text-aviso-texto" data-prueba="nota-laboratorio">
      Laboratorio: se publica en un Caddy de esta máquina con certificados de prueba. Publicar en internet espera un servidor contratado, el dominio apuntado a él y tu autorización.
    </div>
  );
}

/** La dirección publicada: la de un dominio de prueba solo la sirve el Caddy de esta máquina, así que no es una liga. */
function Direccion({ p, prueba }: { p: Publicacion; prueba: boolean }) {
  if (prueba) return <span className="break-all font-mono text-sm">{p.url}</span>;
  return <a href={p.url} target="_blank" rel="noopener noreferrer" className="break-all font-mono text-sm underline-offset-4 hover:underline">{p.url}</a>;
}

interface PropsDominio { d: Dominio; ocupado: boolean; verifica: () => void }

function FilaDominio({ d, ocupado, verifica }: PropsDominio) {
  return (
    <li className="space-y-2 p-3" data-prueba="dominio" data-dominio={d.hostname} data-verificado={d.verificado}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="break-all font-mono text-sm">{d.hostname}</span>
        <span className={d.verificado ? `${chip} border-exito bg-exito-suave text-exito-texto` : `${chip} text-muted-foreground`}>{d.verificado ? 'Verificado' : 'Sin verificar'}</span>
        {d.prueba ? <span className={chip}>De prueba</span> : null}
      </div>
      {d.verificado ? null : d.prueba ? (
        <Button type="button" variant="outline" size="sm" onClick={verifica} disabled={ocupado} data-prueba="verifica-dominio">Marcar verificado (prueba)</Button>
      ) : (
        <div className="space-y-2 text-sm">
          <p>Para probar que el dominio es tuyo, agrega en su DNS un registro TXT:</p>
          <dl className="grid gap-1 rounded-md bg-muted p-2 font-mono text-xs">
            <div><dt className="inline text-muted-foreground">Nombre: </dt><dd className="inline break-all">{d.txt.nombre}</dd></div>
            <div><dt className="inline text-muted-foreground">Valor: </dt><dd className="inline break-all">{d.txt.valor}</dd></div>
          </dl>
          <Button type="button" variant="outline" size="sm" onClick={verifica} disabled={ocupado} data-prueba="verifica-dominio">Comprobar</Button>
        </div>
      )}
    </li>
  );
}

function NuevoDominio({ ocupado, agrega }: { ocupado: boolean; agrega: (hostname: string) => Promise<boolean> }) {
  const [hostname, setHostname] = useState('');
  const envia = (e: FormEvent) => {
    e.preventDefault();
    void agrega(hostname.trim().toLowerCase()).then((ok) => { if (ok) setHostname(''); });
  };
  return (
    <form onSubmit={envia} className="flex flex-wrap items-end gap-2" data-prueba="agrega-dominio">
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
        <span>Dominio nuevo</span>
        <input value={hostname} onChange={(e) => { setHostname(e.target.value); }} placeholder="ejemplo.com" autoComplete="off" spellCheck={false}
          className="min-h-10 w-full rounded-md border border-border bg-background px-3 font-mono text-sm" data-prueba="nuevo-dominio" />
      </label>
      <Button type="submit" disabled={ocupado || !hostname.trim()}>Dar de alta</Button>
    </form>
  );
}

interface PropsPublicada { p: Publicacion; prueba: boolean; confirmando: boolean; ocupado: boolean; pide: () => void; cancela: () => void; retira: () => void }

function FilaPublicada({ p, prueba, confirmando, ocupado, pide, cancela, retira }: PropsPublicada) {
  return (
    <li className="space-y-3 rounded-lg border border-border p-4" data-prueba="publicada" data-id={p.id}>
      <Direccion p={p} prueba={prueba} />
      <p className="text-sm text-muted-foreground">Versión {p.version} · publicada el {fecha(p.cuando)} por {p.autor}</p>
      <details className="text-sm">
        <summary className="cursor-pointer">Promesas confirmadas al publicar ({p.promesas.length})</summary>
        <ul className="mt-2 list-inside list-disc space-y-1 text-muted-foreground">{p.promesas.map((x) => <li key={x}>{x}</li>)}</ul>
      </details>
      {confirmando ? (
        <div role="alertdialog" aria-label="Confirmar despublicar" className="space-y-3 rounded-md border border-peligro bg-peligro-suave p-3 text-sm text-peligro-texto">
          <p>La página se retira al momento. Lo que un buscador o un visitante ya copió no se retira.</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="destructive" size="sm" onClick={retira} disabled={ocupado} data-prueba="confirma-despublicar">{ocupado ? 'Retirando…' : 'Sí, despublicar'}</Button>
            <Button type="button" variant="outline" size="sm" onClick={cancela} disabled={ocupado}>Cancelar</Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="outline" size="sm" onClick={pide} data-prueba="despublica">Despublicar</Button>
      )}
    </li>
  );
}

function Historia({ retiradas }: { retiradas: readonly Publicacion[] }) {
  return (
    <section className="space-y-2" aria-labelledby="titulo-historia">
      <h2 id="titulo-historia" className="text-lg font-semibold">Historia</h2>
      {retiradas.length ? (
        <ul className="divide-y divide-border rounded-lg border border-border text-sm" data-prueba="historia">
          {retiradas.map((p) => (
            <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-2 p-3" data-motivo={p.retiro?.motivo}>
              <span className="min-w-0 break-all"><span className="font-mono">{p.dominio}{p.ruta}</span> · versión {p.version}</span>
              <span className="text-muted-foreground">{p.retiro ? `${RETIRO[p.retiro.motivo]} el ${fecha(p.retiro.cuando)}` : ''}</span>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted-foreground" data-prueba="historia">Todavía no se ha retirado ninguna publicación.</p>}
    </section>
  );
}

function Contenido({ inquilino, datos, recarga }: { inquilino: string; datos: RespuestaPublicacion; recarga: () => Promise<void> }) {
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const corre = async (f: () => Promise<unknown>): Promise<boolean> => {
    setOcupado(true);
    setError(null);
    try { await f(); await recarga(); return true; } catch (e) { setError(mensajeDe(e)); return false; } finally { setOcupado(false); }
  };
  const deUnaPrueba = new Set(datos.dominios.filter((d) => d.prueba).map((d) => d.hostname));
  const activas = datos.publicaciones.filter((p) => !p.retiro);
  const retiradas = datos.publicaciones.filter((p) => p.retiro);
  return (
    <>
      {error ? <p role="alert" className="rounded-md border border-peligro bg-peligro-suave p-3 text-sm text-peligro-texto">{error}</p> : null}
      <section className="space-y-3" aria-labelledby="titulo-dominios">
        <h2 id="titulo-dominios" className="text-lg font-semibold">Dominios</h2>
        <p className="max-w-prose text-sm text-muted-foreground">Un dominio nuevo nace sin verificar: no recibe certificado ni páginas hasta probar que es tuyo.</p>
        {datos.dominios.length ? (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {datos.dominios.map((d) => <FilaDominio key={d.hostname} d={d} ocupado={ocupado} verifica={() => { void corre(() => verificaDominio(inquilino, d.hostname)); }} />)}
          </ul>
        ) : <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground" data-prueba="sin-dominios">Este negocio todavía no tiene dominios.</p>}
        <NuevoDominio ocupado={ocupado} agrega={(h) => corre(() => agregaDominio(inquilino, h))} />
      </section>
      <section className="space-y-3" aria-labelledby="titulo-publicadas">
        <h2 id="titulo-publicadas" className="text-lg font-semibold">Publicadas <span className="font-mono text-sm text-muted-foreground">{activas.length}</span></h2>
        {activas.length ? (
          <ul className="space-y-3">
            {activas.map((p) => (
              <FilaPublicada key={p.id} p={p} prueba={deUnaPrueba.has(p.dominio)} confirmando={confirmando === p.id} ocupado={ocupado}
                pide={() => { setConfirmando(p.id); }} cancela={() => { setConfirmando(null); }}
                retira={() => { void corre(async () => { await despublica(inquilino, p.id); setConfirmando(null); }); }} />
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-muted-foreground" data-prueba="sin-publicadas">
            Nada publicado. Se publica desde el editor de una landing aprobada.
          </p>
        )}
      </section>
      <Historia retiradas={retiradas} />
    </>
  );
}

export function PublicacionNegocio({ inquilino }: { inquilino: string }) {
  const { carga, recarga } = usePublicacion(inquilino);
  const nombre = carga.tipo === 'lista' ? carga.datos.negocio : inquilino;
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-6" data-prueba="publicacion">
      <header className="space-y-1">
        <Link href="/landing-pages" className="text-sm text-muted-foreground underline-offset-4 hover:underline">← Landing pages</Link>
        <h1 className="text-2xl font-bold tracking-tight">Publicación de {nombre}</h1>
      </header>
      <NotaLaboratorio />
      {carga.tipo === 'cargando' ? <p className="text-muted-foreground" role="status">Cargando dominios y publicaciones…</p> : null}
      {carga.tipo === 'fallo' ? (
        <div role="alert" className="rounded-lg border border-aviso bg-aviso-suave p-4 text-aviso-texto" data-prueba="sin-herramienta">
          <p className="font-semibold">No pude leer la publicación</p>
          <p className="mt-1 text-sm">{carga.mensaje} Pídele a tu agente que la levante.</p>
        </div>
      ) : null}
      {carga.tipo === 'lista' ? <Contenido inquilino={inquilino} datos={carga.datos} recarga={recarga} /> : null}
    </main>
  );
}
