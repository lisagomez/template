/** La foto de una página, desde arriba, como en un mosaico. Sin foto se dice: un cuadro vacío parecería una página en blanco. */
export function Miniatura({ captura }: { captura: string | null }) {
  return (
    <span className="block aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted">
      {captura
        // eslint-disable-next-line @next/next/no-img-element -- captura local de la galería: next/image no optimiza 127.0.0.1
        ? <img src={captura} alt="" loading="lazy" className="size-full object-cover object-top" />
        : <span className="grid size-full place-items-center text-sm text-muted-foreground">Sin vista previa</span>}
    </span>
  );
}
