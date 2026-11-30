'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface SinAsignar { fila: number; motivo: string }

/**
 * El estatus ante el SAT que el despacho consultó por sus medios: con su herramienta o con el verificador gratuito
 * del SAT (RF-31). El buzón no consulta nada (RF-32): casa cada folio con su CFDI y dice qué no casó y por qué.
 */
export function ImportaEstatus() {
  const router = useRouter();
  const [aviso, setAviso] = useState('');
  const [sinAsignar, setSinAsignar] = useState<SinAsignar[]>([]);
  const [enviando, setEnviando] = useState(false);
  async function importar(form: FormData) {
    setEnviando(true);
    setAviso('');
    setSinAsignar([]);
    const r = await fetch('/api/buzon/estatus', { method: 'POST', body: form });
    const d = await r.json().catch(() => ({}));
    setEnviando(false);
    if (!r.ok) return setAviso(d.error ?? 'no se pudo importar');
    setAviso(`Importado: ${d.asignados} estatus asignado(s)${d.fechaDeclarada ? ', con la fecha de consulta que declaraste' : ''}.`);
    setSinAsignar(d.sinAsignar ?? []);
    router.refresh();
  }
  return (
    <section className="space-y-2 rounded-xl bg-card p-4 shadow-sm" data-prueba="importa-estatus">
      <h2 className="font-semibold">Estatus ante el SAT</h2>
      <p className="text-xs text-muted-foreground">El buzón no consulta al SAT: importa el estatus que el despacho ya consultó. Acepta el archivo de
        metadatos de la descarga masiva del SAT (el <code>.txt</code> separado por <code>~</code>) o un CSV con las columnas
        <code> folio_fiscal</code>, <code>estatus</code> (vigente, cancelado o no encontrado) y <code>fecha_consulta</code> (AAAA-MM-DD).
        Los metadatos no traen la fecha de la solicitud: escríbela abajo y se verá como declarada. Si la solicitud no pidió
        los cancelados, el SAT solo entrega vigentes: lo que no viene en el archivo sigue como «estatus no consultado».</p>
      <form action={importar} className="space-y-2 text-sm">
        <input type="file" name="archivo" accept=".csv,.txt" required className="block" data-prueba="estatus-archivo" />
        <input name="fuente" required placeholder="Fuente: verificador del SAT, herramienta del despacho…" className="w-full rounded border px-2 py-1" data-prueba="estatus-fuente" />
        <label className="block">Fecha de la consulta, si el archivo no la trae
          <input type="date" name="fecha_declarada" className="ml-2 rounded border px-2 py-1" data-prueba="estatus-fecha" />
        </label>
        <button disabled={enviando} className="rounded-lg bg-primary px-3 py-1 text-primary-foreground disabled:opacity-50" data-prueba="importar-estatus">{enviando ? 'Importando…' : 'Importar estatus'}</button>
      </form>
      {aviso && <p role="status" className="text-sm" data-prueba="estatus-aviso">{aviso}</p>}
      {sinAsignar.length > 0 && (
        <ul className="list-disc pl-5 text-xs text-aviso-texto" data-prueba="estatus-sin-asignar">
          {sinAsignar.map((s) => <li key={`${s.fila}-${s.motivo}`}>Fila {s.fila}: {s.motivo}. No se asignó.</li>)}
        </ul>
      )}
    </section>
  );
}
