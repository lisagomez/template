/**
 * Cómo va el consultorio, dónde se pierden los pacientes, qué campaña los trae y si llegaron por el anuncio: las
 * secciones del prototipo que el registro agregado permite (pregunta 1). Cada cifra sale del tablero, que la herramienta
 * arma desde las lecturas que la entrega cita por su huella; aquí no se escribe ni se calcula ninguna.
 */
import type { Tablero } from '../../../../tools/growth-nova/dist/laboratorio/tablero-cerebro.js';
import { C, DeLaEntrega, Id } from './cifra';

const th = 'py-1 pr-3 font-medium';
const td = 'py-1 pr-3 text-right';

export function Consultorio({ t }: { t: Tablero }) {
  return (
    <>
      <Numeros t={t} />
      <Embudo t={t} />
      <Campanas t={t} />
      <Atribucion t={t} />
    </>
  );
}

function Numeros({ t }: { t: Tablero }) {
  return (
    <section className="mt-10" data-prueba="consultorio">
      <h2 className="text-lg font-semibold">Cómo va el consultorio</h2>
      <p className="text-sm text-muted-foreground">
        Las últimas <C c={t.ventana.semanas} k="ventana.semanas" /> semanas (de la del <Id>{t.ventana.desde}</Id> a la del <Id>{t.ventana.hasta}</Id>)
        {t.anterior ? <> contra las anteriores (de la del <Id>{t.anterior.desde}</Id> a la del <Id>{t.anterior.hasta}</Id>).</> : ', sin semanas anteriores completas con qué comparar.'}
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {t.numeros.map((x, i) => (
          <div key={x.clave} className="rounded-lg border border-border bg-card p-4" data-prueba={`numero-${x.clave}`}>
            <p className="text-sm text-muted-foreground">{x.nombre}</p>
            <p className="mt-1 text-2xl font-bold"><C c={x.actual} k={`numeros.${i}.actual`} /></p>
            <p className="text-sm">{x.cambio ? <C c={x.cambio} k={`numeros.${i}.cambio`} /> : 'sin comparación'}{x.anterior && <span className="text-muted-foreground"> · antes <C c={x.anterior} k={`numeros.${i}.anterior`} /></span>}</p>
            <p className="mt-1 text-xs text-muted-foreground"><DeLaEntrega>{x.nota}</DeLaEntrega></p>
          </div>
        ))}
      </div>
      {t.equilibrio && (
        <p className={`mt-3 rounded-md p-3 text-sm ${t.equilibrio.tipo === 'no-se-paga' ? 'bg-peligro-suave text-peligro-texto' : 'bg-muted'}`} data-prueba="equilibrio">
          <span className="font-semibold">El equilibrio, en todo el periodo cargado: </span><DeLaEntrega>{t.equilibrio.texto}</DeLaEntrega>
        </p>
      )}
      {t.alcanceClinica && <p className="mt-2 text-xs text-muted-foreground"><DeLaEntrega>{t.alcanceClinica}</DeLaEntrega></p>}
    </section>
  );
}

function Embudo({ t }: { t: Tablero }) {
  const tope = t.embudo[0]?.valor?.valor ?? 0;
  return (
    <section className="mt-10" data-prueba="embudo">
      <h2 className="text-lg font-semibold">Dónde se pierden los pacientes</h2>
      <p className="text-sm text-muted-foreground">Del clic al sillón, en la misma ventana. Las personas que hacen clic las estima Meta; lo demás lo cuenta la clínica, en agregado y sin un solo paciente.</p>
      <ul className="mt-3 grid gap-2">
        {t.embudo.map((x, i) => (
          <li key={x.etapa} className="grid items-center gap-2 text-sm sm:grid-cols-[18rem_1fr]">
            <span>{x.etapa} <span className="text-xs text-muted-foreground">({x.fuente})</span></span>
            <span className="flex items-center gap-2">
              <span className="h-3 rounded-sm bg-primary" style={{ width: `${tope && x.valor ? Math.max(1, (x.valor.valor / tope) * 100) : 0}%` }} />
              <C c={x.valor} k={`embudo.${i}.valor`} className="font-semibold" />
              {x.sobreLaAnterior && <span className="text-muted-foreground">· <C c={x.sobreLaAnterior} k={`embudo.${i}.sobreLaAnterior`} /> de la etapa anterior</span>}
            </span>
          </li>
        ))}
      </ul>
      {t.meta && (
        <p className="mt-2 text-sm">Meta de asistencia de la clínica: <C c={t.meta.asistencia} k="meta.asistencia" />, por escrito (<DeLaEntrega>{t.meta.base}</DeLaEntrega>). Esa fuga no la arregla un anuncio mejor sino el seguimiento de la agenda.</p>
      )}
    </section>
  );
}

function Campanas({ t }: { t: Tablero }) {
  return (
    <section className="mt-10" data-prueba="campanas">
      <h2 className="text-lg font-semibold">Qué tratamiento trae pacientes más baratos y más rentables</h2>
      <div className="overflow-x-auto">
        <table className="mt-2 w-full text-left text-sm tabular-nums">
          <thead><tr className="text-muted-foreground">
            <th className={th}>Campaña</th><th className={th}>Gasto</th><th className={th}>Contactos</th><th className={th}>Citas</th><th className={th}>Costo por cita</th>
            <th className={th}>Llegaron</th><th className={th}>Pacientes nuevos</th><th className={th}>Costo por paciente</th><th className={th}>Ingreso por cada peso</th><th className={th}>Dijeron que por el anuncio</th>
          </tr></thead>
          <tbody>
            {t.campanas.map((c, i) => (
              <tr key={c.campana} className="border-t border-border">
                <td className="py-1 pr-3">{c.nombre} <Id className="block">{c.campana}</Id></td>
                {(['gasto', 'contactos', 'citas', 'costoPorCita', 'asistencia', 'pacientes', 'costoPorPaciente', 'ingresoPorPeso', 'dijeronAnuncio'] as const).map((k) => (
                  <td key={k} className={td}><C c={c[k]} k={`campanas.${i}.${k}`} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">El ingreso por cada peso es ingreso, no ganancia: con el margen de cada tratamiento, la más barata puede no pagarse.</p>
    </section>
  );
}

function Atribucion({ t }: { t: Tablero }) {
  if (!t.atribucion) return null;
  const a = t.atribucion;
  return (
    <section className="mt-10" data-prueba="atribucion">
      <h2 className="text-lg font-semibold">¿Los pacientes llegaron por el anuncio?</h2>
      <p className="text-sm">
        De los que llegaron por una campaña en la ventana, <C c={a.parte} k="atribucion.parte" className="font-semibold" /> dijeron en recepción que por el anuncio
        {a.intervalo && <> (<DeLaEntrega>{a.intervalo}</DeLaEntrega>)</>}. Es una aproximación: lo riguroso es un estudio con grupo de control.
      </p>
      <div className="overflow-x-auto">
        <table className="mt-2 text-left text-sm tabular-nums">
          <thead><tr className="text-muted-foreground"><th className={th}>Semana</th><th className={th}>Llegaron por una campaña</th><th className={th}>Dijeron que por el anuncio</th></tr></thead>
          <tbody>
            {a.semanas.map((x, i) => (
              <tr key={x.semana} className="border-t border-border">
                <td className="py-1 pr-3"><Id>{x.semana}</Id></td>
                <td className={td}><C c={x.llegaron} k={`atribucion.semanas.${i}.llegaron`} /></td>
                <td className={td}><C c={x.dijeron} k={`atribucion.semanas.${i}.dijeron`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
