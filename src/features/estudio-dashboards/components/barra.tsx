'use client';
/**
 * La barra de instrucciones: una frase, ejemplos de un clic y, ANTES de aplicar, «lo que entendí» (tipo, métrica,
 * dimensión, filtros, periodo, lo que toca). La persona aplica, descarta o corrige con otra frase. Una alerta pide
 * confirmación con nombre y no se envía a ningún canal; una pregunta sin métrica lo dice y ofrece proponerla.
 * Si lo entendido está mal, la persona lo corrige con un código de razón de una lista (spec 022): sale una cápsula
 * candidata que el Supervisor juzga en el momento, con su radio de impacto. Nada cambia la conducta del agente todavía.
 */
import { useState } from 'react';
import type { MetricaListada, PedidoCorreccion, RazonEstudio, RespuestaCorreccion, RespuestaInstruccion } from '../types';
import { etiqueta } from '../services/formato';
import e from './estudio.module.css';

const EJEMPLOS = [
  'Muéstrame margen por región en 2026, sin mayoreo, y resalta las tiendas debajo del 23 %',
  'ahora por mes y compáralo con 2025',
  '¿por qué estas bajaron?',
  '¿Cómo se calcula el ticket promedio?',
  'Avísame si Mérida cae más de 5 % semanal',
  '¿Cuál es el NPS por tienda?',
];

interface Props {
  readonly ocupado: string | null;
  readonly agente: string | null;
  readonly respuesta: RespuestaInstruccion | null;
  readonly error: string | null;
  readonly onInstruccion: (texto: string) => void;
  readonly onAplicar: () => void;
  readonly onDescartar: () => void;
  readonly onConfirmaAlerta: (por: string) => void;
  readonly catalogo: readonly MetricaListada[];
  readonly correccion: RespuestaCorreccion | null;
  readonly onCorregir: (k: PedidoCorreccion) => void;
}

const RAZONES: Record<RazonEstudio, string> = {
  metrica_equivocada: 'Usó otra métrica',
  dimension_equivocada: 'Agrupó por otra cosa',
  filtro_equivocado: 'Filtró otra cosa',
  periodo_equivocado: 'Tomó otro periodo',
  comparacion_equivocada: 'Comparó contra otra cosa',
  tipo_equivocado: 'Hizo otra cosa (crear, explicar, alertar…)',
};

function Corregir({ metricas, catalogo, onCorregir, ocupado }: { metricas: readonly string[] } & Pick<Props, 'catalogo' | 'onCorregir' | 'ocupado'>) {
  const [abierto, setAbierto] = useState(false);
  const [razon, setRazon] = useState<RazonEstudio>('metrica_equivocada');
  const [de, setDe] = useState(metricas[0] ?? '');
  const [a, setA] = useState('');
  const [termino, setTermino] = useState('');
  if (!abierto) return <button type="button" className={e.boton} onClick={() => setAbierto(true)}>No es lo que pedí: corregir</button>;
  const esMetrica = razon === 'metrica_equivocada';
  return (
    <form className={e.acciones} aria-label="Corregir lo que entendí" onSubmit={(ev) => { ev.preventDefault(); onCorregir({ razon, ...(esMetrica ? { de, a, ...(termino.trim() ? { termino: termino.trim() } : {}) } : {}) }); }}>
      <label className={e.pie} htmlFor="razon">Qué salió mal</label>
      <select id="razon" className={e.selector} value={razon} onChange={(ev) => setRazon(ev.target.value as RazonEstudio)}>
        {(Object.entries(RAZONES) as [RazonEstudio, string][]).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
      </select>
      {esMetrica && metricas.length > 1 && <>
        <label className={e.pie} htmlFor="corrige-de">en lugar de</label>
        <select id="corrige-de" className={e.selector} value={de} onChange={(ev) => setDe(ev.target.value)}>{metricas.map((m) => <option key={m} value={m}>{etiqueta(catalogo, m)}</option>)}</select>
      </>}
      {esMetrica && <>
        <label className={e.pie} htmlFor="corrige-a">quería</label>
        <select id="corrige-a" className={e.selector} value={a} onChange={(ev) => setA(ev.target.value)}>
          <option value="">elige la métrica</option>
          {catalogo.filter((m) => m.nombre !== de).map((m) => <option key={m.nombre} value={m.nombre}>{m.etiqueta}</option>)}
        </select>
        <label className={e.pie} htmlFor="corrige-termino">la palabra que usé</label>
        <input id="corrige-termino" className={e.selector} value={termino} maxLength={60} onChange={(ev) => setTermino(ev.target.value)} placeholder="se toma de tu instrucción" />
      </>}
      <button type="submit" className={e.botonPrimario} disabled={!!ocupado || (esMetrica && !a)}>Registrar la corrección</button>
    </form>
  );
}

function Correccion({ c }: { c: RespuestaCorreccion }) {
  const radio = c.gates.find((g) => g.regla === 'radio_impacto');
  const fallos = c.gates.filter((g) => g.estado !== 'paso');
  const desenlace = c.rechazo ? `No sigue: ${c.rechazo}`
    : c.veredicto === 'aprobado' ? 'El Supervisor la deja pasar: espera a una persona. Aprobar y activar llegan en la fase 3.'
      : `El Supervisor no la deja pasar${c.estado === 'escalada' ? ' y la escala' : ''}.`;
  return (
    <section className={e.aviso} aria-label="Corrección registrada">
      <p>Cápsula <code>{c.capsula.id}</code> · {c.capsula.gene ?? 'sin gene que la cubra'}{c.capsula.entidad ? ` · ${c.capsula.entidad}` : ''}{c.capsula.activable ? '' : ' · no activable'}</p>
      <p>{desenlace}</p>
      {radio && <p>Radio de impacto: {radio.evidencia}</p>}
      {fallos.length > 0 && <ul className={e.pie}>{fallos.map((g) => <li key={g.regla}>{g.regla}: {g.evidencia}</li>)}</ul>}
    </section>
  );
}

function Entendi({ r, onAplicar, onDescartar, onConfirmaAlerta, ocupado, catalogo, correccion, onCorregir }: { r: RespuestaInstruccion } & Pick<Props, 'onAplicar' | 'onDescartar' | 'onConfirmaAlerta' | 'ocupado' | 'catalogo' | 'correccion' | 'onCorregir'>) {
  const [por, setPor] = useState('');
  const fichas = r.vuelta.entendi.split(' · ').filter(Boolean);
  return (
    <section className={e.entendi} aria-label="Lo que entendí">
      <h2>Lo que entendí</h2>
      <div className={e.fichas}>{fichas.map((f) => <span key={f} className={e.ficha}>{f}</span>)}</div>
      <p className={e.respuesta}>{r.vuelta.texto}</p>
      {r.vuelta.error && <p className={e.error}>{r.vuelta.error}</p>}
      {r.propuesta && <p className={e.aviso}>Vista previa sin aplicar: {r.propuesta.tocados.length ? `cambia ${r.propuesta.tocados.join(', ')}` : 'cambia lo global'}{r.propuesta.globales.length ? ` (${r.propuesta.globales.join(', ')})` : ''}. Lo demás queda igual.</p>}
      {r.alerta && (
        <form className={e.acciones} onSubmit={(ev) => { ev.preventDefault(); if (por.trim()) onConfirmaAlerta(por.trim()); }}>
          <label className={e.pie} htmlFor="confirma-alerta">Confirmo como</label>
          <input id="confirma-alerta" className={e.selector} value={por} onChange={(ev) => setPor(ev.target.value)} placeholder="tu nombre o rol" />
          <button type="submit" className={e.botonPrimario} disabled={!por.trim() || !!ocupado}>Registrar la alerta (no se envía)</button>
        </form>
      )}
      {r.propuestaMetrica && <p className={e.aviso}>Propuesta: {r.propuestaMetrica.motivo} {r.propuestaMetrica.siguientePaso}</p>}
      <div className={e.acciones}>
        {r.propuesta && <button type="button" className={e.botonPrimario} onClick={onAplicar} disabled={!!ocupado}>Aplicar como versión nueva</button>}
        <button type="button" className={e.boton} onClick={onDescartar}>{r.propuesta ? 'Descartar' : 'Cerrar'}</button>
        {r.vuelta.huella && !correccion && <Corregir metricas={r.vuelta.plan?.entendi.metricas ?? []} catalogo={catalogo} onCorregir={onCorregir} ocupado={ocupado} />}
        <span className={e.pie}>{r.vuelta.modelo} · {r.vuelta.versionPrompt} · {(r.vuelta.ms.total / 1000).toFixed(1)} s · {r.vuelta.costoUsd === null ? 'costo sin reportar' : `US$${r.vuelta.costoUsd.toFixed(5)}`}{r.vuelta.intentos > 1 ? ` · ${r.vuelta.intentos} intentos` : ''}</span>
      </div>
      {correccion && <Correccion c={correccion} />}
    </section>
  );
}

export function Barra(p: Props) {
  const [texto, setTexto] = useState('');
  const envia = (t: string) => { if (t.trim() && !p.ocupado) p.onInstruccion(t.trim()); };
  return (
    <div className={e.barra}>
      <form className={e.filaBarra} onSubmit={(ev) => { ev.preventDefault(); envia(texto); }}>
        <label htmlFor="instruccion" className={e.oculto}>Instrucción para el agente</label>
        <textarea id="instruccion" rows={1} value={texto} onChange={(ev) => setTexto(ev.target.value)} placeholder="Pídele un cambio al tablero: «retención por origen solo en el Sureste»"
          onKeyDown={(ev) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); envia(texto); } }} />
        <button type="submit" className={e.botonPrimario} disabled={!!p.ocupado || !p.agente}>Regenerar</button>
      </form>
      <div className={e.chips} aria-label="Ejemplos">{EJEMPLOS.map((x) => <button key={x} type="button" className={e.chip} onClick={() => { setTexto(x); envia(x); }} disabled={!!p.ocupado || !p.agente}>{x}</button>)}</div>
      <div className={e.estado} aria-live="polite">{p.ocupado ?? (p.agente ? `Agente: ${p.agente}` : 'Agente apagado: falta la llave del modelo en el servidor (el tablero, los clics y las versiones siguen)')}</div>
      {p.error && <p className={e.error} role="alert">{p.error}</p>}
      {p.respuesta && <Entendi r={p.respuesta} onAplicar={p.onAplicar} onDescartar={p.onDescartar} onConfirmaAlerta={p.onConfirmaAlerta} ocupado={p.ocupado} catalogo={p.catalogo} correccion={p.correccion} onCorregir={p.onCorregir} />}
    </div>
  );
}
