'use client'
/**
 * El muestrario vivo de Turno 25 v2: cada token y cada patrón de movimiento de los dos registros, en claro,
 * oscuro y movimiento reducido (el del sistema). Es la prueba de que el sistema existe: lo que se ve aquí sale
 * de los tokens generados y de las mismas hojas que usan la app y turno25.com.
 */
import { useState } from 'react'
import { MARCA } from '@/shared/marca/tokens.generado'
import { Color, Logo, Tipografia, type LogoDelMuestrario } from './identidad'
import { Interfaz } from './interfaz'
import { Vitrina } from './vitrina'

export function Muestrario({ logos }: { logos: readonly LogoDelMuestrario[] }) {
  const [oscuro, setOscuro] = useState(false)
  return (
    <div className={oscuro ? 'dark' : undefined} data-tema={oscuro ? 'oscuro' : 'claro'}>
      <main className="min-h-dvh bg-background text-foreground">
        <div className="mx-auto max-w-6xl px-5 py-10">
          <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-6">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-etiqueta text-marca-suave-fg">Turno 25 · sistema de diseño · v{MARCA.version}</p>
              <h1 className="mt-2 text-4xl font-extrabold tracking-display sm:text-5xl">Muestrario</h1>
              <p className="mt-2 max-w-prose text-muted-foreground">Una sola marca: la ficha oficial y la plantilla de turno25.com, con el criterio de movimiento de Emil Kowalski.</p>
            </div>
            <button type="button" aria-pressed={oscuro} onClick={() => setOscuro((x) => !x)} className="min-h-11 rounded-full border bg-card px-5 text-sm font-semibold transition-[transform,background-color] duration-rapida ease-out active:scale-[0.97]">
              {oscuro ? 'Ver en claro' : 'Ver en oscuro'}
            </button>
          </header>
          <Color />
          <Tipografia />
          <Logo logos={logos} />
          <Interfaz />
          <Vitrina />
        </div>
      </main>
    </div>
  )
}
