'use client';

/**
 * Las personas de un negocio y lo que puede cada una (Plano, spec 016). Ser del negocio deja ver y editar; aprobar,
 * publicar y ver los contactos son permisos aparte. Lo que se puede dar o quitar lo decide la galería con las reglas del
 * laboratorio (2026-11-12): aprobar y publicar los da el laboratorio; ver contactos lo da quien ya lo tiene, y al
 * laboratorio solo alguien del negocio. Cada cambio queda en la bitácora, a la vista.
 */
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { cambiaAcceso, leeAcceso, mensajeDe } from '../services/cliente';
import { AgentesNegocio } from './agentes-negocio';
import type { CambioAcceso, MiembroNegocio, Permiso, RespuestaAcceso } from '../services/tipos';

const PERMISOS: readonly { id: Permiso; nombre: string }[] = [
  { id: 'aprueba', nombre: 'Aprobar' },
  { id: 'publica', nombre: 'Publicar' },
  { id: 've_contactos', nombre: 'Ver contactos' },
];
const NOMBRE = Object.fromEntries(PERMISOS.map((p) => [p.id, p.nombre])) as Record<Permiso, string>;
const fecha = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
const corto = (id: string) => (id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id);

interface PropsFila { m: MiembroNegocio; yo: string; ocupado: boolean; cambia: (c: CambioAcceso) => void }

function Fila({ m, yo, ocupado, cambia }: PropsFila) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3" data-prueba="miembro" data-usuario={m.usuario}>
      <div className="min-w-0">
        <p className="font-medium">{m.usuario === yo ? 'Tú' : <span className="font-mono text-sm" title={m.usuario}>{corto(m.usuario)}</span>}</p>
        <p className="text-xs text-muted-foreground">{m.laboratorio ? 'Laboratorio' : 'Del negocio'} · {m.rol === 'dueno' ? 'dueño' : 'editor'}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {PERMISOS.map((p) => {
          const tiene = m.permisos.includes(p.id);
          return (
            <Button
              key={p.id} size="sm" variant={tiene ? 'default' : 'outline'} disabled={ocupado} aria-pressed={tiene} data-prueba={`permiso-${p.id}`}
              onClick={() => { cambia({ accion: tiene ? 'retira' : 'otorga', usuario: m.usuario, permiso: p.id }); }}
            >
              {tiene ? `${p.nombre} ✓` : p.nombre}
            </Button>
          );
        })}
      </div>
    </li>
  );
}

function Agrega({ ocupado, agrega }: { ocupado: boolean; agrega: (usuario: string) => void }) {
  const [id, setId] = useState('');
  return (
    <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (id.trim()) agrega(id.trim()); }} data-prueba="agrega">
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
        Dar de alta a una persona por su identificador
        <input className="rounded-md border border-border bg-background px-3 py-2 font-mono text-base" value={id} onChange={(e) => { setId(e.target.value); }} placeholder="El que le muestra Plano al entrar" />
      </label>
      <Button type="submit" size="sm" disabled={ocupado || !id.trim()}>Dar de alta</Button>
    </form>
  );
}

export function AccesoNegocio({ inquilino }: { inquilino: string }) {
  const [datos, setDatos] = useState<RespuestaAcceso | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { leeAcceso(inquilino).then(setDatos, (e: unknown) => { setError(mensajeDe(e)); }); }, [inquilino]);
  const cambia = useCallback((c: CambioAcceso) => {
    setOcupado(true);
    setError(null);
    cambiaAcceso(inquilino, c).then(setDatos, (e: unknown) => { setError(mensajeDe(e)); }).finally(() => { setOcupado(false); });
  }, [inquilino]);

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 p-6" data-prueba="acceso">
      <header className="space-y-1">
        <Link href="/landing-pages" className="text-sm text-muted-foreground hover:underline">← Landing pages</Link>
        <h1 className="text-2xl font-bold tracking-tight">Personas y permisos{datos ? ` de ${datos.negocio}` : ''}</h1>
        <p className="text-sm text-muted-foreground">
          Ser del negocio deja ver y editar sus páginas. Aprobar y publicar los da el laboratorio. Ver los contactos lo da quien ya lo tiene; al laboratorio solo se lo da alguien del negocio.
        </p>
      </header>
      {error ? <p role="alert" className="rounded-md bg-aviso-suave p-3 text-sm text-aviso-texto" data-prueba="error-acceso">{error}</p> : null}
      {!datos && !error ? <p className="text-muted-foreground" role="status">Cargando…</p> : null}
      {datos ? (
        <>
          <ul className="space-y-2">{datos.miembros.map((m) => <Fila key={m.usuario} m={m} yo={datos.yo.usuario} ocupado={ocupado} cambia={cambia} />)}</ul>
          {datos.yo.laboratorio ? <Agrega ocupado={ocupado} agrega={(usuario) => { cambia({ accion: 'agrega', usuario, rol: 'editor' }); }} /> : null}
          <section className="space-y-2">
            <h2 className="font-semibold">Bitácora</h2>
            {datos.bitacora.length ? (
              <ul className="space-y-1 text-sm" data-prueba="bitacora-permisos">
                {datos.bitacora.map((b, i) => (
                  <li key={`${b.cuando}-${i}`} className="text-muted-foreground">
                    {fecha(b.cuando)}: {b.por === datos.yo.usuario ? 'tú' : corto(b.por ?? 'el sistema')} {b.accion === 'otorga' ? 'dio' : 'quitó'} «{NOMBRE[b.permiso]}» a {b.usuario === datos.yo.usuario ? 'ti' : corto(b.usuario)}
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">Nadie ha dado ni quitado permisos todavía.</p>}
          </section>
          <AgentesNegocio inquilino={inquilino} />
        </>
      ) : null}
    </main>
  );
}
