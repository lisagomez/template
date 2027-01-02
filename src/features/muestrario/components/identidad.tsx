/**
 * Lo que se ve quieto: color, tipografía, logo y el bloque etiquetado. Todo sale de `MARCA` (los tokens
 * generados) o de las clases de Tailwind cableadas a ellos; aquí no hay ningún valor escrito a mano.
 */
import { BloqueEtiquetado, Cifra } from '@/shared/components/bloque-etiquetado'
import { MARCA } from '@/shared/marca/tokens.generado'

export interface LogoDelMuestrario {
  readonly nombre: string
  readonly src: string
  readonly fondo: 'claro' | 'oscuro'
  readonly ancho: number
}

const SUPERFICIES = [
  ['bg-background', 'bg-page · background'], ['bg-card', 'bg-surface · card'], ['bg-muted', 'bg-subtle · muted'],
  ['bg-primary', 'accent · primary'], ['bg-marca-hover', 'accent-hover'], ['bg-marca-suave', 'accent-subtle'],
] as const
const TEXTOS = [
  ['text-foreground', 'fg-1 · foreground'], ['text-muted-foreground', 'fg-2 · muted-foreground'],
  ['text-sutil', 'fg-3 · pizarra'], ['text-marca-suave-fg', 'accent-subtle-fg'],
] as const
const ESTADOS = ['exito', 'aviso', 'peligro', 'info'] as const
const CLASE_ESTADO: Record<(typeof ESTADOS)[number], string> = {
  exito: 'bg-exito-suave text-exito-texto', aviso: 'bg-aviso-suave text-aviso-texto',
  peligro: 'bg-peligro-suave text-peligro-texto', info: 'bg-info-suave text-info-texto',
}

export function Titulo({ id, ceja, children }: { id: string; ceja: string; children: React.ReactNode }) {
  return (
    <header className="mb-6">
      <p id={id} className="font-mono text-xs font-semibold uppercase tracking-etiqueta text-marca-suave-fg">{ceja}</p>
      <h2 className="mt-2 text-3xl font-extrabold tracking-tight">{children}</h2>
    </header>
  )
}

export function Color() {
  return (
    <section aria-labelledby="mu-color" className="py-12">
      <Titulo id="mu-color" ceja="01 · color">La paleta v2, de la ficha oficial</Titulo>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {Object.entries(MARCA.paleta).map(([familia, tonos]) => (
          <div key={familia} className={Object.keys(tonos).length > 6 ? 'md:col-span-2' : undefined}>
            <p className="mb-2 font-mono text-xs text-muted-foreground">{familia}</p>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] overflow-hidden rounded-lg border">
              {Object.entries(tonos).map(([tono, hex]) => (
                <div key={tono} className="min-w-0">
                  <div className="h-12" style={{ backgroundColor: hex }} />
                  <p className="truncate px-1 py-1 font-mono text-[11px] leading-tight text-muted-foreground">{tono}<br />{hex}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {SUPERFICIES.map(([clase, nombre]) => (
          <div key={clase} className={`${clase} rounded-lg border p-3 text-foreground`}>
            <p className="font-mono text-[11px]">{nombre}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TEXTOS.map(([clase, nombre]) => (
          <p key={clase} className={`${clase} ${clase === 'text-marca-suave-fg' ? 'bg-marca-suave' : 'bg-card'} rounded-lg border p-3 text-base font-semibold`}>
            {nombre}
          </p>
        ))}
        {ESTADOS.map((e) => (
          <p key={e} className={`${CLASE_ESTADO[e]} rounded-lg p-3 text-base font-semibold`}>estado «{e}»</p>
        ))}
      </div>
      <p className="mt-4 max-w-prose text-sm text-muted-foreground">
        Texto sobre naranja, siempre en tinta. El naranja como texto va en su tono de tinta (accent-subtle-fg); el 500, solo
        como fondo. Las cifras de contraste están en la tabla de <code className="font-mono">npm run marca:contraste</code>.
      </p>
    </section>
  )
}

export function Tipografia() {
  return (
    <section aria-labelledby="mu-tipo" className="py-12">
      <Titulo id="mu-tipo" ceja="02 · tipografía">Plus Jakarta Sans e IBM Plex Mono</Titulo>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          {Object.entries(MARCA.tipografia.tamanos).reverse().slice(0, 6).map(([nombre, valor]) => (
            <p key={nombre} className="truncate font-bold tracking-tight" style={{ fontSize: valor, lineHeight: 1.1 }}>
              <span className="mr-3 align-middle font-mono text-xs font-medium text-muted-foreground">{nombre}</span>Procesos que trabajan solos
            </p>
          ))}
        </div>
        <div className="space-y-4">
          <p className="font-extrabold leading-none tracking-display" style={{ fontSize: 'var(--t25-vitrina-texto-titular)' }}>Titular</p>
          <p className="text-lg">400 · <span className="font-medium">500</span> · <span className="font-semibold">600</span> · <span className="font-bold">700</span> · <span className="font-extrabold">800</span></p>
          <p className="font-mono text-4xl font-bold tabular-nums">38 → 2 <span className="text-base font-semibold text-marca-suave-fg">h/mes</span></p>
          <p className="font-mono text-xs uppercase tracking-etiqueta text-sutil">etiqueta · mono 600 · tracking-etiqueta</p>
          <p className="text-sm text-muted-foreground">{MARCA.tipografia.sans.join(', ')}</p>
        </div>
      </div>
    </section>
  )
}

export function Logo({ logos }: { logos: readonly LogoDelMuestrario[] }) {
  return (
    <section aria-labelledby="mu-logo" className="py-12">
      <Titulo id="mu-logo" ceja="03 · identidad">Logo, isotipo y Turnito</Titulo>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {logos.map((l) => (
          <figure key={l.nombre} className="grid min-h-40 place-items-center rounded-xl border bg-card p-6" style={l.fondo === 'oscuro' ? { backgroundColor: 'var(--t25-gris-950)' } : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element -- el SVG oficial tal cual, sin optimizar */}
            <img src={l.src} alt={l.nombre} width={l.ancho} className="h-auto max-w-full" />
            <figcaption className="mt-3 font-mono text-[11px] text-muted-foreground" style={l.fondo === 'oscuro' ? { color: 'var(--t25-gris-400)' } : undefined}>{l.nombre}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        <BloqueEtiquetado etiqueta="Antes">Captura manual de facturas · <Cifra valor={38} unidad="h/mes" /></BloqueEtiquetado>
        <BloqueEtiquetado etiqueta="Después" variante="resultado">Extractor documental · <Cifra valor={2} unidad="h/mes" /></BloqueEtiquetado>
      </div>
    </section>
  )
}
