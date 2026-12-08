/**
 * Lo que hay que hacer: las propuestas de la entrega, en su orden (actuar, vigilar, esperar), cada una con su evidencia,
 * su efecto con rango, su seguridad, sus banderas y la regla que la refutaría. Todo texto sale de la entrega tal cual.
 * Solo lo que está para aprobar, sin decidir y en la semana presente, trae los botones.
 */
import { textoDeEstado } from '../../../../tools/growth-nova/dist/anuncios/decisiones.js';
import type { Propuesta } from '../../../../tools/growth-nova/dist/cerebro/salida.js';
import type { SemanaDeLaVista } from '../../../../tools/growth-nova/dist/laboratorio/vista-cerebro.js';
import { DeLaEntrega, Id, Insignia, SEMAFORO, TIPOS } from './cifra';
import { Decide } from './decide';

export function Propuestas({ s }: { s: SemanaDeLaVista }) {
  const { propuestas, noEvaluados } = s.propuestas;
  return (
    <section className="mt-8" data-prueba="propuestas">
      <h2 className="text-lg font-semibold">Lo que hay que hacer</h2>
      <p className="text-sm text-muted-foreground">
        En orden: actuar (alcanzó su regla medida y se aprueba), vigilar y esperar. Se decide una por una, nunca todas
        juntas, con el escrito de la clínica que cita el id de la propuesta.
      </p>
      <ul className="mt-3 grid gap-3">
        {propuestas.map((p) => <Tarjeta key={p.huella} p={p} s={s} />)}
      </ul>
      {noEvaluados.length > 0 && (
        <details className="mt-3 text-sm text-muted-foreground">
          <summary>Lo que no se evaluó esta semana, y por qué</summary>
          <ul className="mt-1 list-disc pl-5">
            {noEvaluados.map((x) => <li key={x.tipo}><Id>{x.tipo}</Id>: <DeLaEntrega>{x.motivo}</DeLaEntrega></li>)}
          </ul>
        </details>
      )}
    </section>
  );
}

function Tarjeta({ p, s }: { p: Propuesta; s: SemanaDeLaVista }) {
  const estado = s.estados[p.huella];
  const decidible = p.semaforo === 'actuar' && estado?.es === 'sin_decidir' && !s.semana.soloLectura;
  const nombre = s.nombres[p.objeto.id];
  return (
    <li id={`propuesta-${p.id}`} className="scroll-mt-4 rounded-lg border border-border bg-card p-4" data-prueba={`propuesta-${p.id}`} data-semaforo={p.semaforo} data-tipo={p.tipo} data-objeto={p.objeto.id}>
      <div className="flex flex-wrap items-center gap-2">
        <Insignia clase={SEMAFORO[p.semaforo].clase}>{SEMAFORO[p.semaforo].nombre}</Insignia>
        <Id>{p.id}</Id>
        <span className="font-semibold">{TIPOS[p.tipo] ?? p.tipo}</span>
        <span className="text-sm text-muted-foreground">{nombre ?? p.objeto.nivel} <Id>{p.objeto.id}</Id></span>
        {estado && <span className="ml-auto text-xs text-muted-foreground" data-prueba={`estado-${p.id}`}><Id>{textoDeEstado(estado)}</Id></span>}
      </div>
      <p className="mt-2"><DeLaEntrega>{p.accion}</DeLaEntrega></p>
      <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[10rem_1fr]">
        <dt className="text-muted-foreground">Por qué</dt><dd><DeLaEntrega>{p.motivo}</DeLaEntrega></dd>
        {p.efecto && <><dt className="text-muted-foreground">Qué se espera</dt><dd><DeLaEntrega>{p.efecto.texto}</DeLaEntrega></dd></>}
        {p.seguridad && <><dt className="text-muted-foreground">Qué tan seguro</dt><dd><DeLaEntrega>{p.seguridad.texto}</DeLaEntrega></dd></>}
        {p.refutacion && <><dt className="text-muted-foreground">La refutaría</dt><dd><DeLaEntrega>{p.refutacion.texto}</DeLaEntrega></dd></>}
        {p.espera && <><dt className="text-muted-foreground">Por qué espera</dt><dd><DeLaEntrega>{p.espera}</DeLaEntrega></dd></>}
      </dl>
      {p.banderas.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-1">
          {p.banderas.map((b) => <Insignia key={b} clase="bg-info-suave text-info-texto"><Id className="font-sans">{b.replaceAll('_', ' ')}</Id></Insignia>)}
        </p>
      )}
      {decidible && (
        <Decide semilla={s.clinica.semilla} semana={s.semana.n} propuesta={p.huella} id={p.id} persona={s.personas.clinica}
          acciones={['aprueba', 'rechaza']} motivos={s.motivos} confirma={s.personas.laboratorio} />
      )}
    </li>
  );
}
