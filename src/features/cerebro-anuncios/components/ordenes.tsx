/**
 * Lo aprobado: cada orden en modo manual, con sus pasos para el Administrador de anuncios (o la agenda de la clínica),
 * su regla, y su seguimiento en la entrega de esta semana: si se ve aplicada, leído del export, y qué dio frente a su
 * regla. Todo seguimiento dice «antes y después, no causa». Lo que la clínica hace en Meta se simula aquí, a mano.
 */
import type { OrdenDeLaVista, SemanaDeLaVista } from '../../../../tools/growth-nova/dist/laboratorio/vista-cerebro.js';
import type { Seguimiento } from '../../../../tools/growth-nova/dist/cerebro/salida.js';
import { DeLaEntrega, Id, Insignia, TIPOS } from './cifra';
import { SimulaAplicada } from './controles';
import { Decide } from './decide';

const ESTADO: Record<OrdenDeLaVista['estado'], { nombre: string; clase: string }> = {
  vigente: { nombre: 'Vigente', clase: 'bg-exito-suave text-exito-texto' },
  anulada: { nombre: 'Anulada', clase: 'bg-muted text-muted-foreground' },
  vencida: { nombre: 'Vencida con su lote', clase: 'bg-muted text-muted-foreground' },
  vaciada: { nombre: 'Vaciada con su lote', clase: 'bg-muted text-muted-foreground' },
};
const DONDE: Record<NonNullable<OrdenDeLaVista['donde']>, string> = {
  administrador_de_anuncios: 'En el Administrador de anuncios de Meta, a mano',
  agenda_de_la_clinica: 'En la agenda de la clínica, a mano',
  export: 'En el export siguiente',
};
const APLICADA: Record<Seguimiento['aplicada'], { nombre: string; clase: string }> = {
  si: { nombre: 'Se ve aplicada en el export', clase: 'bg-exito-suave text-exito-texto' },
  no: { nombre: 'No se ve aplicada en el export', clase: 'bg-peligro-suave text-peligro-texto' },
  no_se_puede_saber: { nombre: 'No se puede saber con este export', clase: 'bg-muted text-muted-foreground' },
  todavia_no: { nombre: 'Todavía no se puede ver', clase: 'bg-muted text-muted-foreground' },
};
const RESULTADO: Record<Seguimiento['resultado'], { nombre: string; clase: string }> = {
  se_sostiene: { nombre: 'La regla se sostiene', clase: 'bg-exito-suave text-exito-texto' },
  refutada: { nombre: 'Refutada', clase: 'bg-peligro-suave text-peligro-texto' },
  no_concluyente: { nombre: 'No concluyente', clase: 'bg-aviso-suave text-aviso-texto' },
  pendiente: { nombre: 'Pendiente: se revisa con el export de su semana', clase: 'bg-muted text-muted-foreground' },
  no_se_puede_saber: { nombre: 'No se puede saber', clase: 'bg-muted text-muted-foreground' },
};

export function Ordenes({ s }: { s: SemanaDeLaVista }) {
  return (
    <section className="mt-8" data-prueba="ordenes">
      <h2 className="text-lg font-semibold">Lo aprobado: las órdenes y su seguimiento</h2>
      {s.ordenes.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay órdenes. Lo que se aprueba sale como una orden en modo manual, y con la semana siguiente, su seguimiento.</p>
      ) : (
        <ul className="mt-3 grid gap-3">{s.ordenes.map((o) => <Orden key={o.orden} o={o} s={s} />)}</ul>
      )}
    </section>
  );
}

function Orden({ o, s }: { o: OrdenDeLaVista; s: SemanaDeLaVista }) {
  const vigente = o.estado === 'vigente' && !s.semana.soloLectura;
  return (
    <li className="rounded-lg border border-border bg-card p-4" data-prueba={`orden-${o.id ?? o.orden}`} data-estado={o.estado}>
      <div className="flex flex-wrap items-center gap-2">
        <Insignia clase={ESTADO[o.estado].clase}>{ESTADO[o.estado].nombre}</Insignia>
        <Id>{o.orden}</Id>
        <span className="font-semibold">{TIPOS[o.tipo] ?? o.tipo}</span>
        <span className="text-sm text-muted-foreground">de la propuesta <Id>{o.id ?? '?'}</Id>{o.objeto && <> sobre {s.nombres[o.objeto] ?? ''} <Id>{o.objeto}</Id></>}</span>
        {o.rf77 && <Insignia clase="bg-aviso-suave text-aviso-texto"><Id className="font-sans">RF-77</Id>: sube un presupuesto, espera a una persona</Insignia>}
      </div>
      {o.donde && <p className="mt-2 text-sm text-muted-foreground">{DONDE[o.donde]}. Nada se aplica en Meta desde aquí.</p>}
      <ol className="mt-1 list-decimal pl-5 text-sm">{o.pasos.map((x, i) => <li key={i}><DeLaEntrega>{x}</DeLaEntrega></li>)}</ol>
      {o.regla && <p className="mt-2 text-sm"><span className="text-muted-foreground">La regla, fijada al aprobar: </span><DeLaEntrega>{o.regla}</DeLaEntrega></p>}
      <p className="mt-2 text-sm" data-prueba={`simulada-${o.orden}`}>
        {o.simulada ? <>La clínica sintética la aplicó en Meta desde el <Id>{o.simulada}</Id> (simulado).</>
          : o.seSimula ? 'La clínica todavía no la aplica.' : 'El export de Meta no muestra esta orden: no se simula.'}
      </p>
      {vigente && !o.simulada && o.seSimula && <SimulaAplicada semilla={s.clinica.semilla} orden={o.orden} />}
      <SuSeguimiento x={o.seguimiento} orden={o.orden} />
      {vigente && o.id && (
        <Decide semilla={s.clinica.semilla} semana={s.semana.n} propuesta={o.propuesta} id={o.id} persona={s.personas.clinica}
          acciones={['anula']} motivos={s.motivos} confirma={s.personas.laboratorio} />
      )}
    </li>
  );
}

function SuSeguimiento({ x, orden }: { x: Seguimiento | null; orden: string }) {
  if (!x) return <p className="mt-2 text-sm text-muted-foreground" data-prueba={`seguimiento-${orden}`}>Sin seguimiento esta semana: la orden no está abierta.</p>;
  return (
    <div className="mt-3 rounded-md border border-border p-3 text-sm" data-prueba={`seguimiento-${orden}`} data-aplicada={x.aplicada} data-resultado={x.resultado}>
      <p className="flex flex-wrap gap-2">
        <Insignia clase={APLICADA[x.aplicada].clase}>{APLICADA[x.aplicada].nombre}</Insignia>
        <Insignia clase={RESULTADO[x.resultado].clase}>{RESULTADO[x.resultado].nombre}</Insignia>
      </p>
      <p className="mt-2"><DeLaEntrega>{x.comoSeSabe}</DeLaEntrega></p>
      <p className="mt-1"><DeLaEntrega>{x.texto}</DeLaEntrega></p>
      <p className="mt-1 text-xs text-muted-foreground" data-prueba="antes-y-despues"><DeLaEntrega>{x.alcance}</DeLaEntrega></p>
    </div>
  );
}
