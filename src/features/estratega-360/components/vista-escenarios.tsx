'use client';
/**
 * Escenarios y elección (spec 017, enmienda del 2026-11-24): cada opción probada en todos los escenarios del caso, con
 * sus dos pérdidas (equilibrio y caja) y su peor escenario; las marcas de los eslabones que quedarían bajo su piso; y
 * la recomendación según los pesos de quien decide. El sistema no elige. Se calcula en el navegador (un worker).
 * Los pesos y el tope se pueden poner en la URL: `?pesos=base:40,conservador:20&tope=500000`.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { Caso, CatalogoRangos, EnEscenarios, Preferencias } from '../types';
import { pesos as dinero } from '../lib/formato';

type Resultado = { clave: string; r?: EnEscenarios; error?: string };
type Escenario = EnEscenarios['tabla'][number]['porEscenario'][number];

/** Los tipos de choque en palabras. */
const CHOQUE: Record<string, string> = { 'sale-aliado': 'se va el aliado', 'pide-margen': 'pide más margen', 'paga-tarde': 'paga más tarde', 'pierde-cliente': 'se va el cliente más grande', 'sube-cac': 'sube el costo de adquisición' };

const leePesos = (txt: string | null): Record<string, string> => Object.fromEntries((txt ?? '').split(',').filter(Boolean).map((x) => x.split(':') as [string, string]));

/** Lo que se manda al cálculo: solo los pesos escritos (uno a medias lo rechaza el núcleo: no se adivina) y el tope. */
function pedidoDe(borrador: Record<string, string>, tope: string): Preferencias {
  const escritos = Object.entries(borrador).filter(([, v]) => v.trim() !== '');
  return {
    ...(escritos.length ? { pesos: Object.fromEntries(escritos.map(([k, v]) => [k, Number(v)])) } : {}),
    ...(tope.trim() !== '' ? { topeCaja: Number(tope) } : {}),
  };
}

function Celda({ x }: { x: Escenario }) {
  return (
    <td className="px-2 py-1 text-xs tabular-nums">
      <span className={x.enBanda === x.partes ? 'text-exito-texto' : ''}>{x.enBanda}/{x.partes} en banda</span>
      <br />equilibrio {x.perdidaEquilibrio.toFixed(3)} · caja −{dinero(x.perdidaCaja)}
    </td>
  );
}

function Formulario({ escenarios, inicial, topeInicial, calcula }: { escenarios: string[]; inicial: Record<string, string>; topeInicial: string; calcula: (p: Preferencias) => void }) {
  const [borrador, setBorrador] = useState(inicial);
  const [tope, setTope] = useState(topeInicial);
  const campo = 'mt-1 block rounded border border-border bg-background px-2 py-1 text-sm';
  return (
    <form className="flex flex-wrap items-end gap-3 rounded-xl bg-card p-3 ring-1 ring-border" onSubmit={(ev) => { ev.preventDefault(); calcula(pedidoDe(borrador, tope)); }}>
      {escenarios.map((e) => (
        <label key={e} className="text-xs">Peso de {e}
          <input className={`${campo} w-24`} inputMode="decimal" value={borrador[e] ?? ''} placeholder="—" data-prueba={`peso-${e}`} onChange={(ev) => setBorrador({ ...borrador, [e]: ev.target.value })} />
        </label>
      ))}
      <label className="text-xs">Tope de caja (pesos)
        <input className={`${campo} w-32`} inputMode="numeric" value={tope} placeholder="sin tope" data-prueba="tope" onChange={(ev) => setTope(ev.target.value)} />
      </label>
      <button type="submit" className="rounded-lg bg-primary px-3 py-1.5 text-sm text-primary-foreground" data-prueba="calcular">Calcular</button>
      <p className="w-full text-xs text-muted-foreground">Sin pesos, solo se recomienda una opción igual o mejor que las demás en todos los escenarios. Los pesos se normalizan; un escenario con peso 0 se muestra pero no cuenta.</p>
    </form>
  );
}

function Tabla({ r }: { r: EnEscenarios }) {
  const e = r.eleccion;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left" data-prueba="tabla-escenarios">
        <thead><tr className="text-xs text-muted-foreground"><th className="px-2">Opción</th>{r.escenarios.map((s) => <th key={s} className="px-2">{s}{e.pesos ? ` (${Math.round((e.pesos[s] ?? 0) * 100)} %)` : ''}</th>)}<th className="px-2">Peor escenario</th><th className="px-2">Por qué no se recomienda</th></tr></thead>
        <tbody>
          {e.opciones.map((o) => (
            <tr key={o.id} className={`border-t border-border align-top ${o.id === e.recomendada ? 'bg-exito-suave/40' : ''}`} data-prueba={`opcion-${o.id}`}>
              <td className="px-2 py-1 text-sm font-medium">{o.nombre}{o.esperadaEquilibrio !== null ? <span className="block text-xs font-normal text-muted-foreground">esperada {o.esperadaEquilibrio.toFixed(3)}</span> : null}</td>
              {o.porEscenario.map((x) => <Celda key={x.escenario} x={x} />)}
              <td className="px-2 py-1 text-xs" data-prueba="peor">{o.peor.escenario}</td>
              <td className="px-2 py-1 text-xs" data-prueba="marcas">{o.porQueNo.length ? o.porQueNo.join('; ') : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Resultado({ r }: { r: EnEscenarios }) {
  const rec = r.eleccion.recomendada;
  const nombre = rec ? r.tabla.find((o) => o.id === rec)?.nombre ?? rec : null;
  return (
    <div className="space-y-4" data-prueba="escenarios-estado" data-estado="listo">
      <div className="rounded-xl bg-muted/50 p-3 text-sm">
        <p data-prueba="recomendada" data-opcion={rec ?? 'ninguna'}><b>{nombre ? `Recomendada: ${nombre}` : 'Sin recomendación'}</b></p>
        <p data-prueba="porque">{r.eleccion.porque}</p>
        {r.frenteAHoy ? <p className="pt-1" data-prueba="frente-a-hoy">{r.frenteAHoy}</p> : null}
        {r.avisos.map((a) => <p key={a} className="pt-1 text-aviso-texto">{a}</p>)}
      </div>
      <Tabla r={r} />
      <section data-prueba="cadena">
        <h3 className="text-sm font-semibold">La cadena: piso y techo de cada eslabón fuera de la mesa, con la {rec ? 'recomendada' : 'primera opción'}</h3>
        <ul className="text-sm">{r.cadena.map((x) => <li key={x.eslabon}>{x.texto}</li>)}</ul>
      </section>
      <p className="text-xs text-muted-foreground">Búsqueda: {r.busqueda.corridas.toLocaleString('es-MX')} corridas del motor{r.busqueda.cortada ? ', cortada por presupuesto' : ''}.</p>
    </div>
  );
}

export function VistaEscenarios({ caso, rangos }: { caso: Caso; rangos: CatalogoRangos }) {
  const params = useSearchParams();
  const escenarios = Object.keys(caso.escenarios);
  const [inicial] = useState(() => { const u = leePesos(params.get('pesos')); return Object.fromEntries(escenarios.map((e) => [e, u[e] ?? ''])); });
  const [topeInicial] = useState(() => params.get('tope') ?? '');
  const [pedido, setPedido] = useState<Preferencias>(() => pedidoDe(inicial, topeInicial));
  const clave = JSON.stringify([caso.id, pedido]);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  useEffect(() => {
    const w = new Worker(new URL('../lib/escenarios.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (ev: MessageEvent<{ r?: EnEscenarios; error?: string }>) => setResultado({ clave, ...ev.data });
    w.postMessage({ caso, rangos, preferencias: pedido });
    return () => w.terminate();
  }, [clave, caso, rangos, pedido]);
  const listo = resultado?.clave === clave ? resultado : null;
  return (
    <section className="space-y-4" data-prueba="escenarios">
      <p className="max-w-3xl text-sm text-muted-foreground">
        Cada opción se prueba en todos los escenarios del caso, no solo en el base. La pérdida de equilibrio dice cuánto quedan las partes fuera
        de lo justo; la de caja, cuánta caja neta de deuda deja de tener el negocio frente a la mejor opción de ese escenario. Nunca se suman. El
        sistema recomienda; <b>la elección es de quien decide</b>, y se registra con su cita textual.
      </p>
      <ul className="space-y-1 text-sm" data-prueba="lista-escenarios">
        {escenarios.map((e) => <li key={e}><b>{e}</b>{caso.escenarios[e]!.choques.length ? `: ${caso.escenarios[e]!.choques.map((c) => `${CHOQUE[c.tipo] ?? c.tipo} en ${c.mes} (${c.motivo})`).join('; ')}` : ': demanda pareja, sin choques'}</li>)}
      </ul>
      <Formulario escenarios={escenarios} inicial={inicial} topeInicial={topeInicial} calcula={setPedido} />
      {!listo ? <p className="text-sm" data-prueba="escenarios-estado" data-estado="calculando">Calculando en tu navegador: con un caso grande tarda hasta medio minuto…</p>
        : listo.error ? <p className="rounded-lg bg-aviso-suave p-2 text-sm text-aviso-texto" data-prueba="escenarios-estado" data-estado="error">{listo.error}</p>
        : listo.r ? <Resultado r={listo.r} /> : null}
    </section>
  );
}
