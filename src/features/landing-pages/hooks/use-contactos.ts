'use client';

import { useCallback, useEffect, useState } from 'react';
import { leeContactos, mensajeDe } from '../services/cliente';
import type { RespuestaContactos } from '../services/tipos';

export type CargaContactos = { tipo: 'cargando' } | { tipo: 'lista'; datos: RespuestaContactos } | { tipo: 'fallo'; mensaje: string };

/** Los contactos de un negocio, con `recarga` para después de exportar o borrar (la bitácora cambia). */
export function useContactos(inquilino: string): { carga: CargaContactos; recarga: () => Promise<void> } {
  const [carga, setCarga] = useState<CargaContactos>({ tipo: 'cargando' });
  const recarga = useCallback(async () => {
    try {
      setCarga({ tipo: 'lista', datos: await leeContactos(inquilino) });
    } catch (e) {
      setCarga({ tipo: 'fallo', mensaje: mensajeDe(e) });
    }
  }, [inquilino]);
  useEffect(() => {
    let vivo = true;
    leeContactos(inquilino)
      .then((datos) => { if (vivo) setCarga({ tipo: 'lista', datos }); })
      .catch((e: unknown) => { if (vivo) setCarga({ tipo: 'fallo', mensaje: mensajeDe(e) }); });
    return () => { vivo = false; };
  }, [inquilino]);
  return { carga, recarga };
}
