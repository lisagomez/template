'use client';

/**
 * Lo que una persona de la agencia hace con UN cliente: revisar y marcar sus conversaciones, sacar un caso de una de
 * ellas, proponer una corrección, aprobar lo que espera, frenar un tema o volver atrás, leer su informe del mes y los
 * avisos que recibió, y su salida. Cada botón es una acción del servidor; aquí no se decide nada.
 */
import { useState } from 'react';
import type { CifrasVersion, ConstanciaBorrado, InformeMes, Pantalla } from '../services/nucleo.ts';
import type { Accion } from './panel-agencia';

type R<T> = { ok: true; valor: T } | { ok: false; error: string };
export interface DetalleCliente {
  clienteId: string;
  conversaciones: Array<{ id: string; estado: string; ultimoMensajeEn: number; version?: string }>;
  pendientes: R<Array<{ cambio: string; por: string; en: number }>>;
  casos: R<{ delCliente: Array<{ id: string; titulo: string }>; comunes: Array<{ id: string; titulo: string }> }>;
  informes: R<InformeMes[]>;
  cifras: R<CifrasVersion[]>;
  avisos: Array<{ tipo: string; texto: string }>;
}
interface Props {
  cliente: { id: string; nombre: string; estado: string; version: string | null; temasFrenados: Array<{ tema: string; formas: string[] }>; baja: { en: number } | null };
  detalle: DetalleCliente;
  accion: Accion;
  /** El cliente se borró: lo único que queda es su constancia, y la enseña el panel. */
  alBorrar: (c: ConstanciaBorrado) => void;
}
type Mensaje = { wamid: string; autor: string; direccion: string; resumen: string; instante: number };

const MOTIVOS = ['dato_incorrecto', 'invento', 'debio_traspasar', 'no_entendio', 'tono', 'fuera_de_tema'];
const usd = (m: number) => `USD ${(m / 1e6).toFixed(2)}`;
const hora = (ms: number) => new Date(ms).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const tarjeta = 'min-w-0 rounded-lg border border-border bg-card p-3';
const boton = 'rounded border px-2 py-1 text-sm';
const campo = 'rounded border border-input bg-background px-2 py-1 text-base';
const valor = <T,>(r: R<T>, vacio: T): T => (r.ok ? r.valor : vacio);

export function ClienteAgencia({ cliente, detalle, accion, alBorrar }: Props) {
  const id = cliente.id;
  const [abierta, setAbierta] = useState<{ id: string; mensajes: Mensaje[] } | null>(null);
  const [redactado, setRedactado] = useState<{ conversacionId: string; turnos: string[] } | null>(null);
  const [caso, setCaso] = useState({ titulo: '', confirmo: false });
  const [faq, setFaq] = useState({ id: '', pregunta: '', respuesta: '', claves: '' });
  const [pantalla, setPantalla] = useState<Pantalla | null>(null);
  const [huellaCliente, setHuellaCliente] = useState('');
  const [freno, setFreno] = useState({ tema: '', formas: '' });
  const [archivo, setArchivo] = useState<{ contenido: string; huella: string } | null>(null);

  const abre = async (conversacionId: string) => {
    const r = await accion({ accion: 'abre', clienteId: id, conversacionId });
    if (r.ok) setAbierta(r.valor as { id: string; mensajes: Mensaje[] });
  };
  const revisa = async (cambio: string) => {
    const r = await accion({ accion: 'revisa', clienteId: id, cambio });
    if (r.ok) setPantalla(r.valor as Pantalla);
  };
  const informes = valor(detalle.informes, []);
  const casos = valor(detalle.casos, { delCliente: [], comunes: [] });

  return (
    <div className="grid gap-4 lg:grid-cols-2" data-prueba="cliente">
      <section className={`${tarjeta} lg:col-span-2`}>
        <h2 className="text-lg font-semibold">{cliente.nombre}</h2>
        <p className="text-sm">Estado: <b>{cliente.baja ? 'de baja' : cliente.estado}</b> · versión activa <code className="text-xs">{cliente.version ?? '—'}</code>
          {cliente.temasFrenados.length > 0 && <> · temas frenados: {cliente.temasFrenados.map((t) => t.tema).join(', ')}</>}</p>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <button type="button" className={boton} onClick={() => accion({ accion: 'vuelveAtras', clienteId: id })} data-prueba="vuelve-atras">Volver a la versión anterior</button>
          <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void accion({ accion: 'frenaTema', clienteId: id, tema: freno.tema, formas: freno.formas.split(',').map((f) => f.trim()).filter(Boolean) }); }}>
            <input className={campo} placeholder="Tema que el bot ya no atiende" value={freno.tema} onChange={(e) => setFreno({ ...freno, tema: e.target.value })} aria-label="Tema" />
            <input className={campo} placeholder="Otras formas, separadas por coma" value={freno.formas} onChange={(e) => setFreno({ ...freno, formas: e.target.value })} aria-label="Formas" />
            <button type="submit" className={boton} disabled={!freno.tema}>Frenar al instante</button>
          </form>
        </div>
      </section>

      <section className={tarjeta} data-prueba="conversaciones">
        <h3 className="mb-2 font-semibold">Conversaciones</h3>
        <ul className="space-y-1 text-sm">
          {detalle.conversaciones.slice(0, 12).map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2">
              <span className="truncate"><code className="text-xs">{c.id.slice(-8)}</code> · {c.estado} · {hora(c.ultimoMensajeEn)}</span>
              <button type="button" className="underline" onClick={() => abre(c.id)}>Abrir</button>
            </li>
          ))}
          {!detalle.conversaciones.length && <li className="text-muted-foreground">Sin conversaciones todavía.</li>}
        </ul>
        {abierta && (
          <div className="mt-3 border-t pt-2" data-prueba="conversacion-abierta">
            <ol className="space-y-1 text-sm">
              {abierta.mensajes.map((m) => (
                <li key={m.wamid} className={m.autor === 'cliente' ? '' : 'pl-4 text-info-texto'}>
                  <span className="text-[10px] uppercase text-muted-foreground">{m.autor}</span> {m.resumen || <i className="text-muted-foreground">texto vencido</i>}
                  {m.autor === 'agente' && (
                    <select className="ml-2 rounded border border-input bg-background text-base" defaultValue="" aria-label="Marcar respuesta" onChange={(e) => e.target.value && accion({ accion: 'marca', clienteId: id, wamid: m.wamid, motivo: e.target.value })}>
                      <option value="">marcar…</option>{MOTIVOS.map((x) => <option key={x} value={x}>{x.replaceAll('_', ' ')}</option>)}
                    </select>
                  )}
                </li>
              ))}
            </ol>
            <button type="button" className={`${boton} mt-2`} onClick={async () => {
              const r = await accion({ accion: 'desidentifica', clienteId: id, conversacionId: abierta.id });
              if (r.ok) setRedactado({ conversacionId: abierta.id, turnos: (r.valor as { turnos: string[] }).turnos });
            }}>Sacar un caso de esta conversación</button>
          </div>
        )}
        {redactado && (
          <form className="mt-3 space-y-2 border-t pt-2 text-sm" data-prueba="caso-redactado" onSubmit={async (e) => {
            e.preventDefault();
            const titulo = caso.titulo.trim();
            const r = await accion({ accion: 'guardaCaso', clienteId: id, conversacionId: redactado.conversacionId, confirmo: true, caso: { id: titulo.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'caso', titulo, turnos: redactado.turnos, motivo: 'queja' } });
            if (r.ok) { setRedactado(null); setCaso({ titulo: '', confirmo: false }); }
          }}>
            <ol className="list-decimal pl-5">{redactado.turnos.map((t, k) => <li key={k}>{t}</li>)}</ol>
            <input className={`${campo} w-full`} placeholder="Título del caso" value={caso.titulo} onChange={(e) => setCaso({ ...caso, titulo: e.target.value })} aria-label="Título del caso" />
            <label className="flex items-center gap-2"><input type="checkbox" checked={caso.confirmo} onChange={(e) => setCaso({ ...caso, confirmo: e.target.checked })} /> Lo leí: ya no identifica a nadie</label>
            <button type="submit" className={boton} disabled={!caso.confirmo || caso.titulo.trim().length < 2}>Guardar el caso (espera que pase al dueño)</button>
          </form>
        )}
      </section>

      <section className={tarjeta} data-prueba="pendientes">
        <h3 className="mb-2 font-semibold">Por aprobar</h3>
        <ul className="space-y-1 text-sm">
          {valor(detalle.pendientes, []).map((p) => (
            <li key={p.cambio} className="flex items-center justify-between gap-2"><span><code className="text-xs">{p.cambio.slice(-10)}</code> · de {p.por} · {hora(p.en)}</span><button type="button" className="underline" onClick={() => revisa(p.cambio)}>Revisar</button></li>
          ))}
          {!valor(detalle.pendientes, []).length && <li className="text-muted-foreground">Nada espera aprobación.</li>}
        </ul>
        {pantalla && (
          <div className="mt-3 border-t pt-2 text-sm" data-prueba="pantalla">
            <p>Tipos: <b>{pantalla.tipos.join(', ')}</b>{pantalla.faltan.length > 0 && <> · faltan: {pantalla.faltan.join(', ')}</>}</p>
            <ul className="my-1 list-disc pl-5">{pantalla.diferencias.map((d) => <li key={d.campo}><code className="text-xs">{d.campo}</code> ({d.tipo})</li>)}</ul>
            {pantalla.corrida && <p className={pantalla.corrida.pasa ? 'text-exito-texto' : 'text-peligro-texto'}>Casos: {pantalla.corrida.pasa ? 'todos pasan' : `fallan ${pantalla.corrida.fallas.length}`}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={boton} onClick={async () => { await accion({ accion: 'aprueba', clienteId: id, cambio: pantalla.cambio }); setPantalla(null); }}>Aprobar</button>
              {pantalla.faltan.includes('dato_negocio') && (
                <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); await accion({ accion: 'confirmaCliente', clienteId: id, cambio: pantalla.cambio, huella: huellaCliente }); setPantalla(null); }}>
                  <input className={campo} placeholder="Huella SHA-256 de lo que mandó el cliente" value={huellaCliente} onChange={(e) => setHuellaCliente(e.target.value.trim())} aria-label="Huella de la confirmación del cliente" />
                  <button type="submit" className={boton}>Registrar su confirmación</button>
                </form>
              )}
            </div>
          </div>
        )}
        <form className="mt-3 grid gap-1 border-t pt-2 text-sm" data-prueba="correccion" onSubmit={(e) => {
          e.preventDefault();
          void accion({ accion: 'corrige', clienteId: id, faq: { ...faq, claves: faq.claves.split(',').map((c) => c.trim()).filter(Boolean) } });
        }}>
          <span className="font-medium">Corregir una pregunta frecuente (crea una versión candidata)</span>
          <input className={campo} placeholder="id (ej. ubicacion)" value={faq.id} onChange={(e) => setFaq({ ...faq, id: e.target.value })} aria-label="Id de la pregunta" />
          <input className={campo} placeholder="Pregunta" value={faq.pregunta} onChange={(e) => setFaq({ ...faq, pregunta: e.target.value })} aria-label="Pregunta" />
          <textarea className={campo} placeholder="Respuesta" value={faq.respuesta} onChange={(e) => setFaq({ ...faq, respuesta: e.target.value })} aria-label="Respuesta" />
          <input className={campo} placeholder="Palabras clave, separadas por coma" value={faq.claves} onChange={(e) => setFaq({ ...faq, claves: e.target.value })} aria-label="Palabras clave" />
          <button type="submit" className={boton}>Proponer</button>
        </form>
      </section>

      <section className={tarjeta} data-prueba="informes">
        <h3 className="mb-2 font-semibold">Informe del mes</h3>
        {informes.slice(0, 3).map((i) => (
          <div key={i.mes} className="mb-2 text-sm">
            <p className="font-medium">{i.mes}: {i.enviados} mensajes · {i.gratis.cupo + i.gratis.anuncio + i.gratis.atencion} gratis · {i.cobrados} con costo · {i.noVerificado.length ? 'cerca de ' : ''}{usd(i.costoMicros)}</p>
            {i.noVerificado.length > 0 && <ul className="list-disc pl-5 text-xs text-aviso-texto">{i.noVerificado.map((n) => <li key={n}>No verificado: {n}</li>)}</ul>}
            <p className="text-xs text-muted-foreground">{i.ajustes.length ? `Ajustes encendidos: ${i.ajustes.flatMap((a) => a.diferencias.map((d) => d.campo)).join(', ')}` : 'Sin ajustes encendidos en el mes.'}</p>
          </div>
        ))}
        {!informes.length && <p className="text-sm text-muted-foreground">Todavía no cierra ningún mes.</p>}
        <h3 className="mb-1 mt-3 font-semibold">Por versión</h3>
        <ul className="text-xs">{valor(detalle.cifras, []).map((c) => <li key={c.version}><code>{c.version.slice(-8)}</code>: {c.conversaciones} conversaciones, {c.traspasadas} traspasadas</li>)}</ul>
      </section>

      <section className={tarjeta} data-prueba="casos-y-avisos">
        <h3 className="mb-2 font-semibold">Casos</h3>
        <p className="text-xs text-muted-foreground">De este cliente</p>
        <ul className="mb-2 list-disc pl-5 text-sm">{casos.delCliente.map((c) => <li key={c.id}>{c.titulo}</li>)}{!casos.delCliente.length && <li className="list-none text-muted-foreground">Ninguno.</li>}</ul>
        <p className="text-xs text-muted-foreground">Comunes (de la agencia)</p>
        <ul className="list-disc pl-5 text-sm">{casos.comunes.map((c) => <li key={c.id}>{c.titulo}</li>)}{!casos.comunes.length && <li className="list-none text-muted-foreground">Ninguno.</li>}</ul>
        <h3 className="mb-1 mt-3 font-semibold">Avisos que recibió el cliente</h3>
        <ul className="space-y-1 text-xs" data-prueba="avisos">{detalle.avisos.map((a, k) => <li key={k}><b>{a.tipo.replaceAll('_', ' ')}</b>: {a.texto}</li>)}{!detalle.avisos.length && <li className="text-muted-foreground">Ninguno.</li>}</ul>
      </section>

      <section className={`${tarjeta} lg:col-span-2`} data-prueba="salida">
        <h3 className="mb-2 font-semibold">Salida del cliente</h3>
        <p className="mb-2 text-xs text-muted-foreground">La baja calla al bot y avisa al cliente. El archivo lleva sus fichas y sus cifras. Al confirmar que lo entregaste a quien firmó el contrato, se borra todo lo demás y queda una constancia firmada.</p>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {!cliente.baja && <button type="button" className={boton} data-prueba="baja" onClick={() => { if (window.confirm(`¿Registrar la baja de ${cliente.nombre}? El bot deja de contestar.`)) void accion({ accion: 'baja', clienteId: id }); }}>Registrar la baja</button>}
          {cliente.baja && <button type="button" className={boton} data-prueba="archivo" onClick={async () => { const r = await accion({ accion: 'archivo', clienteId: id }); if (r.ok) setArchivo(r.valor as { contenido: string; huella: string }); }}>Generar el archivo de salida</button>}
          {archivo && <>
            <a className="underline" download={`salida-${id}.json`} href={`data:application/json;charset=utf-8,${encodeURIComponent(archivo.contenido)}`}>Descargar</a>
            <code className="text-xs">{archivo.huella.slice(0, 16)}…</code>
            <button type="button" className={boton} data-prueba="entrega" onClick={async () => { if (!window.confirm('Esto borra al cliente y no tiene vuelta atrás. ¿Ya entregaste ESTE archivo?')) return; const r = await accion({ accion: 'entrega', clienteId: id, huella: archivo.huella }); if (r.ok) alBorrar(r.valor as ConstanciaBorrado); }}>Confirmar la entrega y borrar</button>
          </>}
        </div>
      </section>
    </div>
  );
}
