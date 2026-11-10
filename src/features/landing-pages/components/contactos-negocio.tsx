'use client';

/**
 * Los contactos de un negocio: quienes llenaron el formulario de sus landings (PRP-014, fase 8, tras la firma de C3 y
 * AISIA). Recuerda la única finalidad, exporta la hoja (queda en la bitácora) y borra a petición con una confirmación
 * que dice qué se va y qué queda. En el laboratorio son contactos de prueba: lo dice arriba, siempre.
 */
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { useContactos } from '../hooks/use-contactos';
import { borraContacto, exportaContactos, mensajeDe } from '../services/cliente';
import type { Contacto, EntradaBitacora, RespuestaContactos } from '../services/tipos';

const fecha = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

const ACCIONES: Readonly<Record<EntradaBitacora['accion'], string>> = {
  exporta: 'Exportó la hoja',
  borra: 'Borró un contacto a petición',
  purga: 'Se borraron solos por antigüedad (12 meses sin envíos)',
};

function NotaLaboratorio() {
  return (
    <div role="note" className="rounded-lg border border-aviso bg-aviso-suave p-4 text-sm text-aviso-texto" data-prueba="nota-laboratorio">
      Contactos de prueba del laboratorio. Para captar personas reales faltan el aviso de privacidad revisado por un abogado y una página publicada.
    </div>
  );
}

function campana(c: Contacto): string {
  const u = c.envios[c.envios.length - 1]?.utm ?? {};
  const partes = [u.utm_source, u.utm_medium, u.utm_campaign].filter(Boolean);
  return partes.length ? partes.join(' · ') : 'Sin campaña';
}

interface PropsFila { c: Contacto; confirmando: boolean; ocupado: boolean; pide: () => void; cancela: () => void; borra: () => void }

function Fila({ c, confirmando, ocupado, pide, cancela, borra }: PropsFila) {
  const dato = (etiqueta: string, valor: string | null) => (
    <div><dt className="text-xs text-muted-foreground">{etiqueta}</dt><dd className="break-words">{valor ?? '—'}</dd></div>
  );
  return (
    <li className="space-y-3 rounded-lg border border-border p-4" data-prueba="contacto" data-id={c.id}>
      <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {dato('Nombre', c.nombre)}
        {dato('Correo', c.correo)}
        {dato('Empresa', c.empresa)}
        {dato('WhatsApp o teléfono', c.telefono)}
        {dato('Último envío', fecha(c.ultimoEnvio))}
        {dato('Envíos', String(c.envios.length))}
        {dato('Campaña del último envío', campana(c))}
        {dato('Aviso aceptado', c.envios[c.envios.length - 1]?.aviso ?? null)}
      </dl>
      {confirmando ? (
        <div role="alertdialog" aria-label="Confirmar el borrado" className="space-y-3 rounded-md border border-peligro bg-peligro-suave p-3 text-sm text-peligro-texto">
          <p>Se borran el contacto, sus envíos y sus consentimientos. Queda una constancia sin datos personales (cuándo y quién lo borró). <strong>No se puede deshacer.</strong></p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="destructive" size="sm" onClick={borra} disabled={ocupado} data-prueba="confirma-borrado">{ocupado ? 'Borrando…' : 'Sí, borrar'}</Button>
            <Button type="button" variant="outline" size="sm" onClick={cancela} disabled={ocupado}>Cancelar</Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="outline" size="sm" onClick={pide} data-prueba="borra-contacto">Borrar a petición</Button>
      )}
    </li>
  );
}

function Bitacora({ entradas }: { entradas: readonly EntradaBitacora[] }) {
  return (
    <section className="space-y-2" aria-labelledby="titulo-bitacora">
      <h2 id="titulo-bitacora" className="text-lg font-semibold">Bitácora</h2>
      <p className="text-sm text-muted-foreground">Quién exportó o borró, cuándo y cuántos. Sin datos de las personas.</p>
      {entradas.length ? (
        <ul className="divide-y divide-border rounded-lg border border-border text-sm" data-prueba="bitacora">
          {entradas.map((e, i) => (
            <li key={i} className="flex flex-wrap items-baseline justify-between gap-2 p-3" data-accion={e.accion}>
              <span>{ACCIONES[e.accion]} · {e.cuantos} {e.cuantos === 1 ? 'contacto' : 'contactos'}</span>
              <span className="text-muted-foreground">{e.autor ?? 'Nadie: la retención'} · {fecha(e.cuando)}</span>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted-foreground" data-prueba="bitacora">Nadie ha exportado ni borrado contactos.</p>}
    </section>
  );
}

function Exportar({ hay, ocupado, exporta }: { hay: boolean; ocupado: boolean; exporta: () => void }) {
  return (
    <section className="flex flex-wrap items-center gap-3">
      <Button type="button" onClick={exporta} disabled={!hay || ocupado} data-prueba="exporta-contactos">{ocupado ? 'Exportando…' : 'Exportar hoja (CSV)'}</Button>
      <p className="max-w-prose text-sm text-muted-foreground">
        La hoja también cuenta cuando alguien pide que lo borren: bórralo de ahí también. Cada exportación queda en la bitácora.
      </p>
    </section>
  );
}

function Contenido({ inquilino, datos, recarga }: { inquilino: string; datos: RespuestaContactos; recarga: () => Promise<void> }) {
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const corre = async (f: () => Promise<unknown>) => {
    setOcupado(true);
    setError(null);
    try { await f(); await recarga(); } catch (e) { setError(mensajeDe(e)); } finally { setOcupado(false); }
  };
  const borra = (id: string) => corre(async () => { await borraContacto(inquilino, id); setConfirmando(null); });
  return (
    <>
      <p className="text-sm" data-prueba="finalidad">Úsalos solo para {datos.finalidad}. No para publicidad ni para pasarlos a nadie.</p>
      <Exportar hay={datos.contactos.length > 0} ocupado={ocupado} exporta={() => { void corre(() => exportaContactos(inquilino)); }} />
      {error ? <p role="alert" className="rounded-md border border-peligro bg-peligro-suave p-3 text-sm text-peligro-texto">{error}</p> : null}
      <section className="space-y-3" aria-labelledby="titulo-contactos">
        <h2 id="titulo-contactos" className="text-lg font-semibold">Quienes llenaron el formulario <span className="font-mono text-sm text-muted-foreground">{datos.contactos.length}</span></h2>
        {datos.contactos.length ? (
          <ul className="space-y-3">
            {datos.contactos.map((c) => (
              <Fila key={c.id} c={c} confirmando={confirmando === c.id} ocupado={ocupado}
                pide={() => { setConfirmando(c.id); }} cancela={() => { setConfirmando(null); }} borra={() => { void borra(c.id); }} />
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-muted-foreground" data-prueba="sin-contactos">
            {datos.aviso ? 'Todavía nadie ha llenado el formulario de estas landings.' : 'Las landings de este negocio no llevan formulario: falta su aviso de privacidad.'}
          </p>
        )}
      </section>
      <Bitacora entradas={datos.bitacora} />
    </>
  );
}

export function ContactosNegocio({ inquilino }: { inquilino: string }) {
  const { carga, recarga } = useContactos(inquilino);
  const nombre = carga.tipo === 'lista' ? carga.datos.negocio ?? inquilino : inquilino;
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-6" data-prueba="contactos">
      <header className="space-y-1">
        <Link href="/landing-pages" className="text-sm text-muted-foreground underline-offset-4 hover:underline">← Landing pages</Link>
        <h1 className="text-2xl font-bold tracking-tight">Contactos de {nombre}</h1>
      </header>
      <NotaLaboratorio />
      {carga.tipo === 'cargando' ? <p className="text-muted-foreground" role="status">Cargando los contactos…</p> : null}
      {carga.tipo === 'fallo' ? (
        <div role="alert" className="rounded-lg border border-aviso bg-aviso-suave p-4 text-aviso-texto" data-prueba="sin-herramienta">
          <p className="font-semibold">No pude leer los contactos</p>
          <p className="mt-1 text-sm">{carga.mensaje} Pídele a tu agente que la levante.</p>
        </div>
      ) : null}
      {carga.tipo === 'lista' ? <Contenido inquilino={inquilino} datos={carga.datos} recarga={recarga} /> : null}
    </main>
  );
}
