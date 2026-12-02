'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface Props { publicaciones: readonly { oficio: string; publicada_el: string; rfcs: number }[] }
interface Alcance { cfdi: number; pymes: number; rfcs: string[] }

/**
 * Captura una publicación del DOF del art. 49 Bis (RF-44 a RF-46). Antes de guardar dice a cuántos CFDI de cuántas
 * pymes alcanza, para que un RFC mal tecleado no señale a otro proveedor. La fecha es la de la publicación en el DOF.
 */
export function Alta49Bis({ publicaciones }: Props) {
  const router = useRouter();
  const [aviso, setAviso] = useState('');
  const [previa, setPrevia] = useState<{ cuerpo: Record<string, string>; alcance: Alcance } | null>(null);
  async function manda(cuerpo: Record<string, string>, confirmar: boolean) {
    setAviso('');
    const r = await fetch('/api/buzon/lista-49bis', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...cuerpo, confirmar }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setAviso(d.error ?? 'no se pudo guardar');
    if (!confirmar) return setPrevia({ cuerpo, alcance: d as Alcance });
    setPrevia(null);
    setAviso(`Guardada: ${d.registrados} RFC con la bandera del art. 49 Bis.`);
    router.refresh();
  }
  const revisar = (f: FormData) => manda({ oficio: String(f.get('oficio') ?? ''), publicada_el: String(f.get('publicada_el') ?? ''), fuente: String(f.get('fuente') ?? ''), rfcs: String(f.get('rfcs') ?? '') }, false);
  return (
    <section className="space-y-2 rounded-xl bg-card p-4 shadow-sm" data-prueba="lista-49bis">
      <h2 className="font-semibold">Lista del artículo 49 Bis (DOF)</h2>
      <p className="text-xs text-muted-foreground">El SAT publica en el DOF a los emisores con CFDI declarados falsos. Captura cada publicación tal como sale: oficio, fecha de publicación y RFC. Búscalas en el DOF por «fracción X del artículo 49 Bis»: el número de oficio se parece al de las listas del 69-B.</p>
      {publicaciones.length > 0
        ? <ul className="text-sm text-muted-foreground" data-prueba="publicaciones-49bis">{publicaciones.map((p) => <li key={`${p.oficio}-${p.publicada_el}`}>Oficio {p.oficio} · DOF del {p.publicada_el} · {p.rfcs} RFC</li>)}</ul>
        : <p className="text-sm text-muted-foreground">Sin publicaciones capturadas.</p>}
      <form action={revisar} className="space-y-2 text-sm">
        <input name="oficio" required placeholder="Número de oficio" className="w-full rounded border px-2 py-1" data-prueba="49bis-oficio" />
        <label className="block">Fecha de publicación en el DOF
          <input type="date" name="publicada_el" required className="ml-2 rounded border px-2 py-1" data-prueba="49bis-fecha" />
        </label>
        <input name="fuente" required placeholder="Fuente: DOF del …, sección, liga" className="w-full rounded border px-2 py-1" data-prueba="49bis-fuente" />
        <textarea name="rfcs" required placeholder="RFC, uno por línea" rows={3} className="w-full rounded border px-2 py-1" data-prueba="49bis-rfcs" />
        <button className="rounded-lg border px-3 py-1" data-prueba="49bis-revisar">Revisar el alcance</button>
      </form>
      {previa && (
        <div className="space-y-1 rounded-lg bg-aviso-suave p-2 text-sm text-aviso-texto" data-prueba="49bis-alcance">
          <p>Esto marcará <b>{previa.alcance.cfdi} CFDI de {previa.alcance.pymes} pyme(s)</b> con la bandera de {previa.alcance.rfcs.join(', ')}. Coteja los RFC con la publicación antes de guardar.</p>
          <button onClick={() => manda(previa.cuerpo, true)} className="rounded-lg bg-primary px-3 py-1 text-primary-foreground" data-prueba="49bis-guardar">Guardar la publicación</button>
        </div>
      )}
      {aviso && <p role="status" className="text-sm" data-prueba="49bis-aviso">{aviso}</p>}
    </section>
  );
}
