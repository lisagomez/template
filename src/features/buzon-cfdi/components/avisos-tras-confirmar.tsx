import type { AvisosDelDespacho } from '@/features/buzon-cfdi/services/servidor/estatus';

const NOMBRE = { vigente: 'vigente', cancelado: 'cancelado', no_encontrado: 'no encontrado' } as const;

/**
 * Lo que llegó DESPUÉS de confirmar (RF-42, RF-50): un estatus «cancelado» o «no encontrado», o un emisor capturado en
 * la lista del art. 49 Bis. La contabilidad no se toca (RF-43): el contador decide qué hacer en su sistema.
 */
export function AvisosTrasConfirmar({ avisos }: { avisos: AvisosDelDespacho }) {
  if (avisos.estatus.length === 0 && avisos.publicaciones.length === 0) return null;
  return (
    <section className="space-y-2 rounded-xl bg-aviso-suave p-4 text-sm text-aviso-texto shadow-sm" data-prueba="avisos">
      <h2 className="font-semibold">Avisos sobre CFDI ya confirmados</h2>
      <p className="text-xs">El buzón no cambia la contabilidad ni el CSV de confirmados: revisa cada caso en tu sistema contable.</p>
      {avisos.estatus.length > 0 && (
        <ul className="list-disc pl-5" data-prueba="avisos-estatus">
          {avisos.estatus.map((a) => <li key={`${a.folio}-${a.consultado_el}`}>{a.pyme}: el CFDI {a.folio} salió «{NOMBRE[a.estatus]}» en la consulta del {a.consultado_el}, después de confirmarse.</li>)}
        </ul>
      )}
      {avisos.publicaciones.map((g) => (
        <div key={g.pyme} data-prueba="avisos-49bis">
          <p className="font-medium">{g.pyme}: CFDI confirmados de un emisor capturado después en la lista del art. 49 Bis</p>
          <ul className="list-disc pl-5">{g.avisos.map((a) => <li key={`${a.folio}-${a.oficio}`}>{a.folio} · oficio {a.oficio}, DOF del {a.publicada_el}</li>)}</ul>
        </div>
      ))}
    </section>
  );
}
