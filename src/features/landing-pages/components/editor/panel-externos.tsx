'use client';

/**
 * Los servicios externos del video de un negocio (Plano, fase 7b, RF-79 y RF-86 a RF-89): ElevenLabs para la voz, el
 * generador de imágenes de OpenAI para las láminas y HeyGen para un avatar en cámara. Cada uno dice qué sale y a quién
 * antes de encenderlo. Lo enciende una persona del negocio con permiso de aprobar; lo apaga ella o el laboratorio; el
 * tope del mes lo fija el laboratorio. Si la voz o el avatar son de una persona real, quien lo enciende declara que
 * tiene su permiso (RF-81). Sin el proceso de medios en la galería, los videos se hacen con lo local y se dice.
 */
import { useEffect, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { cambiaExterno, externosDelNegocio, type CambioDeExterno, type ExternosDelNegocio, type ServicioExternoEnPantalla } from '../../services/editor';

const usd = (n: number | null) => (n === null ? '—' : `US$ ${n.toFixed(2)}`);
const ACCIONES: Readonly<Record<string, string>> = { enciende: 'lo encendió', apaga: 'lo apagó', tope: 'fijó el tope' };

function Encender({ s, negocio, ocupado, cambia }: { s: ServicioExternoEnPantalla; negocio: string; ocupado: boolean; cambia: (c: CambioDeExterno) => void }) {
  const [id, setId] = useState('');
  const [real, setReal] = useState(false);
  const [permiso, setPermiso] = useState(false);
  const pide = s.servicio === 'elevenlabs' ? 'voz' : s.servicio === 'heygen' ? 'avatar' : null;
  const listo = (pide === null || id.trim().length > 0) && (!real || permiso);
  return (
    <div className="mt-2 space-y-2 text-xs">
      {pide ? (
        <label className="block">
          {pide === 'voz' ? 'Voz de ElevenLabs (su identificador)' : 'Avatar de HeyGen (su identificador)'}
          <input className="mt-1 w-full rounded border border-border px-2 py-1" value={id} onChange={(e) => { setId(e.target.value); }} data-prueba={`id-${s.servicio}`} />
        </label>
      ) : null}
      {pide ? (
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={real} onChange={(e) => { setReal(e.target.checked); }} />
          {pide === 'voz' ? 'Es la voz de una persona real (clonada)' : 'El avatar es de una persona real'}
        </label>
      ) : null}
      {real ? (
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={permiso} onChange={(e) => { setPermiso(e.target.checked); }} />
          Tengo su permiso para los videos de {negocio}
        </label>
      ) : null}
      <p className="text-muted-foreground">Al encenderlo, en cada video de {negocio} sale {s.sale} a {s.aQuien}. Nunca datos de quienes dejan sus datos en la página.</p>
      <Button size="sm" disabled={!listo || ocupado} data-prueba={`enciende-${s.servicio}`}
        onClick={() => { cambia({ accion: 'enciende', opciones: pide ? { [pide]: id.trim() } : {}, personas: real ? 'con-permiso' : 'ninguna' }); }}>
        Encender {s.nombre}
      </Button>
    </div>
  );
}

function Servicio({ s, e, negocio, ocupado, cambia }: { s: ServicioExternoEnPantalla; e: ExternosDelNegocio; negocio: string; ocupado: boolean; cambia: (c: CambioDeExterno) => void }) {
  const [tope, setTope] = useState('');
  return (
    <li className="rounded-md border border-border p-2 text-sm" data-prueba={`externo-${s.servicio}`}>
      <p><span className="font-medium">{s.nombre}</span>: {s.encendido ? `encendido${s.cuando ? ` el ${s.cuando.slice(0, 10)}` : ''}` : 'apagado'}</p>
      <p className="text-xs text-muted-foreground">Sale {s.sale}, a {s.aQuien}. Sin él, {s.sinEl}.</p>
      {e.medios ? <p className="text-xs">Este mes: {usd(s.gastadoUsdMes)} de {usd(s.topeEfectivoUsdMes)}{s.disponible ? '' : ' · sin llave en el laboratorio: se usa lo local'}</p> : null}
      {s.aviso ? <p role="status" className="text-xs text-peligro-texto">{s.aviso}</p> : null}
      {!s.encendido && e.puede.enciende ? <Encender s={s} negocio={negocio} ocupado={ocupado} cambia={cambia} /> : null}
      {s.encendido && e.puede.apaga ? <Button size="sm" variant="outline" className="mt-2" disabled={ocupado} onClick={() => { cambia({ accion: 'apaga' }); }} data-prueba={`apaga-${s.servicio}`}>Apagar</Button> : null}
      {e.puede.tope ? (
        <div className="mt-2 flex items-center gap-2 text-xs">
          <input className="w-20 rounded border border-border px-2 py-1" inputMode="decimal" placeholder={s.topeUsdMes === null ? 'el de siempre' : String(s.topeUsdMes)} value={tope} onChange={(x) => { setTope(x.target.value); }} aria-label={`Tope del mes de ${s.nombre} en dólares`} />
          <Button size="sm" variant="outline" disabled={ocupado} onClick={() => { const n = Number(tope); cambia({ accion: 'tope', topeUsdMes: tope.trim() === '' ? null : n }); }}>Fijar tope</Button>
        </div>
      ) : null}
    </li>
  );
}

export function PanelExternos({ inquilino, negocio }: { inquilino: string; negocio: string }) {
  const [e, setE] = useState<ExternosDelNegocio | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    let vivo = true;
    externosDelNegocio(inquilino).then(
      (d) => { if (vivo) setE(d); },
      (x: unknown) => { if (vivo) setAviso(x instanceof Error ? x.message : 'No se pudieron leer los servicios externos.'); },
    );
    return () => { vivo = false; };
  }, [inquilino, vuelta]);
  const cambia = (servicio: ServicioExternoEnPantalla['servicio']) => async (c: CambioDeExterno) => {
    setOcupado(true); setAviso(null);
    try { await cambiaExterno(inquilino, servicio, c); setVuelta((n) => n + 1); } catch (x) { setAviso(x instanceof Error ? x.message : 'No se pudo cambiar el servicio.'); }
    setOcupado(false);
  };
  if (!e) return aviso ? <p role="alert" className="text-sm text-peligro-texto">{aviso}</p> : null;
  return (
    <details className="text-sm" data-prueba="panel-externos">
      <summary className="cursor-pointer font-medium">Servicios externos del video</summary>
      {e.medios ? null : <p className="mt-1 text-xs text-muted-foreground">En este laboratorio no está levantado el proceso de los servicios externos: los videos se hacen con lo local.</p>}
      {aviso ? <p role="alert" className="mt-1 text-sm text-peligro-texto">{aviso}</p> : null}
      <ul className="mt-2 space-y-2">{e.servicios.map((s) => <Servicio key={s.servicio} s={s} e={e} negocio={negocio} ocupado={ocupado} cambia={(c) => { void cambia(s.servicio)(c); }} />)}</ul>
      {e.puede.enciende ? null : <p className="mt-1 text-xs text-muted-foreground">Encender un servicio lo hace una persona de {negocio} con el permiso de aprobar.</p>}
      {e.bitacora.length ? (
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer">Quién lo cambió</summary>
          <ul className="mt-1 space-y-1">{e.bitacora.map((b, i) => <li key={i}>{b.cuando.slice(0, 16).replace('T', ' ')} · {b.servicio}: {ACCIONES[b.accion] ?? b.accion}{b.accion === 'tope' ? ` (${usd(b.topeUsdMes ?? null)})` : ''}</li>)}</ul>
        </details>
      ) : null}
    </details>
  );
}
