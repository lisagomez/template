/**
 * El cansancio de cada anuncio, semana a semana: las veces que cada persona lo vio (la frecuencia que da Meta para esa
 * semana y ese anuncio, sin promediar) y la tasa de clics. Las líneas no llevan ejes con números: el primer y el último
 * valor van escritos, y salen del tablero.
 */
import type { SerieDeAnuncio, Tablero } from '../../../../tools/growth-nova/dist/laboratorio/tablero-cerebro.js';
import type { SemanaDeLaVista } from '../../../../tools/growth-nova/dist/laboratorio/vista-cerebro.js';
import { C, Id, Insignia } from './cifra';

const ANCHO = 160, ALTO = 36;

function Linea({ valores, etiqueta }: { valores: readonly (number | null)[]; etiqueta: string }) {
  const xs = valores.flatMap((v, i) => (v == null ? [] : [[i, v] as const]));
  if (xs.length < 2) return null;
  const vs = xs.map(([, v]) => v), min = Math.min(...vs), max = Math.max(...vs), rango = max - min || 1;
  const puntos = xs.map(([i, v]) => `${(i / (valores.length - 1)) * ANCHO},${ALTO - 2 - ((v - min) / rango) * (ALTO - 4)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className="h-9 w-40" role="img" aria-label={etiqueta}>
      <polyline points={puntos} fill="none" className="stroke-marca-suave-fg" strokeWidth={2} strokeLinejoin="round" />
    </svg>
  );
}

function Serie({ x, i, renovar }: { x: SerieDeAnuncio; i: number; renovar: boolean }) {
  const f = x.puntos.map((p) => p.frecuencia?.valor ?? null), c = x.puntos.map((p) => p.ctr?.valor ?? null);
  const [primero, ultimo] = [x.puntos[0], x.puntos.at(-1)];
  return (
    <li className="rounded-lg border border-border bg-card p-3 text-sm" data-prueba={`cansancio-${x.anuncio}`}>
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{x.nombre}</span><Id>{x.anuncio}</Id>
        <span className="text-muted-foreground">{x.campana}</span>
        {renovar && <Insignia clase="bg-aviso-suave text-aviso-texto">Para renovar</Insignia>}
      </p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">Veces que cada persona lo vio en la semana</p>
          <Linea valores={f} etiqueta={`frecuencia semanal de ${x.nombre}`} />
          <p className="text-xs">de <C c={primero?.frecuencia} k={`cansancio.${i}.frecuencia.primera`} /> a <C c={ultimo?.frecuencia} k={`cansancio.${i}.frecuencia.ultima`} /></p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Clics por cada impresión</p>
          <Linea valores={c} etiqueta={`tasa de clics de ${x.nombre}`} />
          <p className="text-xs">de <C c={primero?.ctr} k={`cansancio.${i}.ctr.primera`} /> a <C c={ultimo?.ctr} k={`cansancio.${i}.ctr.ultima`} /></p>
        </div>
      </div>
    </li>
  );
}

export function Cansancio({ t, s }: { t: Tablero; s: SemanaDeLaVista }) {
  const cansados = new Set(s.propuestas.propuestas.filter((p) => p.tipo === 'renovar_anuncio').map((p) => p.objeto.id));
  return (
    <section className="mt-10" data-prueba="cansancio">
      <h2 className="text-lg font-semibold">El cansancio de cada anuncio</h2>
      <p className="text-sm text-muted-foreground">
        Cuando la misma gente lo ve más veces y hace menos clics, el anuncio se cansa. La frecuencia es la que da Meta para
        cada semana y cada anuncio: no se promedia ni se rehace. La temporada también baja los clics.
      </p>
      <ul className="mt-3 grid gap-3 lg:grid-cols-2">
        {t.cansancio.map((x, i) => <Serie key={x.anuncio} x={x} i={i} renovar={cansados.has(x.anuncio)} />)}
      </ul>
    </section>
  );
}
