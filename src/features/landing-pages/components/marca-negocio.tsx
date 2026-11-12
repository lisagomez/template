'use client';

/**
 * La marca de un negocio en Plano (spec 016, fase 3): sus colores y qué fondos de sección dejan leer el texto (los que no
 * llegan a 4,5:1 el editor no los ofrece), su escala de espacios y lo que su marca no usa. Lo del corpus lo aprobó el
 * laboratorio y aquí solo se ve; lo de la ficha lo agrega y lo quita una persona del negocio. El Supervisor revisa las
 * dos listas en cada página antes de aprobarla.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { defineMarca, guardaFicha, leeMarca, mensajeDe } from '../services/cliente';
import type { RespuestaMarca } from '../services/tipos';

const FONDOS: Readonly<Record<string, string>> = { base: 'Fondo de la página', superficie: 'Superficie', sutil: 'Sutil', inverso: 'Inverso (oscuro)' };
const fecha = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

function Legibilidad({ m }: { m: NonNullable<RespuestaMarca['marca']> }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2" data-prueba="legibilidad">
      {m.legibilidad.map((l) => (
        <li key={l.fondo} className="flex items-center justify-between gap-3 rounded-md border border-border p-2 text-sm" data-fondo={l.fondo} data-legible={l.legible ? 'si' : 'no'}>
          <span>{FONDOS[l.fondo] ?? l.fondo}</span>
          <span className={l.legible ? 'text-exito-texto' : 'text-peligro-texto'}>
            {l.contraste.toFixed(2)}:1 · {l.legible ? 'se ofrece' : 'no se ofrece: no deja leer el texto'}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Lista({ inicial, ocupado, guarda }: { inicial: readonly string[]; ocupado: boolean; guarda: (l: string[]) => void }) {
  const [texto, setTexto] = useState(inicial.join('\n'));
  const lista = texto.split('\n').map((x) => x.trim()).filter(Boolean);
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); guarda(lista); }} data-prueba="ficha">
      <label className="flex flex-col gap-1 text-sm">
        Lo que tu marca no usa, una palabra o frase por renglón (hasta 100)
        <textarea className="min-h-32 rounded-md border border-border bg-background p-2 text-base" value={texto} onChange={(e) => { setTexto(e.target.value); }} />
      </label>
      <Button type="submit" size="sm" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar'}</Button>
    </form>
  );
}

/** RF-8: sin marca confirmada no se genera nada. Aquí se define con una frase, se ve cómo quedaría y se confirma. */
function DefineMarca({ inquilino, alConfirmar }: { inquilino: string; alConfirmar: (r: RespuestaMarca) => void }) {
  const [frase, setFrase] = useState('');
  const [propuesta, setPropuesta] = useState<RespuestaMarca['propuesta']>(null);
  const [error, setError] = useState<string | null>(null);
  const pide = (confirma: boolean) => {
    setError(null);
    defineMarca(inquilino, frase.trim(), confirma).then((r) => { if (confirma) alConfirmar(r); else setPropuesta(r.propuesta ?? null); }, (e: unknown) => { setError(mensajeDe(e)); });
  };
  return (
    <div className="space-y-3 rounded-lg border border-border p-3" data-prueba="define-marca">
      <p className="text-sm">La marca de este negocio no está confirmada, y sin ella no se genera ningún borrador. Descríbela en una frase, como «azul marino y arena».</p>
      <div className="flex flex-wrap gap-2">
        <input className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-base" maxLength={200} value={frase} onChange={(e) => { setFrase(e.target.value); setPropuesta(null); }} />
        <Button size="sm" variant="outline" disabled={frase.trim().length < 3} onClick={() => { pide(false); }}>Ver cómo quedaría</Button>
      </div>
      {propuesta ? (
        <div className="space-y-2">
          <ul className="flex gap-2">
            {Object.entries(propuesta.colores).map(([k, v]) => <li key={k} className="flex items-center gap-1 text-sm"><span aria-hidden="true" className="inline-block size-5 rounded border border-border" style={{ background: v }} />{k}</li>)}
          </ul>
          <p className="text-sm text-muted-foreground">{propuesta.pregunta}</p>
          <Button size="sm" onClick={() => { pide(true); }} data-prueba="confirma-marca">Usar esta marca</Button>
        </div>
      ) : null}
      {error ? <p role="alert" className="text-sm text-aviso-texto">{error}</p> : null}
    </div>
  );
}

export function MarcaNegocio({ inquilino }: { inquilino: string }) {
  const [datos, setDatos] = useState<RespuestaMarca | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { leeMarca(inquilino).then(setDatos, (e: unknown) => { setError(mensajeDe(e)); }); }, [inquilino]);
  const guarda = (l: string[]) => {
    setOcupado(true);
    setError(null);
    guardaFicha(inquilino, l).then(setDatos, (e: unknown) => { setError(mensajeDe(e)); }).finally(() => { setOcupado(false); });
  };
  const m = datos?.marca ?? null;

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 p-6" data-prueba="marca">
      <header className="space-y-1">
        <Link href="/landing-pages" className="text-sm text-muted-foreground hover:underline">← Landing pages</Link>
        <h1 className="text-2xl font-bold tracking-tight">Marca{datos ? ` de ${datos.negocio}` : ''}</h1>
      </header>
      {error ? <p role="alert" className="rounded-md bg-aviso-suave p-3 text-sm text-aviso-texto">{error}</p> : null}
      {!datos && !error ? <p className="text-muted-foreground" role="status">Cargando…</p> : null}
      {datos ? (
        <>
          <section className="space-y-3">
            <h2 className="font-semibold">Colores y fondos</h2>
            {m ? (
              <>
                <ul className="flex flex-wrap gap-2">
                  {(['fondo', 'texto', 'acento', 'inverso'] as const).map((k) => (
                    <li key={k} className="flex items-center gap-2 text-sm"><span aria-hidden="true" className="inline-block size-6 rounded border border-border" style={{ background: m.colores[k] }} />{k} <span className="font-mono text-xs text-muted-foreground">{m.colores[k]}</span></li>
                  ))}
                </ul>
                <p className="text-sm text-muted-foreground">El editor ofrece para cada sección solo los fondos donde el texto llega a 4,5:1, lo que pide la norma de accesibilidad.</p>
                <Legibilidad m={m} />
                <p className="text-sm text-muted-foreground">
                  Espacios entre secciones: {m.espacios ? `chico ${m.espacios.s.movil} px, medio ${m.espacios.m.movil} px y grande ${m.espacios.l.movil} px en celular` : 'los de siempre: la marca no declara una escala propia'}.
                </p>
              </>
            ) : <DefineMarca inquilino={inquilino} alConfirmar={setDatos} />}
          </section>
          <section className="space-y-3">
            <h2 className="font-semibold">Lo que la marca no usa</h2>
            <p className="text-sm text-muted-foreground">El Supervisor lo busca en cada página antes de aprobarla, en cualquier texto, sin importar mayúsculas, acentos ni plurales.</p>
            {datos.nuncaUsa.delCorpus.length ? (
              <div className="text-sm"><p className="font-medium">Del laboratorio (no se quita aquí)</p><p className="text-muted-foreground">{datos.nuncaUsa.delCorpus.join(' · ')}</p></div>
            ) : null}
            {/* La llave es la lista guardada: al guardar, el campo vuelve a lo que quedó en la ficha. */}
            <Lista key={datos.nuncaUsa.deLaFicha.join('\n')} inicial={datos.nuncaUsa.deLaFicha} ocupado={ocupado} guarda={guarda} />
            {datos.nuncaUsa.cuando ? <p className="text-xs text-muted-foreground">Último cambio: {fecha(datos.nuncaUsa.cuando)}</p> : null}
          </section>
        </>
      ) : null}
    </main>
  );
}
