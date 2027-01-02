'use client'
/**
 * El registro de INTERFAZ, vivo: cada patrón de componente que enseña el documento, con el token que usa. La
 * doctrina es el marco de Emil Kowalski (¿se anima?, ¿para qué?, curva, duración); aquí se ve el resultado.
 */
import { useRef, useState } from 'react'
import { Button } from '@/shared/components/ui/button'
import { MARCA } from '@/shared/marca/tokens.generado'
import { INTERFAZ } from '../datos'
import { Titulo } from './identidad'

function Ficha({ id, children }: { id: string; children: React.ReactNode }) {
  const f = INTERFAZ.find((x) => x.id === id)
  if (!f) return null
  return (
    <article data-patron={id} className="flex flex-col gap-3 rounded-xl border bg-card p-5">
      <h3 className="text-lg font-bold tracking-tight">{f.nombre}</h3>
      <div data-demo className="grid min-h-28 place-items-center rounded-lg border bg-background p-4">{children}</div>
      <p className="font-mono text-[11px] text-muted-foreground">{f.valores}</p>
      <p className="text-sm text-muted-foreground">{f.regla}</p>
    </article>
  )
}

function Popover() {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="relative">
      <Button variant="outline" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>Filtros</Button>
      <div data-abierto={abierto} className="mu-popover absolute left-0 top-11 z-10 w-44 rounded-lg border bg-popover p-3 text-sm shadow-md">
        Crece desde el botón que lo abre.
      </div>
    </div>
  )
}

function Tooltips() {
  const [visible, setVisible] = useState<number | null>(null)
  const [instantaneo, setInstantaneo] = useState(false)
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const entra = (i: number) => {
    clearTimeout(espera.current)
    if (instantaneo) { setVisible(i); return }
    espera.current = setTimeout(() => { setVisible(i); setInstantaneo(true) }, 400)
  }
  const sale = () => {
    clearTimeout(espera.current)
    setVisible(null)
    espera.current = setTimeout(() => setInstantaneo(false), 600)
  }
  return (
    <div className="flex gap-2" onMouseLeave={sale}>
      {['Copiar', 'Mover', 'Archivar'].map((t, i) => (
        <span key={t} className="relative">
          <Button variant="secondary" size="sm" onMouseEnter={() => entra(i)} onFocus={() => entra(i)} onBlur={sale}>{t}</Button>
          <span role="tooltip" data-visible={visible === i} data-instantaneo={instantaneo} className="mu-tooltip pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs text-background">
            {t} (atajo)
          </span>
        </span>
      ))}
    </div>
  )
}

function Entradas() {
  const [n, setN] = useState(1)
  return (
    <div className="flex w-full flex-col items-start gap-2">
      <Button size="sm" onClick={() => setN((x) => Math.min(x + 1, 3))}>Agregar</Button>
      {Array.from({ length: n }, (_, i) => (
        <p key={i} className="mu-entra w-full rounded-md border bg-card px-3 py-1 text-sm">Proceso {i + 1} en marcha</p>
      ))}
    </div>
  )
}

function Asimetria() {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="flex flex-col items-start gap-2">
      <Button size="sm" variant="outline" onClick={() => setAbierto((a) => !a)}>{abierto ? 'Cerrar' : 'Abrir'}</Button>
      <p data-abierto={abierto} className="mu-panel rounded-md border bg-card px-3 py-2 text-sm">Entra despacio, sale rápido.</p>
    </div>
  )
}

function Recorte() {
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex w-full flex-col items-start gap-2">
      <Button size="sm" variant="outline" onClick={() => setVisible((v) => !v)}>{visible ? 'Ocultar' : 'Revelar'}</Button>
      <p data-visible={visible} className="mu-recorte w-full rounded-md bg-marca-suave px-3 py-2 text-sm font-semibold text-marca-suave-fg">38 h/mes → 2 h/mes</p>
    </div>
  )
}

export function Interfaz() {
  const { curvas, duraciones } = MARCA.movimiento
  return (
    <section aria-labelledby="mu-interfaz" className="py-12">
      <Titulo id="mu-interfaz" ceja="04 · movimiento de interfaz">Lo que se usa todos los días, casi no se anima</Titulo>
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <dl className="rounded-xl border bg-card p-4 font-mono text-xs">
          {Object.entries(duraciones).map(([k, v]) => <div key={k} className="flex justify-between py-0.5"><dt className="text-muted-foreground">duraciones.{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <dl className="rounded-xl border bg-card p-4 font-mono text-xs">
          {Object.entries(curvas).map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-0.5"><dt className="text-muted-foreground">curvas.{k}</dt><dd className="truncate">{v}</dd></div>)}
        </dl>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        <Ficha id="pulsacion"><Button>Guardar cambios</Button></Ficha>
        <Ficha id="popover"><Popover /></Ficha>
        <Ficha id="tooltip"><Tooltips /></Ficha>
        <Ficha id="entrada"><Entradas /></Ficha>
        <Ficha id="asimetria"><Asimetria /></Ficha>
        <Ficha id="recorte"><Recorte /></Ficha>
      </div>
      <p className="mt-4 max-w-prose text-sm text-muted-foreground">
        Nunca se anima lo que dispara el teclado (paleta de comandos, atajos): se usa cien veces al día. Ninguna curva que
        empiece lenta, ninguna transición de «todo», nada que nazca de escala cero. Todo queda bajo 300 ms.
      </p>
    </section>
  )
}
