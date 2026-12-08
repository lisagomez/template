/**
 * La vista del laboratorio del cerebro de anuncios (PRP-025, fase 7): el prototipo sobre la entrega de una clínica dental
 * sintética. Dinámica (se rehace al abrir y al elegir otra semana), propositiva (el semáforo y el orden salen del
 * catálogo) y accionable (se decide una por una, y lo aprobado vuelve como orden y, con la semana siguiente, como
 * seguimiento). Solo sintéticos: con datos reales manda D-1, y esta pantalla no existe para ellos (pregunta 6).
 * Arriba, la conversación de la capa; a la derecha, solo los recordatorios del cerebro (lo pidió el laboratorio).
 */
import Link from 'next/link';
import './ventana.css';
import { Fragment } from 'react';
import type { SemanaDeLaVista } from '../../../../tools/growth-nova/dist/laboratorio/vista-cerebro.js';
import { Cansancio } from './cansancio';
import { DeLaEntrega, Id } from './cifra';
import { Consultorio } from './consultorio';
import { Clinica } from './controles';
import { Conversacion } from './conversacion';
import { Ordenes } from './ordenes';
import { Propuestas } from './propuestas';
import { Recordatorios } from './recordatorios';

const RUTA = '/laboratorio-cerebro-anuncios';

export function VistaCerebro({ s }: { s: SemanaDeLaVista }) {
  return (
    <main className="mx-auto max-w-7xl px-4 pb-24 pt-6" data-prueba="vista-cerebro" data-semana={s.semana.n} data-presente={s.semana.presente}>
      <Conversacion />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0">
          <Encabezado s={s} />
          <Semanas s={s} />
          <Propuestas s={s} />
          <Ordenes s={s} />
          <Consultorio t={s.tablero} />
          <Cansancio t={s.tablero} s={s} />
          <Mensaje s={s} />
          <Rastro s={s} />
        </div>
        <Recordatorios s={s} />
      </div>
      <Origen s={s} />
    </main>
  );
}

/**
 * Los datos de la semana de donde sale todo lo que la página marca como de la entrega o como cifra. El recorrido comprueba
 * que cada texto de `DeLaEntrega` y cada par valor y texto de `C` estén aquí tal cual: un texto escrito a mano, o una cifra
 * que calcule la página, no está (P1 y P2 del revisor de la fase 8). Solo sintéticos, como toda la vista.
 */
function Origen({ s }: { s: SemanaDeLaVista }) {
  return <script type="application/json" data-prueba="origen" dangerouslySetInnerHTML={{ __html: JSON.stringify(s).replace(/</g, '\\u003c') }} />;
}

function Encabezado({ s }: { s: SemanaDeLaVista }) {
  const actuar = s.propuestas.propuestas.filter((p) => p.semaforo === 'actuar' && s.estados[p.huella]?.es === 'sin_decidir').map((p) => p.id);
  return (
    <header className="mb-4">
      <p className="text-xs uppercase tracking-widest text-muted-foreground">Cerebro de anuncios · laboratorio · solo clínicas sintéticas</p>
      <h1 className="text-2xl font-bold sm:text-3xl">Lo que hay que hacer con los anuncios de la clínica</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Clínica dental sintética <Id>{s.clinica.espacio}</Id> · semana del <Id>{s.semana.lunes}</Id>. Se rehízo al abrir la página: los
        lotes de la semana, la skill de propuestas con su supervisor y el tablero, desde las lecturas que la entrega cita por
        su huella. Nada se aplica en Meta desde aquí.
      </p>
      <p className="mt-2 text-sm" data-prueba="para-aprobar">
        {actuar.length ? <>Para aprobar esta semana, una por una: {actuar.map((id, i) => <Fragment key={id}>{i ? ', ' : ''}<Id>{id}</Id></Fragment>)}.</> : 'Esta semana no hay nada sin decidir para aprobar.'}
      </p>
      {s.semana.soloLectura && (
        <p className="mt-2 rounded-md bg-aviso-suave p-2 text-sm text-aviso-texto" data-prueba="solo-lectura">
          Es una semana anterior: se mira con lo que existía entonces, y no se decide. La clínica va en la semana del <Id>{s.semana.semanas.find((x) => x.n === s.semana.presente)?.lunes}</Id>.
        </p>
      )}
    </header>
  );
}

function Semanas({ s }: { s: SemanaDeLaVista }) {
  const siguiente = s.semana.semanas.find((x) => x.n === s.semana.presente + 1);
  return (
    <nav className="flex flex-wrap items-end justify-between gap-3 border-y border-border py-3" data-prueba="semanas">
      <div className="flex flex-wrap items-center gap-1 text-sm">
        <span className="mr-1 text-muted-foreground">Semana del</span>
        {s.semana.semanas.filter((x) => x.n <= s.semana.presente).map((x) => (
          <Link key={x.n} href={`${RUTA}?clinica=${s.clinica.semilla}&semana=${x.n}`} data-prueba={`semana-${x.n}`}
            className={`rounded px-2 py-0.5 ${x.n === s.semana.n ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}><Id>{x.lunes}</Id></Link>
        ))}
        {siguiente && (
          <Link href={`${RUTA}?clinica=${s.clinica.semilla}&semana=${siguiente.n}`} data-prueba="avanzar"
            className="ml-2 rounded-md border border-border px-3 py-1 font-medium hover:bg-muted">Avanzar una semana →</Link>
        )}
      </div>
      <Clinica semilla={s.clinica.semilla} primera={s.semana.semanas[0]?.n ?? s.semana.n} />
    </nav>
  );
}

function Mensaje({ s }: { s: SemanaDeLaVista }) {
  return (
    <section className="mt-10" data-prueba="mensaje">
      <h2 className="text-lg font-semibold">Lo que recibe la clínica</h2>
      <p className="text-sm text-muted-foreground">Va en el paquete; la agencia lo manda a mano por su canal. La respuesta aprueba una por una, nunca con un «Sí» a todo.</p>
      <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-lg border border-border bg-card p-3 text-sm"><DeLaEntrega>{s.mensaje}</DeLaEntrega></pre>
    </section>
  );
}

function Rastro({ s }: { s: SemanaDeLaVista }) {
  const e = s.propuestas;
  return (
    <section className="mt-10 text-sm" data-prueba="rastro">
      <h2 className="text-lg font-semibold">De dónde sale cada cifra</h2>
      <p className="text-muted-foreground">
        Del registro de entregas, como cualquier entrega de la skill: <code>verifica</code> la re-ejecuta y coincide. Las
        cifras del consultorio salen de las lecturas cuya huella cita la entrega; si una no coincide, la página no las enseña.
      </p>
      <dl className="mt-2 grid gap-1 sm:grid-cols-[10rem_1fr]">
        <dt className="text-muted-foreground">Entrega</dt><dd><Id>{s.entrega.id}</Id></dd>
        <dt className="text-muted-foreground">Huella del resultado</dt><dd><Id className="break-all">{s.entrega.huellaResultado}</Id></dd>
        <dt className="text-muted-foreground">Catálogo</dt><dd><Id>{e.catalogo.version}</Id> · <Id className="break-all">{e.catalogo.huella}</Id></dd>
        {Object.entries(e.lecturas).filter(([, h]) => h).map(([k, h]) => (
          <Fragment key={k}><dt className="text-muted-foreground">Lectura {k}</dt><dd><Id className="break-all">{h}</Id></dd></Fragment>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted-foreground"><DeLaEntrega>{e.alcance}</DeLaEntrega></p>
    </section>
  );
}
