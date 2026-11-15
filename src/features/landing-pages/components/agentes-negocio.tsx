'use client';

/**
 * Los agentes de un negocio (Plano, fase 8): las credenciales con que un agente entra por MCP o por línea de comandos y
 * la bitácora de lo que hizo cada uno. Decisión del laboratorio del 2026-11-14: la credencial la da solo el laboratorio;
 * la revoca, al instante, el laboratorio o alguien del negocio con permiso de aprobar; el negocio ve lo que hizo cada
 * agente, también lo que Plano le rechazó. El secreto se muestra una vez, al darla, y no se guarda en ningún lado.
 */
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { cambiaAgentes, leeAgentes, mensajeDe } from '../services/cliente';
import type { AccionDeAgente, CambioAgentes, CredencialDeAgente, RespuestaAgentes } from '../services/tipos';

const fecha = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
const corto = (id: string) => (id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id);

/** Cada acción, dicha como la lee alguien del negocio. */
const QUE: Readonly<Record<string, string>> = {
  lista: 'vio las páginas del negocio', genera: 'pidió páginas desde un brief', 'lee-pedido': 'miró cómo va un pedido', contesta: 'contestó al Orquestador',
  lee: 'abrió una página', ajusta: 'ajustó una página', 'pide-reescritura': 'pidió reescribir una sección', 'lee-lienzo': 'miró una página',
  compara: 'comparó dos versiones', comenta: 'comentó', 'pide-revision': 'pidió la revisión del Supervisor', 'lee-videos': 'miró los videos',
  'pide-video': 'pidió un video', 'lee-fotos': 'miró las fotos', 'lee-foto': 'miró una foto', 'lee-marca': 'miró la marca',
  aprueba: 'intentó aprobar una versión', 'aprueba-video': 'intentó aprobar un video', 'entrega-video': 'intentó descargar un video',
  publica: 'intentó publicar', 'prueba-laboratorio': 'intentó dejar la prueba del laboratorio', 've-contactos': 'intentó ver los contactos', credenciales: 'intentó tocar las credenciales',
  permisos: 'intentó tocar los permisos', servicios: 'intentó tocar los servicios externos', 'sube-foto': 'intentó subir una foto',
  marca: 'intentó cambiar la marca', 'cierra-comentario': 'intentó cerrar un comentario', 'guarda-seccion': 'intentó guardar una sección',
  duplica: 'intentó duplicar una página', otra: 'pidió algo que no está abierto a los agentes',
};

function Nueva({ secreto, nombre, listo }: { secreto: string; nombre: string; listo: () => void }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="space-y-2 rounded-lg border border-border bg-aviso-suave p-3 text-aviso-texto" role="status" data-prueba="secreto-nuevo">
      <p className="text-sm font-semibold">Copia ahora la credencial de «{nombre}»: no se vuelve a mostrar.</p>
      <p className="break-all rounded-md bg-background p-2 font-mono text-sm text-foreground" data-prueba="secreto">{secreto}</p>
      <p className="text-xs">Va en la configuración del agente como `PLANO_CREDENCIAL`. Quien la tenga actúa como ese agente en este negocio hasta que se revoque.</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => { void navigator.clipboard.writeText(secreto).then(() => { setCopiado(true); }); }}>{copiado ? 'Copiada' : 'Copiar'}</Button>
        <Button size="sm" onClick={listo} data-prueba="secreto-guardado">Ya la guardé</Button>
      </div>
    </div>
  );
}

function Credencial({ c, puedeRevocar, ocupado, revoca }: { c: CredencialDeAgente; puedeRevocar: boolean; ocupado: boolean; revoca: () => void }) {
  const viva = c.revocada === null;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3" data-prueba="credencial" data-viva={viva}>
      <div className="min-w-0">
        <p className="font-medium">{c.nombre}</p>
        <p className="text-xs text-muted-foreground">
          La dio {corto(c.creadaPor ?? 'el sistema')} el {fecha(c.creada)}
          {viva ? ' · viva' : ` · revocada por ${corto(c.revocadaPor ?? 'el sistema')} el ${fecha(c.revocada ?? c.creada)}`}
        </p>
      </div>
      {viva && puedeRevocar ? <Button size="sm" variant="outline" disabled={ocupado} onClick={revoca} data-prueba="revoca">Revocar</Button> : null}
    </li>
  );
}

function Bitacora({ filas }: { filas: readonly AccionDeAgente[] }) {
  if (!filas.length) return <p className="text-sm text-muted-foreground">Ningún agente ha hecho nada todavía.</p>;
  return (
    <ul className="space-y-1 text-sm" data-prueba="bitacora-agentes">
      {filas.map((b, i) => {
        const rechazada = b.resultado.startsWith('rechazada');
        return (
          <li key={`${b.cuando}-${i}`} className={rechazada ? 'text-peligro-texto' : 'text-muted-foreground'} data-accion={b.accion}>
            {fecha(b.cuando)}: «{b.nombre}» {QUE[b.accion] ?? b.accion}{rechazada ? ` — ${b.resultado}` : ''}
          </li>
        );
      })}
    </ul>
  );
}

export function AgentesNegocio({ inquilino }: { inquilino: string }) {
  const [datos, setDatos] = useState<RespuestaAgentes | null>(null);
  const [nueva, setNueva] = useState<{ secreto: string; nombre: string } | null>(null);
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { leeAgentes(inquilino).then(setDatos, (e: unknown) => { setError(mensajeDe(e)); }); }, [inquilino]);
  const cambia = useCallback((c: CambioAgentes) => {
    setOcupado(true);
    setError(null);
    cambiaAgentes(inquilino, c).then((d) => {
      setDatos(d);
      if (d.nueva) { setNueva({ secreto: d.nueva.secreto, nombre: d.nueva.credencial.nombre }); setNombre(''); }
    }, (e: unknown) => { setError(mensajeDe(e)); }).finally(() => { setOcupado(false); });
  }, [inquilino]);

  return (
    <section className="space-y-3" data-prueba="agentes">
      <h2 className="font-semibold">Agentes</h2>
      <p className="text-sm text-muted-foreground">
        Un agente con credencial puede, por MCP o por línea de comandos, generar páginas desde un brief, ajustarlas, comentar y pedir la revisión y el
        video. No aprueba, no publica, no descarga videos ni ve los contactos. La credencial la da el laboratorio; la revoca el laboratorio o quien
        puede aprobar en este negocio.
      </p>
      {error ? <p role="alert" className="rounded-md bg-aviso-suave p-3 text-sm text-aviso-texto">{error}</p> : null}
      {nueva ? <Nueva secreto={nueva.secreto} nombre={nueva.nombre} listo={() => { setNueva(null); }} /> : null}
      {datos?.puede.emite ? (
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (nombre.trim()) cambia({ accion: 'emite', nombre: nombre.trim() }); }} data-prueba="emite">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
            Dar una credencial a un agente
            <input className="rounded-md border border-border bg-background px-3 py-2 text-base" value={nombre} maxLength={60} onChange={(e) => { setNombre(e.target.value); }} placeholder="Su nombre, por ejemplo «Hermes del laboratorio»" />
          </label>
          <Button type="submit" size="sm" disabled={ocupado || !nombre.trim()}>Dar la credencial</Button>
        </form>
      ) : null}
      {datos?.credenciales.length ? (
        <ul className="space-y-2">
          {datos.credenciales.map((c) => <Credencial key={c.id} c={c} puedeRevocar={datos.puede.revoca} ocupado={ocupado} revoca={() => { cambia({ accion: 'revoca', credencial: c.id }); }} />)}
        </ul>
      ) : datos ? <p className="text-sm text-muted-foreground">Este negocio no tiene agentes con credencial.</p> : null}
      {datos ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Lo que hicieron</h3>
          <Bitacora filas={datos.bitacora} />
        </div>
      ) : null}
    </section>
  );
}
