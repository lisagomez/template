'use client';

/**
 * Lo que ve quien entra a Plano sin ser de ningún negocio (spec 016, RF-2). Si el laboratorio de esta máquina todavía
 * no tiene a nadie, la primera persona puede quedarse como laboratorio; si no, ve su identificador para pasárselo al
 * laboratorio, que la da de alta.
 */
import { useEffect, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { leeMiAcceso, mensajeDe, reclamaLaboratorio } from '../services/cliente';
import type { MiAcceso } from '../services/tipos';

export function SinAcceso({ alReclamar }: { alReclamar: () => void }) {
  const [yo, setYo] = useState<MiAcceso | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { leeMiAcceso().then(setYo, (e: unknown) => { setError(mensajeDe(e)); }); }, []);

  const reclama = () => {
    setOcupado(true);
    reclamaLaboratorio().then(() => { alReclamar(); }, (e: unknown) => { setError(mensajeDe(e)); }).finally(() => { setOcupado(false); });
  };

  return (
    <section className="mx-auto max-w-lg space-y-4 py-12 text-center" data-prueba="sin-acceso">
      <h2 className="text-lg font-semibold">Todavía no eres de ningún negocio</h2>
      {yo?.hayLaboratorio === false ? (
        <>
          <p className="text-muted-foreground">El laboratorio de esta máquina todavía no tiene a nadie. Si eres tú, quédate como laboratorio: podrás ver todos los negocios, aprobar y publicar. Ver los contactos de un negocio te lo da alguien de ese negocio.</p>
          <Button onClick={reclama} disabled={ocupado} data-prueba="reclama">{ocupado ? 'Un momento…' : 'Quedarme como laboratorio'}</Button>
        </>
      ) : (
        <p className="text-muted-foreground">
          Pásale tu identificador al laboratorio para que te dé de alta:{' '}
          <span className="block break-all pt-2 font-mono text-sm text-foreground" data-prueba="mi-identificador">{yo?.usuario ?? '…'}</span>
        </p>
      )}
      {error ? <p role="alert" className="text-sm text-aviso-texto">{error}</p> : null}
    </section>
  );
}
