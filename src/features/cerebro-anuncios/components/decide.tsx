'use client';
/**
 * Decidir una propuesta (o anular su orden), una por una: el botón muestra primero el seco de `anuncios-decide`, con el
 * escrito de la clínica sintética, que se puede corregir; y solo «Confirmar» lo registra, a nombre del laboratorio. Un
 * escrito que no cita el id, un rechazo sin motivo o una propuesta superada no pasan, y la página dice por qué.
 */
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { aplicaEnLaVista, secoDeLaVista, type ResultadoDeLaVista } from '../services/acciones';

type Accion = 'aprueba' | 'rechaza' | 'anula';
const BOTON: Record<Accion, string> = { aprueba: 'Aprobar', rechaza: 'Rechazar', anula: 'Anular la orden' };
const ESCRITO: Record<Accion, (id: string) => string> = {
  aprueba: (id) => `Apruebo ${id}.`,
  rechaza: (id) => `Rechazo ${id}: preferimos esperar.`,
  anula: (id) => `Anulo la orden de ${id}: cambio de plan.`,
};
/** El motivo con que abre el escrito de ejemplo; se elige otro de la lista cerrada del contrato. */
const MOTIVO_INICIAL = { rechaza: 'prefiere_esperar', anula: 'cambio_de_plan' } as const;

interface Props {
  readonly semilla: number;
  readonly semana: number;
  readonly propuesta: string;
  readonly id: string;
  readonly persona: string;
  readonly acciones: readonly Accion[];
  readonly motivos: Readonly<Record<'rechaza' | 'anula', readonly string[]>>;
  readonly confirma: string;
}

export function Decide({ semilla, semana, propuesta, id, persona, acciones, motivos, confirma }: Props) {
  const router = useRouter();
  const [accion, setAccion] = useState<Accion | null>(null);
  const [escrito, setEscrito] = useState('');
  const [motivo, setMotivo] = useState<string>('');
  const [seco, setSeco] = useState<ResultadoDeLaVista | null>(null);
  const [hecho, setHecho] = useState<ResultadoDeLaVista | null>(null);
  const [ocupado, empieza] = useTransition();

  const pedido = (a: Accion, e: string, m: string) => ({ semilla, semana, propuesta, accion: a, motivo: a === 'aprueba' ? null : m, escrito: e, persona });
  const verSeco = (a: Accion, e: string, m: string) => empieza(async () => { setHecho(null); setSeco(await secoDeLaVista(pedido(a, e, m))); });
  const abre = (a: Accion) => {
    const m = a === 'aprueba' ? '' : motivos[a].includes(MOTIVO_INICIAL[a]) ? MOTIVO_INICIAL[a] : (motivos[a][0] ?? '');
    setAccion(a); setEscrito(ESCRITO[a](id)); setMotivo(m); verSeco(a, ESCRITO[a](id), m);
  };
  const confirmar = () => empieza(async () => {
    const r = await aplicaEnLaVista(pedido(accion!, escrito, motivo));
    setHecho(r);
    if (r.ok) { setSeco(null); router.refresh(); }
  });

  return (
    <div className="mt-3" data-prueba={`decide-${id}`}>
      <div className="flex flex-wrap gap-2">
        {acciones.map((a) => (
          <button key={a} type="button" disabled={ocupado} onClick={() => abre(a)} data-prueba={`${a}-${id}`}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium ${accion === a ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-muted'}`}>
            {BOTON[a]}
          </button>
        ))}
      </div>
      {accion && (
        <div className="mt-3 rounded-md border border-border bg-muted/40 p-3">
          <label className="block text-xs font-medium text-muted-foreground" htmlFor={`escrito-${id}`}>El escrito de la clínica (se guarda su huella, nunca el texto)</label>
          <textarea id={`escrito-${id}`} data-prueba={`escrito-${id}`} value={escrito} onChange={(e) => setEscrito(e.target.value)} rows={2}
            className="mt-1 w-full rounded-md border border-input bg-background px-2 py-1 text-base" />
          {accion !== 'aprueba' && (
            <select value={motivo} onChange={(e) => setMotivo(e.target.value)} data-prueba={`motivo-${id}`} className="mt-2 rounded-md border border-input bg-background px-2 py-1 text-base">
              {motivos[accion].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" disabled={ocupado} onClick={() => verSeco(accion, escrito, motivo)} className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted">Ver el seco otra vez</button>
            <button type="button" disabled={ocupado || !seco?.ok} onClick={confirmar} data-prueba={`confirmar-${id}`}
              className="rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-50">
              Confirmar, como {confirma}
            </button>
          </div>
          {seco && <Salida r={seco} prueba={`seco-${id}`} />}
          {seco?.ok && <p className="mt-1 text-xs text-muted-foreground">Es el mismo seco que el CLI. En la vista, la orden queda en el almacén de sintéticos; el CLI además la escribe en la carpeta del workspace.</p>}
          {hecho && <Salida r={hecho} prueba={`hecho-${id}`} />}
        </div>
      )}
    </div>
  );
}

function Salida({ r, prueba }: { r: ResultadoDeLaVista; prueba: string }) {
  return (
    <pre data-prueba={prueba} data-origen="entrega"
      className={`mt-2 overflow-x-auto whitespace-pre-wrap rounded-md p-2 font-mono text-xs ${r.ok ? 'bg-background' : 'bg-peligro-suave text-peligro-texto'}`}>
      {r.ok ? r.texto : `No se registra (${r.codigo}): ${r.texto}`}
    </pre>
  );
}
