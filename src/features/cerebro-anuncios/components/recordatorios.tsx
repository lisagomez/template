/**
 * La columna derecha de la vista: solo los recordatorios del cerebro de anuncios (lo pidió el laboratorio el 2026-12-07).
 * Salen de la semana que se mira (`recordatoriosDe`): qué decidir, qué falta que la clínica aplique, cuándo se revisa
 * cada orden o qué dio, y cuándo vence con su lote. Si algo irreversible espera un clic en la conversación, también va
 * aquí: el panel de la capa está oculto en esta pantalla, y el freno no se esconde.
 */
import type { Recordatorio, SemanaDeLaVista } from '../../../../tools/growth-nova/dist/laboratorio/vista-cerebro.js';
import { Id, TIPOS } from './cifra';
import { EsperaTuClic } from './espera-tu-clic';

const RESULTADO: Record<Extract<Recordatorio, { que: 'resultado' }>['resultado'], string> = {
  se_sostiene: 'la regla se sostiene', refutada: 'refutada', no_concluyente: 'no concluyente', pendiente: 'pendiente', no_se_puede_saber: 'no se puede saber',
};
const GRUPOS: readonly { que: Recordatorio['que']; titulo: string }[] = [
  { que: 'decidir', titulo: 'Para decidir esta semana' },
  { que: 'aplicar', titulo: 'La clínica todavía no las aplica' },
  { que: 'resultado', titulo: 'Ya hay resultado' },
  { que: 'revisar', titulo: 'Se revisan con el export de' },
  { que: 'vence', titulo: 'Vencen con su lote' },
];

function Linea({ r }: { r: Recordatorio }) {
  switch (r.que) {
    case 'decidir': return <><a href={`#propuesta-${r.id}`} className="underline"><Id>{r.id}</Id></a> {TIPOS[r.tipo] ?? r.tipo}</>;
    case 'aplicar': return <><Id>{r.id ?? r.orden}</Id> {TIPOS[r.tipo] ?? r.tipo}: en el Administrador de anuncios</>;
    case 'resultado': return <><Id>{r.id}</Id>: {RESULTADO[r.resultado]}{r.aplicada === 'no' ? ', y no se ve aplicada' : ''}</>;
    case 'revisar': return <><Id>{r.id ?? r.orden}</Id>: la semana del <Id>{r.semana}</Id></>;
    case 'vence': return <><Id>{r.id ?? r.orden}</Id>: el <Id>{r.dia}</Id></>;
  }
}

export function Recordatorios({ s }: { s: SemanaDeLaVista }) {
  const grupos = GRUPOS.map((g) => ({ ...g, rs: s.recordatorios.filter((r) => r.que === g.que) })).filter((g) => g.rs.length > 0);
  return (
    <aside className="lg:sticky lg:top-4 lg:self-start" aria-label="Recordatorios del cerebro de anuncios" data-prueba="recordatorios">
      <div className="rounded-lg border border-border bg-card p-4 text-sm">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Recordatorios del cerebro</h2>
        <EsperaTuClic />
        {grupos.length === 0 && <p className="mt-2 text-muted-foreground">Nada que recordar esta semana.</p>}
        {grupos.map((g) => (
          <div key={g.que} className="mt-3" data-prueba={`recordatorios-${g.que}`}>
            <h3 className="font-semibold">{g.titulo}</h3>
            <ul className="mt-1 grid gap-1">
              {g.rs.map((r, i) => <li key={i} data-recordatorio={r.que}><Linea r={r} /></li>)}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );
}
