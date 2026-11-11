/**
 * El dibujo de un diseño cuando todavía no hay una página real que enseñar: bloques, no una página. Va con los
 * colores del panel para que no se confunda con una marca.
 */
import { cn } from '@/shared/utils/cn';
import type { Diseno } from '../services/tipos';

const Linea = ({ className }: { className?: string }) => <span className={cn('block h-1.5 rounded-full bg-muted-foreground/40', className)} />;

function Video({ className }: { className?: string }) {
  return (
    <span className={cn('grid aspect-video place-items-center rounded-md bg-foreground/80', className)}>
      <span className="size-4 rounded-full bg-primary" />
    </span>
  );
}

function Contenido({ diseno }: { diseno: Diseno }) {
  if (diseno === 'mosaico' || diseno === 'video-lateral') {
    return (
      <span className="grid h-full grid-cols-2 items-center gap-3 p-3">
        <span className="space-y-1.5"><Linea className="w-3/4" /><Linea /><Linea className="w-1/2" /><span className="mt-2 block h-3 w-1/2 rounded bg-primary" /></span>
        {diseno === 'mosaico'
          ? <span className="grid grid-cols-3 gap-1">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={cn('h-5 rounded', i === 2 ? 'bg-foreground/80' : 'bg-background')} />)}</span>
          : <Video />}
      </span>
    );
  }
  return (
    <span className="flex h-full flex-col items-center justify-center gap-1.5 bg-foreground/80 p-3">
      <Linea className="w-2/3 bg-background/70" /><Linea className="w-1/2 bg-background/70" />
      <span className="my-1 block h-3 w-1/4 rounded bg-primary" />
      {diseno === 'video-central' ? <Video className="w-1/2 bg-background/20" /> : <span className="grid w-full grid-cols-6 gap-1">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="h-3 rounded bg-background/20" />)}</span>}
    </span>
  );
}

export function Boceto({ diseno }: { diseno: Diseno }) {
  return (
    <span className="block aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted" aria-hidden="true">
      <Contenido diseno={diseno} />
    </span>
  );
}
