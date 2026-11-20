'use client';
/** Dos casos lado a lado: la estrategia que el agente determinó para cada uno, con sus razones y su efecto sobre todas las partes. */
import { useState } from 'react';
import type { DatosLaboratorio, Estrategia } from '../types';
import { COLOR_BANDA, eq, millones, pct, sinFicticio } from '../lib/formato';

type RangoPalanca = Estrategia['propuesta']['palancas'][number]['rango'];

/** De dónde salió el rango en que se movió una palanca: un supuesto del motor no se presenta como mercado. */
function deDonde(r: RangoPalanca): string {
  if (r.origen === 'motor') return 'supuesto del motor, sin fuente de mercado';
  if (r.origen === 'caso') return `pactado en el caso: ${r.fuente}`;
  const tipo = r.origen === 'giro' ? 'mercado del giro' : 'política del laboratorio';
  return `${tipo}, catálogo ${r.version}${r.firmado ? '' : ', sin firmar'} (${r.fuente})`;
}

function resumenRangos(e: Estrategia): string {
  const { palancas, sinFuente, version, firmado } = e.rangos;
  if (sinFuente === palancas.length) return `Los rangos de las ${palancas.length} palancas son supuestos del motor: el catálogo del laboratorio todavía no fija ninguno para este giro.`;
  const catalogo = `catálogo ${version}${firmado ? '' : ' (sin firmar)'}`;
  return `${palancas.length - sinFuente} de ${palancas.length} palancas se movieron en rangos del ${catalogo}; ${sinFuente} siguen con el supuesto del motor.`;
}

function Columna({ e }: { e: Estrategia }) {
  return (
    <article className="space-y-3 rounded-xl bg-card p-4 ring-1 ring-border" data-prueba={`propuesta-${e.caso}`}>
      <h2 className="text-lg font-semibold">{e.nombre}</h2>
      <section>
        <h3 className="text-sm font-semibold">Cómo gana (modalidades, a tarifa contratada)</h3>
        <ul className="text-sm">{e.modalidades.map((m) => <li key={m.modalidad}><b>{m.modalidad}</b> {pct(m.participacion)} del IC: {m.comoSeValoriza}</li>)}</ul>
      </section>
      <section>
        <h3 className="text-sm font-semibold">Cómo cobra (relojes)</h3>
        <p className="text-sm">DSO {e.relojes.dsoPonderado.toFixed(0)} días · DIO {e.relojes.dio.toFixed(0)} · DPO {e.relojes.dpo} · ciclo de caja {e.relojes.ccc.toFixed(0)} días · anticipos {pct(e.relojes.anticiposSobreIc)} del IC</p>
        <ul className="text-xs text-muted-foreground">{e.relojes.pagadores.map((p) => <li key={p.pagador}>{p.nombre}: DSO {p.dsoDias.toFixed(0)} d, castigo {pct(p.castigoPct, 1)}, {pct(p.participacion)} del IC</li>)}</ul>
        <p className="text-xs text-muted-foreground">{e.relojes.queUsaComoIc}</p>
      </section>
      <section>
        <h3 className="text-sm font-semibold">Términos: {e.terminos.inicial.enBanda}/{e.terminos.inicial.partes} → {e.terminos.final.enBanda}/{e.terminos.final.partes} partes en banda · puente {millones(e.plan.inicial.puenteMaximo)} → {millones(e.plan.propuesta.puenteMaximo)}</h3>
        <p className="text-xs text-muted-foreground" data-prueba="rangos">{resumenRangos(e)}{e.rangos.avisos.map((a) => ` ${a}.`).join('')}</p>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          {e.propuesta.palancas.map((p) => (
            <li key={p.id}>
              <p><b>{p.palanca}</b>: {p.de} → {p.a}</p>
              <p className="text-muted-foreground">{p.porque}</p>
              <p className="text-xs text-muted-foreground" data-prueba="rango">Rango {p.rango.texto}: {deDonde(p.rango)}</p>
              <p className="flex flex-wrap gap-1 pt-1">{p.efecto.filter((x) => Math.abs(x.despues - x.antes) >= 0.01).map((x) => (
                <span key={x.parte} className={`rounded px-1.5 text-xs ${COLOR_BANDA[x.bandaDespues]}`}>{sinFicticio(x.nombre)} {eq(x.antes)}→{eq(x.despues)}</span>
              ))}</p>
            </li>
          ))}
        </ol>
      </section>
      {e.sensibilidadIva ? (
        <p className="rounded-lg bg-muted/50 p-2 text-sm" data-prueba="sensibilidad-iva">Si el contador confirma que el IVA de la intercompañía no se acredita, en {e.sensibilidadIva.anio}: EBITDA de las unidades {millones(e.sensibilidadIva.ebitdaUnidadesSin)} → {millones(e.sensibilidadIva.ebitdaUnidadesCon)}, FCO de la red {millones(e.sensibilidadIva.fcoRedSin)} → {millones(e.sensibilidadIva.fcoRedCon)}, partes en banda {e.sensibilidadIva.enBandaSin} → {e.sensibilidadIva.enBandaCon}.</p>
      ) : null}
      {e.limites.length ? (
        <section>
          <h3 className="text-sm font-semibold">Lo que los términos no resuelven</h3>
          <ul className="text-sm">{e.limites.map((l) => <li key={l.parte}><b>{sinFicticio(l.nombre)}</b> ({l.banda} {eq(l.equilibrio)}): {l.porque}</li>)}</ul>
        </section>
      ) : null}
      <section>
        <h3 className="text-sm font-semibold">NOVA: los tres nichos que más ingresan</h3>
        <ul className="text-sm">{e.nichos.slice().sort((a, b) => b.ingresos - a.ingresos).slice(0, 3).map((n) => (
          <li key={n.linea}>{n.nombre}: CAC cargado ${n.cacCargado.toLocaleString('es-MX')} · LTV/CAC {n.ltvCac?.toFixed(1) ?? '—'} · {n.canales.join(', ')}</li>
        ))}</ul>
      </section>
    </article>
  );
}

export function VistaPropuestas({ datos }: { datos: DatosLaboratorio }) {
  const [a, setA] = useState(datos.estrategias[1]!.caso);
  const [b, setB] = useState(datos.estrategias[2]!.caso);
  const elige = (v: string, set: (x: string) => void, k: string) => (
    <select className="rounded border border-border bg-card px-2 py-1 text-base" value={v} onChange={(x) => set(x.target.value)} data-prueba={k}>
      {datos.estrategias.map((e) => <option key={e.caso} value={e.caso}>{e.nombre}</option>)}
    </select>
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">{elige(a, setA, 'caso-a')}{elige(b, setB, 'caso-b')}</div>
      <p className="text-xs text-muted-foreground">Cada propuesta la determinó el agente sin modelo de lenguaje: reglas del método y corridas del motor. Una palanca se acepta solo si nadie que ya estaba fuera de banda queda peor.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <Columna e={datos.estrategias.find((x) => x.caso === a)!} />
        <Columna e={datos.estrategias.find((x) => x.caso === b)!} />
      </div>
    </div>
  );
}
