'use client';
/**
 * Lienzo de laboratorio del Estratega 360: tres casos FICTICIOS sobre el mismo núcleo de marca blanca. La vista y el
 * caso viven en la URL (`?vista=…&caso=…`) para que cada pantalla se pueda abrir y probar directo; `?tema=oscuro`
 * fuerza el tema oscuro (si no, se sigue al sistema).
 */
import { useMemo, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import type { DatosLaboratorio, Vista } from '../types';
import { VISTAS } from '../types';
import { VistaEntrevista } from './vista-entrevista';
import { VistaRelojes } from './vista-relojes';
import { VistaPropuestas } from './vista-propuestas';
import { VistaEstructura } from './vista-estructura';
import { VistaTablero } from './vista-tablero';
import { VistaCumplimiento } from './vista-cumplimiento';
import { VistaEscenarios } from './vista-escenarios';

const OSCURO = '(prefers-color-scheme: dark)';
const suscribe = (avisa: () => void) => { const m = window.matchMedia(OSCURO); m.addEventListener('change', avisa); return () => m.removeEventListener('change', avisa); };

/** Tema oscuro: el de la URL si lo fuerza, si no el del sistema. */
function useTemaOscuro(forzado: string | null): boolean {
  const sistema = useSyncExternalStore(suscribe, () => window.matchMedia(OSCURO).matches, () => false);
  return forzado === 'oscuro' ? true : forzado === 'claro' ? false : sistema;
}

export function Estratega({ datos }: { datos: DatosLaboratorio }) {
  const params = useSearchParams();
  const vista = (VISTAS.some((v) => v.id === params.get('vista')) ? params.get('vista') : 'relojes') as Vista;
  const idCaso = datos.casos.some((c) => c.id === params.get('caso')) ? params.get('caso')! : datos.casos[1]!.id;
  const oscuro = useTemaOscuro(params.get('tema'));
  const caso = datos.casos.find((c) => c.id === idCaso)!;
  const estrategia = datos.estrategias.find((e) => e.caso === idCaso)!;
  const liga = (v: Vista, c = idCaso) => {
    const q = new URLSearchParams(params.toString());
    q.set('vista', v); q.set('caso', c);
    return `?${q.toString()}`;
  };
  const contenido = useMemo(() => {
    if (vista === 'entrevista') return <VistaEntrevista caso={caso} estrategia={estrategia} />;
    if (vista === 'propuestas') return <VistaPropuestas datos={datos} />;
    if (vista === 'escenarios') return <VistaEscenarios caso={caso} rangos={datos.rangos} />;
    if (vista === 'estructura') return <VistaEstructura caso={caso} estrategia={estrategia} />;
    if (vista === 'tablero') return <VistaTablero caso={caso} estrategia={estrategia} />;
    if (vista === 'cumplimiento') return <VistaCumplimiento caso={caso} estrategia={estrategia} version={datos.versionReglas} />;
    return <VistaRelojes caso={caso} estrategia={estrategia} />;
  }, [vista, caso, estrategia, datos]);
  return (
    <div className={oscuro ? 'dark' : ''}>
      <div className="min-h-dvh bg-background text-foreground" data-prueba="estratega">
        <div className="mx-auto max-w-6xl space-y-4 px-4 py-6">
          <header className="space-y-2">
            <p className="inline-block rounded-full bg-aviso-suave px-3 py-1 text-xs font-medium text-aviso-texto" data-prueba="ficticio">
              Datos ficticios: empresas, personas y cifras de laboratorio. Ninguna describe a un negocio real.
            </p>
            <h1 className="text-2xl font-bold">Estratega 360</h1>
            <p className="max-w-3xl text-sm text-muted-foreground">
              El agente determina cómo gana y cómo cobra cada caso y propone términos equilibrados entre las partes; el motor pone cada
              cifra en tres relojes (producción, devengo y caja). Nada se firma desde aquí.
            </p>
          </header>
          <nav className="flex flex-wrap gap-2" aria-label="Casos" data-prueba="casos">
            {datos.casos.map((c) => (
              <a key={c.id} href={liga(vista, c.id)} className={`rounded-lg px-3 py-1.5 text-sm ring-1 ring-border ${c.id === idCaso ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'}`}>{c.nombre}</a>
            ))}
          </nav>
          <nav className="flex flex-wrap gap-1 border-b border-border" aria-label="Vistas" data-prueba="vistas">
            {VISTAS.map((v) => (
              <a key={v.id} href={liga(v.id)} className={`-mb-px border-b-2 px-3 py-2 text-sm ${v.id === vista ? 'border-primary font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>{v.nombre}</a>
            ))}
          </nav>
          <main data-prueba={`vista-${vista}`}>{contenido}</main>
        </div>
      </div>
    </div>
  );
}
