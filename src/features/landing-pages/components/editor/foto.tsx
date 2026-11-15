'use client';

/**
 * Una foto del negocio en una sección (Plano, fase 5). Se elige de las que ya subió el negocio o se sube una nueva; al
 * subirla, quien la sube dice si se reconoce a alguien y, si es así, que tiene su permiso (RF-70). Sin esa respuesta, o
 * sin permiso, no se sube. El tamaño que cabe en el peso de la página lo elige la galería (RF-41) y, si no cabe, dice
 * cuánto excede. El texto alternativo lo propone Plano y queda por confirmar hasta que una persona lo escribe o lo
 * confirma (RF-40).
 */
import { useEffect, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { fotosDelNegocio, subeFoto, urlDeFoto, type FotoDelNegocio, type ImagenCliente, type VistaEditor } from '../../services/editor';
import { useEditor } from '../../store/editor';
import { Campo } from './campos';

export interface LugarDeFoto { readonly bloque: number; readonly fila?: number; readonly columna?: number; readonly elemento?: number }

const rutaDeAlt = (l: LugarDeFoto) =>
  l.fila === undefined ? `bloques.${l.bloque}.imagen.alt` : `bloques.${l.bloque}.filas.${l.fila}.columnas.${l.columna}.elementos.${l.elemento}.imagen.alt`;

type Respuesta = '' | 'ninguna' | 'con-permiso' | 'sin-permiso';
const RESPUESTAS: readonly { valor: Exclude<Respuesta, ''>; texto: string }[] = [
  { valor: 'ninguna', texto: 'No se reconoce a nadie' },
  { valor: 'con-permiso', texto: 'Sí, y tengo su permiso para usarla en páginas y videos de este negocio' },
  { valor: 'sin-permiso', texto: 'Sí, pero no tengo su permiso' },
];
const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-MX', { dateStyle: 'medium' });

function Subir({ inquilino, alSubir }: { inquilino: string; alSubir: (f: FotoDelNegocio) => void }) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [respuesta, setRespuesta] = useState<Respuesta>('');
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const declarada = respuesta === 'ninguna' || respuesta === 'con-permiso';
  const sube = async () => {
    if (!archivo || !declarada) return;
    setSubiendo(true);
    setError(null);
    try {
      alSubir(await subeFoto(inquilino, archivo, respuesta));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubiendo(false);
    }
  };
  return (
    <form className="space-y-3 rounded-md border border-border p-2" onSubmit={(e) => { e.preventDefault(); void sube(); }} data-prueba="sube-foto">
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Foto: JPEG, PNG o WebP, hasta 15 MB</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { setArchivo(e.target.files?.[0] ?? null); setError(null); }} className="block w-full text-base" data-prueba="archivo-foto" />
      </label>
      <fieldset className="space-y-1 text-sm">
        <legend className="font-medium">¿Se reconoce a alguna persona en la foto?</legend>
        {RESPUESTAS.map((r) => (
          <label key={r.valor} className="flex items-start gap-2">
            <input type="radio" name="personas" value={r.valor} checked={respuesta === r.valor} onChange={() => { setRespuesta(r.valor); }} className="mt-1" data-prueba="personas-foto" />
            <span>{r.texto}</span>
          </label>
        ))}
      </fieldset>
      {respuesta === 'sin-permiso' ? <p role="alert" className="text-sm text-aviso-texto">Sin su permiso, la foto no se sube. Pídeselo o usa otra.</p> : null}
      <p className="text-xs text-muted-foreground">Se guarda solo para este negocio, sin la ubicación ni los datos de la cámara.</p>
      <Button type="submit" size="sm" disabled={!archivo || !declarada || subiendo}>{subiendo ? 'Subiendo…' : 'Subir y ponerla'}</Button>
      {error ? <p role="alert" className="text-sm text-peligro-texto">{error}</p> : null}
    </form>
  );
}

function Elegir({ inquilino, alElegir }: { inquilino: string; alElegir: (huella: string) => void }) {
  const [fotos, setFotos] = useState<FotoDelNegocio[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    fotosDelNegocio(inquilino).then((f) => { if (vivo) setFotos(f); }, (e: unknown) => { if (vivo) setError(e instanceof Error ? e.message : String(e)); });
    return () => { vivo = false; };
  }, [inquilino]);
  if (error) return <p role="alert" className="text-sm text-peligro-texto">{error}</p>;
  if (!fotos) return <p className="text-sm text-muted-foreground">Cargando las fotos del negocio…</p>;
  if (!fotos.length) return <p className="text-sm text-muted-foreground">Este negocio aún no tiene fotos: sube una.</p>;
  return (
    <ul className="grid grid-cols-3 gap-2" data-prueba="fotos-negocio">
      {fotos.map((f) => (
        <li key={f.huella}>
          <button type="button" onClick={() => { alElegir(f.huella); }} className="block w-full rounded-md border border-border p-1 hover:border-primary" aria-label={`Poner la foto subida el ${fecha(f.cuando)}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- la sirve la galería con la sesión de la persona */}
            <img src={urlDeFoto(inquilino, f.huella, f.variantes[0]!.ancho)} alt="" width={f.variantes[0]!.ancho} height={f.variantes[0]!.alto} className="h-auto w-full rounded" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** La foto de un lugar: la que tiene, su alternativo y cómo cambiarla; sin `imagen`, solo cómo ponerla. */
export function FotoEnSeccion({ vista, lugar, imagen, quitar }: { vista: VistaEditor; lugar: LugarDeFoto; imagen?: ImagenCliente; quitar?: () => void }) {
  const { envia, inquilino } = useEditor();
  const [abierto, setAbierto] = useState<'elegir' | 'subir' | null>(null);
  if (!inquilino) return null;
  const pon = (huella: string) => {
    setAbierto(null);
    void envia({ tipo: 'parche', parche: { op: 'imagen', huella, bloque: lugar.bloque, ...(lugar.fila === undefined ? {} : { fila: lugar.fila, columna: lugar.columna, ...(lugar.elemento === undefined ? {} : { elemento: lugar.elemento }) }) } });
  };
  const ruta = imagen ? rutaDeAlt(lugar) : null;
  const ranura = ruta ? vista.ranuras.find((r) => r.ruta === ruta) : undefined;
  return (
    <div className="space-y-2" data-prueba="foto-seccion">
      {imagen ? (
        <div className="space-y-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- la sirve la galería con la sesión de la persona */}
          <img src={urlDeFoto(inquilino, imagen.huella, imagen.ancho)} alt={imagen.alt} width={imagen.ancho} height={imagen.alto} className="h-auto w-full rounded-md" />
          {ranura ? <Campo ranura={ranura} vista={vista} /> : null}
          {imagen.altConfirmado ? null : (
            <div className="space-y-1 rounded-md border border-aviso p-2" data-prueba="alt-por-confirmar">
              <p className="text-xs text-aviso-texto">Por confirmar: este texto lo propuso Plano desde la sección y no ha visto la foto. Escríbelo o confirma que la describe.</p>
              <Button type="button" size="sm" variant="outline" onClick={() => { void envia({ tipo: 'parche', parche: { op: 'confirma-alt', ruta: ruta! } }); }}>Sí, describe la foto</Button>
            </div>
          )}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => { setAbierto(abierto === 'elegir' ? null : 'elegir'); }}>{imagen ? 'Cambiar por otra del negocio' : 'Poner una foto del negocio'}</Button>
        <Button type="button" size="sm" variant="outline" onClick={() => { setAbierto(abierto === 'subir' ? null : 'subir'); }}>Subir una foto</Button>
        {imagen && quitar ? <Button type="button" size="sm" variant="ghost" onClick={quitar}>Quitar la foto</Button> : null}
      </div>
      {abierto === 'elegir' ? <Elegir inquilino={inquilino} alElegir={pon} /> : null}
      {abierto === 'subir' ? <Subir inquilino={inquilino} alSubir={(f) => { pon(f.huella); }} /> : null}
    </div>
  );
}
