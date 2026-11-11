'use client';

/**
 * «Reescribir con IA» en una sección. El trío escribe una página del mismo nicho y etapa (Orquestador, Ejecutor con el
 * modelo y su tope de gasto, Supervisor) y de ella llegan solo los textos libres de esta sección, ya filtrados. Aquí se
 * ven antes y después, lo descartado con su motivo y lo que costó; nada cambia hasta que la persona lo acepta.
 */
import { useEffect } from 'react';
import { Button } from '@/shared/components/ui/button';
import type { TrabajoReescritura, VistaBloque, VistaEditor } from '../../services/editor';
import { rotuloCampo } from '../../services/rotulos';
import { useEditor } from '../../store/editor';

const EN_CURSO = new Set(['pidiendo', 'generando']);

function Gasto({ t }: { t: TrabajoReescritura }) {
  const g = t.gasto;
  if (!g || g.llamadas === 0) return <p className="text-xs text-muted-foreground">Sin llamadas al modelo{t.redactor ? ` (redactor: ${t.redactor})` : ''}.</p>;
  return (
    <p className="text-xs text-muted-foreground" data-prueba="gasto-reescritura">
      Costó US${g.usd.toFixed(4)} en {g.llamadas} llamada(s) al modelo{g.sinCosto ? `; ${g.sinCosto} sin costo conocido (el proveedor no dijo el uso)` : ''}.
    </p>
  );
}

function Propuesta({ t, bloque }: { t: TrabajoReescritura; bloque: VistaBloque }) {
  const { envia, descartaReescritura } = useEditor();
  const p = t.propuesta!;
  const usa = async () => {
    const ok = await envia({ tipo: 'parche', parche: { op: 'reescritura', bloque: bloque.indice, tarea: t.tarea ?? 'trío', cambios: p.cambios.map((c) => ({ ruta: c.ruta, texto: c.despues })) } });
    if (ok) await descartaReescritura();
  };
  return (
    <div className="space-y-2" data-prueba="propuesta-ia">
      {p.cambios.length ? (
        <ul className="space-y-2">
          {p.cambios.map((c) => (
            <li key={c.ruta} className="text-xs">
              <span className="font-medium">{rotuloCampo(c.campo)}</span>
              <span className="block text-muted-foreground line-through">{c.antes}</span>
              <span className="block">{c.despues}</span>
            </li>
          ))}
        </ul>
      ) : <p className="text-xs">No llegó ningún texto nuevo que pase el filtro.</p>}
      {p.descartados.length ? (
        <details className="text-xs" data-prueba="descartados-ia">
          <summary>{p.descartados.length} texto(s) descartado(s) por el filtro</summary>
          <ul className="mt-1 space-y-1">{p.descartados.map((d) => <li key={d.campo}><span className="font-medium">{rotuloCampo(d.campo)}</span>: «{d.despues}» — {d.motivo}</li>)}</ul>
        </details>
      ) : null}
      <Gasto t={t} />
      {t.conMadre ? <p className="text-xs text-muted-foreground">Para la página madre el trío también escribió un nicho: la madre no se pide sola.</p> : null}
      <div className="flex gap-2">
        <Button size="sm" disabled={!p.cambios.length} onClick={() => { void usa(); }} data-prueba="usa-propuesta">Usar estos textos</Button>
        <Button size="sm" variant="outline" onClick={() => { void descartaReescritura(); }}>Descartar</Button>
      </div>
    </div>
  );
}

export function ReescribeConIA({ vista, bloque }: { vista: VistaEditor; bloque: VistaBloque }) {
  const { reescribe, refresca } = useEditor();
  const t = vista.reescritura;
  const enCurso = t !== null && EN_CURSO.has(t.estado);
  useEffect(() => {
    if (!enCurso) return;
    const reloj = setInterval(() => { void refresca(); }, 3_000);
    return () => { clearInterval(reloj); };
  }, [enCurso, refresca]);
  const deEsta = t?.bloque === bloque.indice ? t : null;
  return (
    <section className="space-y-2 border-t border-border pt-3" data-prueba="reescribe-ia" data-estado={deEsta?.estado ?? 'nada'}>
      <h3 className="text-sm font-semibold">Reescribir con IA</h3>
      {deEsta && EN_CURSO.has(deEsta.estado) ? <p className="text-xs text-muted-foreground" role="status">El trío está escribiendo esta sección: puede tardar un par de minutos.</p> : null}
      {deEsta?.estado === 'fallo' ? <p className="text-xs text-peligro-texto" role="alert">{deEsta.motivo}</p> : null}
      {deEsta?.estado === 'lista' && !deEsta.vigente ? <p className="text-xs text-aviso-texto">La página cambió mientras se reescribía: pide otra vez.</p> : null}
      {deEsta?.estado === 'lista' && deEsta.vigente ? <Propuesta t={deEsta} bloque={bloque} /> : null}
      {!deEsta || deEsta.estado === 'fallo' || (deEsta.estado === 'lista' && !deEsta.vigente) ? (
        <Button size="sm" variant="outline" disabled={enCurso} onClick={() => { void reescribe(bloque.indice); }} data-prueba="pide-reescritura">
          {enCurso ? 'Hay otra sección reescribiéndose' : 'Pedir textos nuevos al trío'}
        </Button>
      ) : null}
      <p className="text-xs text-muted-foreground">Solo cambia el texto libre: las promesas siguen siendo las de la lista. Usa el modelo y su tope de gasto.</p>
    </section>
  );
}
