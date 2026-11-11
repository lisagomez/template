'use client';

import { useCallback, useEffect, useState } from 'react';
import { leePublicacion, mensajeDe } from '../services/cliente';
import type { RespuestaPublicacion } from '../services/tipos';

export type CargaPublicacion = { tipo: 'cargando' } | { tipo: 'lista'; datos: RespuestaPublicacion } | { tipo: 'fallo'; mensaje: string };

/** Los dominios y las publicaciones de un negocio, con `recarga` para después de dar de alta, verificar o despublicar. */
export function usePublicacion(inquilino: string): { carga: CargaPublicacion; recarga: () => Promise<void> } {
  const [carga, setCarga] = useState<CargaPublicacion>({ tipo: 'cargando' });
  const recarga = useCallback(async () => {
    try {
      setCarga({ tipo: 'lista', datos: await leePublicacion(inquilino) });
    } catch (e) {
      setCarga({ tipo: 'fallo', mensaje: mensajeDe(e) });
    }
  }, [inquilino]);
  useEffect(() => {
    let vivo = true;
    leePublicacion(inquilino)
      .then((datos) => { if (vivo) setCarga({ tipo: 'lista', datos }); })
      .catch((e: unknown) => { if (vivo) setCarga({ tipo: 'fallo', mensaje: mensajeDe(e) }); });
    return () => { vivo = false; };
  }, [inquilino]);
  return { carga, recarga };
}
