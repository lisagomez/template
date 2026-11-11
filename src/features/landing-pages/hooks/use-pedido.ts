'use client';

import { useEffect, useState } from 'react';
import { contestaPedido, creaPedido, leePedido, mensajeDe } from '../services/cliente';
import type { Pedido, PedidoNuevo } from '../services/tipos';

const CADA_MS = 1500;

/** Un pedido de principio a fin. Mientras el trío trabaja se pregunta cómo va; al esperar una respuesta, se deja de preguntar. */
export function usePedido() {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    if (pedido?.estado !== 'trabajando') return;
    const t = setTimeout(() => {
      leePedido(pedido.inquilino, pedido.id).then(setPedido).catch((e: unknown) => { setError(mensajeDe(e)); });
    }, CADA_MS);
    return () => { clearTimeout(t); };
  }, [pedido]);

  const corre = (accion: () => Promise<Pedido>) => {
    setOcupado(true);
    setError(null);
    accion().then(setPedido).catch((e: unknown) => { setError(mensajeDe(e)); }).finally(() => { setOcupado(false); });
  };

  return {
    pedido, error, ocupado,
    crea: (p: PedidoNuevo) => { corre(() => creaPedido(p)); },
    contesta: (texto: string) => { if (pedido) corre(() => contestaPedido(pedido.inquilino, pedido.id, texto)); },
    reinicia: () => { setPedido(null); setError(null); },
  };
}
