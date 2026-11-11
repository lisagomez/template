'use client';

/**
 * El lienzo: la página real (el mismo render del paquete, con marcas de bloque) en un marco del mismo origen. El marco
 * va con `sandbox` sin scripts: la página no ejecuta nada ni envía su formulario. La selección la pinta este documento
 * desde fuera, con estilos por CSSOM que la CSP del paquete permite y que nunca llegan al paquete publicado.
 *
 * La página se dibuja a su ancho real (1280 px en escritorio, 390 en celular) y se escala para caber: así lo que se ve
 * es la composición de verdad de ese dispositivo y no una versión apretada. Si cabe más ancho, escritorio lo usa.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { urlLienzo } from '../../services/editor';
import type { Dispositivo } from '../../store/editor';

interface Props {
  readonly inquilino: string;
  readonly id: string;
  readonly version: number;
  readonly seleccion: number | null;
  readonly dispositivo: Dispositivo;
  readonly alElegir: (indice: number) => void;
  /** Las secciones con hallazgos de la última revisión: se marcan en rojo. */
  readonly conHallazgos?: readonly number[];
}

/** El color de un token de la marca, leído del documento del panel: el lienzo es otro documento y no tiene las clases. */
const token = (nombre: string) => `hsl(${getComputedStyle(document.documentElement).getPropertyValue(`--${nombre}`).trim()})`;
const bordeElegido = () => `3px solid ${token('info')}`;
const bordeHallazgo = () => `3px dashed ${token('peligro')}`;
const ANCHO: Readonly<Record<Dispositivo, number>> = { escritorio: 1280, movil: 390 };

/** El tamaño de la caja, al cambiar: de él salen el ancho real de la página y su escala. */
function useTamano() {
  const caja = useRef<HTMLDivElement>(null);
  const [tamano, setTamano] = useState({ ancho: 0, alto: 0 });
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => { if (e) setTamano({ ancho: e.contentRect.width, alto: e.contentRect.height }); });
    ro.observe(el);
    return () => { ro.disconnect(); };
  }, []);
  return { caja, ...tamano };
}

/** El bloque bajo un clic. El objetivo es del documento del marco: se pregunta por forma, no con `instanceof`. */
function bloqueDe(objetivo: EventTarget | null): number | null {
  const el = objetivo as { closest?: (s: string) => { getAttribute: (a: string) => string | null } | null } | null;
  const b = el?.closest?.('[data-bloque]');
  const n = b ? Number(b.getAttribute('data-bloque')) : NaN;
  return Number.isInteger(n) ? n : null;
}

export function Lienzo({ inquilino, id, version, seleccion, dispositivo, alElegir, conHallazgos = [] }: Props) {
  const rojas = conHallazgos.join(',');
  const marco = useRef<HTMLIFrameElement>(null);
  const desplazado = useRef(0);
  const { caja, ancho, alto } = useTamano();
  const real = dispositivo === 'movil' ? ANCHO.movil : Math.max(ANCHO.escritorio, Math.floor(ancho));
  const escala = ancho ? Math.min(1, ancho / real) : 1;
  const elegir = useRef(alElegir);
  useEffect(() => { elegir.current = alElegir; }, [alElegir]);

  const pinta = useCallback((llevar: boolean) => {
    const doc = marco.current?.contentDocument;
    if (!doc) return;
    for (const el of doc.querySelectorAll<HTMLElement>('[data-bloque]')) {
      const n = Number(el.dataset.bloque);
      const elegido = n === seleccion;
      const conHallazgo = rojas.split(',').includes(String(n));
      el.style.outline = elegido ? bordeElegido() : conHallazgo ? bordeHallazgo() : '';
      el.style.outlineOffset = elegido || conHallazgo ? '-3px' : '';
      el.dataset.hallazgo = conHallazgo ? 'si' : '';
      el.style.cursor = 'pointer';
      if (elegido && llevar) el.scrollIntoView({ block: 'nearest' });
    }
  }, [seleccion, rojas]);

  useEffect(() => { pinta(true); }, [pinta]);

  const alCargar = () => {
    const doc = marco.current?.contentDocument;
    const ventana = marco.current?.contentWindow;
    if (!doc || !ventana) return;
    ventana.scrollTo(0, desplazado.current);
    doc.addEventListener('click', (e) => {
      e.preventDefault();
      const n = bloqueDe(e.target);
      if (n !== null) elegir.current(n);
    }, true);
    doc.addEventListener('submit', (e) => { e.preventDefault(); }, true);
    ventana.addEventListener('scroll', () => { desplazado.current = ventana.scrollY; }, { passive: true });
    pinta(false);
  };

  return (
    <div ref={caja} className="relative h-full overflow-hidden rounded-lg border border-border bg-muted/40" data-escala={escala.toFixed(2)}>
      {ancho ? (
        <iframe
          ref={marco}
          key={version}
          src={urlLienzo(inquilino, id, version)}
          title="La página, tal como se publica"
          sandbox="allow-same-origin"
          onLoad={alCargar}
          data-prueba="lienzo"
          className="absolute top-0 origin-top-left bg-card shadow-sm"
          style={{ width: real, height: alto / escala, left: Math.max(0, (ancho - real * escala) / 2), transform: `scale(${escala})` }}
        />
      ) : null}
    </div>
  );
}
