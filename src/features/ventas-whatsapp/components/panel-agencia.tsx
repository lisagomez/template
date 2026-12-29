'use client';

/**
 * El panel de la agencia (modo agencia, spec 036), solo en el laboratorio: una persona de la agencia ve los clientes que
 * tiene asignados y, de cada uno, sus conversaciones, lo que espera aprobación, sus casos, su informe del mes, los avisos
 * que recibió el cliente y su salida. El token decide la persona; lo demás lo decide el servidor.
 */
import { useCallback, useEffect, useState } from 'react';
import type { ConstanciaBorrado } from '../services/nucleo.ts';
import { ClienteAgencia, type DetalleCliente } from './cliente-agencia';

interface Cliente { id: string; nombre: string; estado: string; version: string | null; temasFrenados: Array<{ tema: string; formas: string[] }>; baja: { en: number } | null }
interface Datos { persona: string; clientes: Cliente[]; detalle?: DetalleCliente }

const LLAVE = 'ventas-wa-agencia';
export type Accion = (cuerpo: Record<string, unknown>) => Promise<Record<string, unknown>>;

function leeToken(): string {
  try { return localStorage.getItem(LLAVE) ?? ''; } catch { return ''; }
}

export function PanelAgencia() {
  const [token, setToken] = useState('');
  const [borrador, setBorrador] = useState('');
  const [datos, setDatos] = useState<Datos | null>(null);
  const [elegido, setElegido] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [constancia, setConstancia] = useState<ConstanciaBorrado | null>(null);

  const carga = useCallback((t: string, cliente: string) => {
    if (!t) return;
    fetch(`/api/ventas-whatsapp/agencia${cliente ? `?cliente=${encodeURIComponent(cliente)}` : ''}`, { headers: { authorization: `Bearer ${t}` } })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`); return j as Datos; })
      .then((d) => { setDatos(d); setError(''); if (!cliente && d.clientes[0]) setElegido(d.clientes[0].id); })
      .catch((e: Error) => { setError(e.message); });
  }, []);

  useEffect(() => {
    const t = leeToken();
    queueMicrotask(() => { setToken(t); carga(t, ''); });
  }, [carga]);
  useEffect(() => { if (token && elegido) queueMicrotask(() => carga(token, elegido)); }, [token, elegido, carga]);

  const accion: Accion = async (cuerpo) => {
    const r = await fetch('/api/ventas-whatsapp/agencia', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    setAviso(typeof j.error === 'string' ? j.error : '');
    carga(token, elegido);
    return j;
  };

  if (!token || (!datos && error)) {
    return (
      <main className="mx-auto max-w-md px-4 pt-16">
        <h1 className="text-2xl font-bold">Panel de la agencia</h1>
        <p className="mt-2 text-sm text-muted-foreground">Los bots de tus clientes asignados. Solo en el laboratorio.</p>
        {error && <p className="mt-3 rounded bg-peligro-suave p-2 text-sm text-peligro-texto" data-prueba="error">{error}</p>}
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); try { localStorage.setItem(LLAVE, borrador); } catch { /* vale para esta visita */ } setToken(borrador); carga(borrador, ''); }}>
          <input className="min-w-0 flex-1 rounded border border-input bg-background px-3 py-2" type="password" value={borrador} onChange={(e) => setBorrador(e.target.value)} aria-label="Token de la agencia" />
          <button className="rounded bg-primary px-4 py-2 font-semibold text-primary-foreground" type="submit">Entrar</button>
        </form>
      </main>
    );
  }
  if (!datos) return <main className="p-8 text-sm text-muted-foreground">Cargando…</main>;
  const actual = datos.clientes.find((c) => c.id === elegido);
  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-6" data-prueba="panel-agencia">
      <header className="mb-4 pr-24">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Vendedor con IA en WhatsApp · agencia · laboratorio</p>
        <h1 className="text-2xl font-bold sm:text-3xl">Tus clientes, {datos.persona}</h1>
        <p className="text-sm text-muted-foreground">Solo ves a quien tienes asignado. Cada cosa que abres queda en la cadena del cliente. Meta es un simulador.</p>
        {aviso && <p className="mt-2 rounded bg-aviso-suave p-2 text-sm text-aviso-texto" data-prueba="aviso">{aviso}</p>}
      </header>
      {constancia && (
        <section className="mb-4 rounded-lg border border-primary p-3" data-prueba="constancia">
          <h2 className="font-semibold">Cliente borrado. Queda su constancia firmada</h2>
          <p className="text-xs text-muted-foreground">Ids, huellas y conteos: ningún nombre, teléfono ni texto. Vive fuera del almacén de los clientes.</p>
          <pre className="mt-2 overflow-x-auto text-xs">{JSON.stringify({ ...constancia, firma: `${constancia.firma.slice(0, 16)}…` }, null, 2)}</pre>
        </section>
      )}
      <nav className="mb-4 flex flex-wrap items-center gap-2" aria-label="Clientes">
        {datos.clientes.map((c) => (
          <button key={c.id} type="button" onClick={() => setElegido(c.id)} data-prueba={`cliente-${c.id}`}
            className={`rounded-full border px-3 py-1 text-sm ${c.id === elegido ? 'border-primary bg-primary text-primary-foreground' : ''}`}>
            {c.nombre}{c.baja ? ' · de baja' : c.estado === 'pausado' ? ' · en pausa' : ''}
          </button>
        ))}
        {!datos.clientes.length && <button type="button" className="rounded border px-3 py-1 text-sm" data-prueba="semilla" onClick={() => accion({ accion: 'semilla' }).then(() => carga(token, ''))}>Sembrar los clientes del laboratorio</button>}
        <button type="button" className="ml-auto rounded border px-3 py-1 text-xs" data-prueba="tic" onClick={() => accion({ accion: 'tic' })} title="El cron del laboratorio: informes del mes, barrido y recordatorios">Correr el cierre (tic)</button>
      </nav>
      {actual && datos.detalle?.clienteId === actual.id
        ? <ClienteAgencia cliente={actual} detalle={datos.detalle} accion={accion} alBorrar={(c) => { setConstancia(c); setElegido(''); carga(token, ''); }} />
        : datos.clientes.length > 0 && <p className="text-sm text-muted-foreground">Cargando el cliente…</p>}
    </main>
  );
}
