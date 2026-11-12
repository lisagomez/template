'use client';

/**
 * Revisión y aprobación desde el editor. El Supervisor juzga la versión actual con los mismos chequeos que el trío, en
 * un navegador real; cada hallazgo se señala en su sección, y un clic la elige. Lo que falta confirmar se ve aparte.
 * Aprobar es de la huella exacta de la versión revisada: editar después la deja revocada. Aprobar no publica. Con textos
 * POR CONFIRMAR no se aprueba (el Supervisor no los cuenta como falla); lo que falta del negocio no frena.
 */
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/utils/cn';
import type { HallazgoUbicado, VistaEditor } from '../../services/editor';
import { useEditor } from '../../store/editor';

const corta = (huella: string) => huella.slice(0, 12);

function Aprobacion({ vista }: { vista: VistaEditor }) {
  const a = vista.aprobacion;
  if (!a) return <p className="text-sm text-muted-foreground" data-prueba="estado-aprobacion" data-estado="sin-aprobar">Esta landing no se ha aprobado.</p>;
  if (a.vigente) {
    return (
      <p className="rounded-md bg-exito-suave p-2 text-sm text-exito-texto" data-prueba="estado-aprobacion" data-estado="aprobada">
        Aprobada la versión {a.version}, huella <span className="font-mono">{corta(a.huella)}</span>. Aprobar no publica.
      </p>
    );
  }
  return (
    <p className="rounded-md bg-aviso-suave p-2 text-sm text-aviso-texto" data-prueba="estado-aprobacion" data-estado="revocada">
      La aprobación de la versión {a.version} quedó revocada: la página cambió después. Revisa y aprueba otra vez.
    </p>
  );
}

function Hallazgos({ vista, hallazgos }: { vista: VistaEditor; hallazgos: readonly HallazgoUbicado[] }) {
  const selecciona = useEditor((s) => s.selecciona);
  const grupos = [...new Set(hallazgos.map((h) => h.bloque))].sort((a, b) => (a ?? -1) - (b ?? -1));
  return (
    <ul className="space-y-2" data-prueba="hallazgos">
      {grupos.map((b) => (
        <li key={String(b)} className="rounded-md border border-peligro p-2" data-prueba="grupo-hallazgos" data-bloque={b ?? 'pagina'}>
          {b === null ? <p className="text-sm font-semibold">Toda la página</p> : (
            <button type="button" onClick={() => { selecciona(b); }} className="text-left text-sm font-semibold underline-offset-2 hover:underline">{vista.bloques[b]?.nombre ?? `Sección ${b + 1}`}</button>
          )}
          <ul className="mt-1 space-y-1">
            {hallazgos.filter((h) => h.bloque === b).map((h, i) => (
              <li key={i} className="text-xs">
                <span className="font-medium">{h.familia}</span>{h.escala ? <span className="ml-1 rounded bg-aviso-suave px-1 text-aviso-texto">lo decide una persona</span> : null}
                <span className="block text-muted-foreground">{h.evidencia.slice(0, 220)}</span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function PorConfirmar({ vista }: { vista: VistaEditor }) {
  const selecciona = useEditor((s) => s.selecciona);
  const { pendientes, ranuras } = vista.porConfirmar;
  if (!pendientes.length && !ranuras.length) return null;
  const secciones = [...new Set(ranuras.map((r) => r.bloque).filter((b): b is number => b !== null))];
  return (
    <div className="space-y-1" data-prueba="por-confirmar">
      <p className="text-sm font-semibold">Falta confirmar</p>
      <ul className="list-inside list-disc text-xs text-muted-foreground">{pendientes.map((p) => <li key={p}>{p}</li>)}</ul>
      {secciones.length ? (
        <p className="text-xs">
          Textos por escribir en: {secciones.map((b, i) => (
            <span key={b}>{i ? ', ' : ''}<button type="button" onClick={() => { selecciona(b); }} className="underline">{vista.bloques[b]?.nombre}</button></span>
          ))}
        </p>
      ) : null}
    </div>
  );
}

export function PanelRevision({ vista }: { vista: VistaEditor }) {
  const { revisa, aprueba, tarea, guardado } = useEditor();
  const r = vista.revision;
  const ocupado = tarea !== null || guardado.estado === 'guardando' || guardado.estado === 'conflicto';
  const faltanTextos = vista.porConfirmar.ranuras.length;
  const puedeAprobar = vista.permisos.includes('aprueba');
  const aprobable = puedeAprobar && r?.veredicto === 'aprobado' && !vista.aprobacion?.vigente && faltanTextos === 0;
  return (
    <section className="space-y-3 rounded-lg border border-border p-3" data-prueba="panel-revision">
      <h2 className="font-semibold">Revisión y aprobación</h2>
      <Aprobacion vista={vista} />
      {r ? (
        <p className={cn('text-sm', r.veredicto === 'aprobado' ? 'text-exito-texto' : 'text-peligro-texto')} data-prueba="veredicto" data-veredicto={r.veredicto}>
          {r.veredicto === 'aprobado' ? `El Supervisor aprobó la versión ${r.version}: ${r.pasados} de ${r.gates} chequeos.` : `El Supervisor encontró ${r.hallazgos.length} hallazgo(s) en la versión ${r.version}.`}
        </p>
      ) : <p className="text-sm text-muted-foreground" data-prueba="veredicto" data-veredicto="sin-revisar">La versión {vista.version.numero} no se ha revisado.</p>}
      {r && r.hallazgos.length ? <Hallazgos vista={vista} hallazgos={r.hallazgos} /> : null}
      <PorConfirmar vista={vista} />
      {r?.veredicto === 'aprobado' && faltanTextos ? <p className="text-xs text-aviso-texto" data-prueba="faltan-textos">Faltan {faltanTextos} texto(s) por escribir: se aprueba cuando estén escritos.</p> : null}
      {puedeAprobar ? null : <p className="text-xs text-muted-foreground" data-prueba="sin-permiso-aprobar">Aprobar lo hace quien tiene ese permiso en {vista.negocio}. Lo da el laboratorio.</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" disabled={ocupado} onClick={() => { void revisa(); }} data-prueba="revisar">
          {tarea === 'revisando' ? 'Revisando en un navegador…' : r ? 'Revisar otra vez' : 'Revisar'}
        </Button>
        <Button size="sm" disabled={ocupado || !aprobable} onClick={() => { void aprueba(); }} data-prueba="aprobar">
          {tarea === 'aprobando' ? 'Aprobando…' : `Aprobar la versión ${vista.version.numero}`}
        </Button>
      </div>
    </section>
  );
}
