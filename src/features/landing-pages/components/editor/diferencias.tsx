/**
 * Qué cambió entre dos versiones, con las palabras de la página (Plano, RF-25): el diseño, el orden de las secciones,
 * cada texto con su sección y su campo, y las secciones con el diseño ajustado. Lo usan el historial y el conflicto.
 */
import type { Comparacion } from '../../services/editor';

const vacio = (t: string | null) => (t === null || t === '' ? '(vacío)' : t);

export function Diferencias({ c }: { c: Comparacion }) {
  if (c.iguales) return <p className="text-sm text-muted-foreground" data-prueba="diferencias" data-iguales="si">Las dos versiones son iguales.</p>;
  return (
    <div className="space-y-2 text-sm" data-prueba="diferencias">
      {c.diseno ? <p>Diseño: <span className="line-through">{c.diseno[0]}</span> → <strong>{c.diseno[1]}</strong></p> : null}
      {c.secciones ? (
        <div>
          <p className="font-medium">Secciones</p>
          <p className="text-muted-foreground">Antes: {c.secciones.antes.join(' · ')}</p>
          <p>Después: {c.secciones.despues.join(' · ')}</p>
        </div>
      ) : null}
      {c.textos.length ? (
        <ul className="space-y-2" data-prueba="textos-cambiados">
          {c.textos.map((t) => (
            <li key={`${t.seccion ?? 'pagina'}-${t.campo}`} className="rounded-md bg-muted p-2">
              <p className="text-xs text-muted-foreground">{t.seccion ?? 'La página'} · {t.campo}</p>
              <p className="text-peligro-texto line-through">{vacio(t.antes)}</p>
              <p className="text-exito-texto">{vacio(t.despues)}</p>
            </li>
          ))}
        </ul>
      ) : null}
      {c.ajustes.length ? <p>Diseño ajustado en: {c.ajustes.join(', ')}</p> : null}
    </div>
  );
}
