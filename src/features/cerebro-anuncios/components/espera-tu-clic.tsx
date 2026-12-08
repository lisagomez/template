'use client';
/**
 * Lo irreversible que espera el clic de una persona en la conversación (el freno de la capa). En esta pantalla el panel de
 * la capa está oculto, así que el aviso va en los recordatorios: solo cuando hay algo, y el clic se da en la tarjeta del
 * freno, dentro de la conversación de arriba.
 */
import { useCapa } from '../../../../tools/capa/dist/react/index.js';

export function EsperaTuClic() {
  const { conversacion } = useCapa();
  const frenos = conversacion.freno.pendientes();
  if (!frenos.length) return null;
  return (
    <div className="mt-3 rounded-md bg-aviso-suave p-2 text-aviso-texto" data-prueba="espera-tu-clic">
      <h3 className="font-semibold">Espera tu clic en la conversación</h3>
      <ul className="mt-1 grid gap-1" data-origen="capa">{frenos.map((f) => <li key={f.id}>{f.porque}</li>)}</ul>
    </div>
  );
}
