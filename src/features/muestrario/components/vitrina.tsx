'use client'
/**
 * El registro de VITRINA, vivo: cada patrón de `sitios/turno25/public/assets/css/vitrina.css` (la misma hoja que
 * sirve turno25.com, no una copia) con su ficha. Los de una sola vez se repiten con su botón; los bucles arrancan
 * parados y se ponen en marcha con el suyo, para que la pantalla no pase del tope de bucles, y se pausan solos
 * fuera de pantalla.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '@/shared/components/ui/button'
import { VITRINA, type FichaDePatron } from '../datos'
import { Titulo } from './identidad'

const indice = (i: number) => ({ '--v-i': i }) as CSSProperties

/** Fuera de pantalla, el bucle se pausa (la misma clase que usa turno25.com). */
function useFueraDePantalla() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => el.querySelectorAll('.v-bucle').forEach((b) => b.classList.toggle('v-fuera', !e?.isIntersecting)))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

function Demo({ id, vez }: { id: string; vez: number }) {
  switch (id) {
    case 'entrada':
      return <div key={vez} className="v-entrada text-left"><p className="text-xs font-bold uppercase tracking-ceja text-marca-suave-fg">Ceja</p><p className="text-2xl font-extrabold tracking-tight">Titular que entra</p><p className="text-sm text-muted-foreground">Y su bajada, un escalón después.</p></div>
    case 'asienta':
      return <p key={vez} className="v-titular text-3xl font-extrabold tracking-tight"><span className="w"><span style={indice(0)}>Recupera</span></span> <span className="w"><span style={indice(1)}><em className="v-asienta not-italic" style={{ ...indice(1), color: 'var(--t25-naranja-700)' }}>la hora</em></span></span></p>
    case 'revela':
      return <div className="h-32 w-full overflow-y-auto rounded-lg border bg-card p-3"><div className="h-28" /><p className="text-xs text-muted-foreground">baja ↓</p>{[1, 2, 3].map((i) => <p key={i} className="v-revela my-3 rounded-md bg-muted p-3 text-sm font-semibold">Tarjeta {i}</p>)}</div>
    case 'digito':
    case 'brillo-cifra':
      return <p key={vez} className="v-cifra v-en-vista font-mono text-5xl font-bold tabular-nums">{[...'30'].map((d, i) => <span key={i} className="v-digito" style={indice(i)}>{d}</span>)}<small className="ml-1 text-base text-marca-suave-fg">min</small></p>
    case 'sello':
      return <span key={vez} className="v-sello v-en-vista rounded-md border border-marca-borde bg-marca-suave px-3 py-1 font-mono text-sm font-semibold uppercase tracking-etiqueta text-marca-suave-fg">Después</span>
    case 'destello':
      return <span key={vez} className="v-destello inline-flex min-h-12 items-center rounded-full bg-primary px-6 font-bold text-primary-foreground" style={{ '--v-retraso': '200ms' } as CSSProperties}>Agendar diagnóstico</span>
    case 'brillo-borde':
      return <div className="v-brillo-borde v-bucle w-full rounded-3xl border bg-card p-6 text-sm" data-bucle="brillo">La tarjeta de la acción.</div>
    case 'carril':
      return <div className="w-full overflow-hidden"><div className="v-carril v-bucle gap-8 text-lg font-bold text-sutil" data-bucle="carril">{[0, 1].map((k) => <span key={k} className="flex gap-8 pr-8">{['Cotizador', 'Extractor documental', 'Conector ERP', 'Bot de WhatsApp'].map((t) => <span key={t} className="whitespace-nowrap">{t}</span>)}</span>)}</div></div>
    case 'deriva':
      return <div className="v-deriva v-bucle relative size-24 rounded-full border-2 border-dashed border-marca" data-bucle="deriva"><span className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full bg-marca" /></div>
    case 'pulso':
      return <span className="flex items-center gap-3 text-sm font-semibold"><span className="v-pulso v-bucle block size-3 rounded-full bg-marca" data-bucle="pulso" />Turnito disponible</span>
    case 'cristal':
      return <div className="h-28 w-full overflow-y-auto rounded-lg border"><div className="v-cristal sticky top-0 z-10 px-4 py-3 text-sm font-semibold text-foreground">Barra de navegación</div><div className="grid grid-cols-6 gap-1 p-1">{Array.from({ length: 30 }, (_, i) => <span key={i} className={`h-6 ${i % 4 ? 'bg-muted' : 'bg-marca'}`} />)}</div></div>
    default:
      return null
  }
}

function Tarjeta({ f }: { f: FichaDePatron }) {
  const [vez, setVez] = useState(0)
  const [enMarcha, setEnMarcha] = useState(false)
  const ref = useFueraDePantalla()
  const fila = (k: string, v: ReactNode) => <div className="grid grid-cols-[6.5rem_1fr] gap-2"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>
  return (
    <article ref={ref} data-patron={`vitrina-${f.id}`} className="flex flex-col gap-3 rounded-xl border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-bold tracking-tight">{f.nombre}</h3>
        {f.bucle
          ? <Button size="sm" variant="outline" aria-pressed={enMarcha} onClick={() => setEnMarcha((x) => !x)}>{enMarcha ? 'Parar' : 'Poner en marcha'}</Button>
          : !['revela', 'cristal'].includes(f.id) && <Button size="sm" variant="outline" onClick={() => setVez((x) => x + 1)}>Repetir</Button>}
      </div>
      <div data-demo className="grid min-h-32 place-items-center overflow-hidden rounded-lg border bg-background p-4" data-v-pausa={f.bucle && !enMarcha ? '' : undefined}>
        <Demo id={f.id} vez={vez} />
      </div>
      <dl className="grid grid-cols-1 gap-1 text-xs">
        {fila('valores', <span className="font-mono">{f.valores.join(' · ')}</span>)}
        {fila('disparador', f.disparador)}
        {fila('para qué', f.proposito)}
        {fila('dónde sí', f.si)}
        {fila('dónde no', f.no)}
        {fila('coste', f.coste)}
        {fila('reducido', f.reducido)}
      </dl>
    </article>
  )
}

export function Vitrina() {
  return (
    <section aria-labelledby="mu-vitrina" className="py-12">
      <Titulo id="mu-vitrina" ceja="05 · movimiento de vitrina">Solo en marketing, y cada patrón explica algo</Titulo>
      <p className="mb-6 max-w-prose text-sm text-muted-foreground">
        turno25.com y las landings de nicho. Con movimiento reducido se ve el estado final y ningún bucle corre. Los bucles se
        pausan fuera de pantalla y con el botón de pausa de la barra; a la vez, como mucho tres por pantalla.
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {VITRINA.map((f) => <Tarjeta key={f.id} f={f} />)}
      </div>
    </section>
  )
}
