'use client';

import { useEffect, useState } from 'react';
import { leePanel, mensajeDe } from '../services/cliente';
import type { Panel } from '../services/tipos';

export type CargaPanel = { tipo: 'cargando' } | { tipo: 'lista'; panel: Panel } | { tipo: 'fallo'; mensaje: string };

export function usePanel(): CargaPanel {
  const [carga, setCarga] = useState<CargaPanel>({ tipo: 'cargando' });
  useEffect(() => {
    let vivo = true;
    leePanel()
      .then((panel) => { if (vivo) setCarga({ tipo: 'lista', panel }); })
      .catch((e: unknown) => { if (vivo) setCarga({ tipo: 'fallo', mensaje: mensajeDe(e) }); });
    return () => { vivo = false; };
  }, []);
  return carga;
}
