'use client';

/**
 * El video de la landing (Plano, fase 7): pedirlo, verlo y aprobarlo. Lo hace el trío del video en la máquina de la
 * fábrica: hechos de la página, guion con respaldo, crítico, voz verificada, láminas y render, y el Supervisor de video
 * lo juzga. Aquí se ve con su hoja de cuadros, su guion y lo que lleva para subirlo (título, descripción, miniatura).
 * Aprobar lo hace una persona con el permiso: rinde el final sin marca y, con él, aprueba el guion. Plano no lo sube a
 * ninguna red: se descarga y lo sube una persona.
 */
import { useEffect, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { PanelExternos } from './panel-externos';
import { apruebaVideo, pideVideo, urlDeArchivoDeVideo, videosDeLanding, type EncargoDeVideo, type VideoDeLanding, type VistaEditor } from '../../services/editor';

const EN_CURSO = new Set(['recibida', 'en_ejecucion', 'en_revision', 'rechazada']);
const PALABRAS: Readonly<Record<string, string>> = {
  recibida: 'en cola', en_ejecucion: 'haciéndose: guion, voz y render', en_revision: 'el Supervisor lo revisa', rechazada: 'se corrige y se regraba',
  escalada: 'necesita a una persona', perdido: 'se perdió', aprobada: 'listo, guardándose',
};
const NOMBRE: Readonly<Record<string, string>> = { elevenlabs: 'ElevenLabs', 'openai-imagenes': 'El generador de imágenes', heygen: 'HeyGen' };
const USADO: Readonly<Record<string, string>> = { elevenlabs: 'La voz es de ElevenLabs (sintética)', 'openai-imagenes': 'Lleva una imagen generada por OpenAI', heygen: 'Lleva un avatar de HeyGen' };
const ESTADO_VIDEO: Readonly<Record<VideoDeLanding['estado'], string>> = { listo: 'Listo para revisar', aprobado: 'Aprobado', desactualizado: 'Desactualizado: la página cambió' };

function Encargo({ e }: { e: EncargoDeVideo }) {
  return (
    <li className="rounded-md border border-border p-2 text-sm" data-prueba="encargo-video">
      <span className="font-medium">Versión {e.version}</span>: {PALABRAS[e.estado] ?? e.estado}{e.intentos > 1 ? ` (intento ${e.intentos})` : ''}
      {e.motivo ? <p className="mt-1 text-xs text-peligro-texto">{e.motivo}</p> : null}
    </li>
  );
}

function Video({ v, url, puedeAprobar, aprobando, aprueba }: { v: VideoDeLanding; url: (a: string) => string; puedeAprobar: boolean; aprobando: boolean; aprueba: () => void }) {
  const final = v.archivos.some((a) => a.nombre === 'final-9x16.mp4');
  // AISIA de los servicios externos, decisión 1 y su revisión 1 (2026-11-13): todo video lleva voz generada con IA, la
  // local también. La descripción ya lo dice; aquí se recuerda marcar la declaración de la red.
  const usado = (s: string) => v.externos.some((u) => u.servicio === s && u.usado);
  const partes = ['la voz', ...(usado('heygen') ? ['el presentador'] : []), ...(usado('openai-imagenes') ? ['una imagen'] : [])];
  const sintetico = partes.length === 1 ? 'la voz' : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`;
  return (
    <li className="space-y-2 rounded-md border border-border p-2" data-prueba="video">
      <p className="text-sm"><span className="font-medium">{ESTADO_VIDEO[v.estado]}</span> · versión {v.version}</p>
      {v.externos.length ? (
        <p className="text-xs text-muted-foreground" data-prueba="externos-del-video">
          {v.externos.map((u) => (u.usado ? USADO[u.servicio] : `${NOMBRE[u.servicio]} no se usó: ${u.motivo ?? 'sin motivo'}`)).join(' · ')}
        </p>
      ) : null}
      <video controls preload="metadata" className="w-full rounded" src={url(final ? 'final-9x16.mp4' : 'borrador-9x16.mp4')} data-prueba="reproductor-video" />
      <details className="text-xs">
        <summary className="cursor-pointer">Hoja de cuadros</summary>
        {/* eslint-disable-next-line @next/next/no-img-element -- archivo de la galería, servido tal cual */}
        <img src={url('hoja-9x16.png')} alt="Doce cuadros del video, de principio a fin" className="mt-2 w-full rounded" />
      </details>
      <details className="text-xs" open={v.estado === 'listo'}>
        <summary className="cursor-pointer">Guion{v.aprobado ? ' (aprobado con el video)' : ''}</summary>
        <ol className="mt-1 list-inside list-decimal space-y-1">{v.guion.map((f, i) => <li key={i}>{f.texto}</li>)}</ol>
        <p className="mt-1 text-muted-foreground">La idea: {v.tratamiento.idea}</p>
      </details>
      <details className="text-xs">
        <summary className="cursor-pointer">Para subirlo</summary>
        <p className="mt-1"><span className="font-medium">Título:</span> {v.cola.titulo}</p>
        <p className="whitespace-pre-line"><span className="font-medium">Descripción:</span> {v.cola.descripcion}</p>
        <p className="mt-1 font-medium" data-prueba="aviso-sintetico">
          Al subirlo, marca en la red que el video tiene contenido generado con IA: {sintetico}.
        </p>
        {final ? (
          <p className="mt-1 space-x-2">
            <a className="underline" href={url('final-9x16.mp4')} download>Video 9:16</a>
            <a className="underline" href={url('final-16x9.mp4')} download>Video 16:9</a>
            <a className="underline" href={url('miniatura.png')} download>Miniatura</a>
          </p>
        ) : <p className="mt-1 text-muted-foreground">Se descarga cuando se aprueba: hasta entonces lleva la marca de borrador.</p>}
      </details>
      {v.estado === 'listo' && puedeAprobar ? (
        <Button size="sm" disabled={aprobando} onClick={aprueba} data-prueba="aprueba-video">
          {aprobando ? 'Rindiendo el final sin marca…' : 'Aprobar el video y su guion'}
        </Button>
      ) : null}
    </li>
  );
}

export function PanelVideo({ vista }: { vista: VistaEditor }) {
  const { inquilino, id } = vista.landing;
  const [datos, setDatos] = useState<{ videos: VideoDeLanding[]; encargos: EncargoDeVideo[] } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<'pide' | 'aprueba' | null>(null);
  const puedeAprobar = vista.permisos.includes('aprueba');
  // Cada lectura la dispara `vuelta`: el estado cambia solo cuando llega la respuesta.
  const [vuelta, setVuelta] = useState(0);
  const lee = () => { setVuelta((n) => n + 1); };
  useEffect(() => {
    let vivo = true;
    videosDeLanding(inquilino, id).then(
      (d) => { if (vivo) setDatos(d); },
      (e: unknown) => { if (vivo) setAviso(e instanceof Error ? e.message : 'No se pudieron leer los videos.'); },
    );
    return () => { vivo = false; };
  }, [inquilino, id, vuelta]);
  // Mientras el trío trabaja, se vuelve a mirar cada pocos segundos: así lo aprobado por el Supervisor se guarda.
  useEffect(() => {
    if (!datos?.encargos.some((e) => EN_CURSO.has(e.estado) || e.estado === 'aprobada')) return undefined;
    const t = setTimeout(lee, 4000);
    return () => { clearTimeout(t); };
  }, [datos]);
  const pide = async (otraIdea: boolean) => {
    setOcupado('pide'); setAviso(null);
    try { await pideVideo(inquilino, id, otraIdea); lee(); } catch (e) { setAviso(e instanceof Error ? e.message : 'No se pudo pedir el video.'); }
    setOcupado(null);
  };
  const aprueba = async (video: string) => {
    setOcupado('aprueba'); setAviso(null);
    try { await apruebaVideo(inquilino, id, video); lee(); } catch (e) { setAviso(e instanceof Error ? e.message : 'No se pudo aprobar el video.'); }
    setOcupado(null);
  };
  const deEstaVersion = datos?.videos.some((v) => v.version === vista.version.numero) ?? false;
  return (
    <section className="space-y-3 rounded-lg border border-border p-3" data-prueba="panel-video">
      <h2 className="font-semibold">Video</h2>
      <p className="text-xs text-muted-foreground">Hasta 30 segundos, en 9:16 y 16:9, con la voz de su guion: cada frase dice algo que la página ya dice.</p>
      {aviso ? <p role="alert" className="text-sm text-peligro-texto">{aviso}</p> : null}
      {datos?.encargos.length ? <ul className="space-y-2">{datos.encargos.map((e) => <Encargo key={e.id} e={e} />)}</ul> : null}
      {datos?.videos.length ? (
        <ul className="space-y-3">
          {datos.videos.map((v) => <Video key={v.id} v={v} url={(a) => urlDeArchivoDeVideo(inquilino, id, v.id, a)} puedeAprobar={puedeAprobar} aprobando={ocupado === 'aprueba'} aprueba={() => { void aprueba(v.id); }} />)}
        </ul>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={ocupado !== null} onClick={() => { void pide(false); }} data-prueba="pide-video">
          {ocupado === 'pide' ? 'Pidiendo…' : deEstaVersion ? 'Pedir otro video' : 'Pedir el video'}
        </Button>
        {deEstaVersion ? <Button size="sm" variant="outline" disabled={ocupado !== null} onClick={() => { void pide(true); }} data-prueba="otra-idea">Otra idea</Button> : null}
      </div>
      {puedeAprobar ? null : <p className="text-xs text-muted-foreground">Aprobar un video lo hace quien tiene ese permiso en {vista.negocio}.</p>}
      <PanelExternos inquilino={inquilino} negocio={vista.negocio} />
    </section>
  );
}
