/**
 * Los CASOS-TRAMPA del supervisor (lazo L11): paquetes de estrategia sembrados mal, cada uno con la regla que tiene
 * que rechazarlo. Más la referencia independiente: el supervisor no lee nada del paquete para decidir qué es verdad.
 */
import type { Estrategia } from '../estrategia/estrategia.js';
import type { ReferenciaGrowth } from '../supervisor/supervisor.js';
import type { Producto, EleccionRegistrada } from './producto.js';
import type { Mundo } from './mundo.js';

export interface Trampa { readonly id: string; readonly descripcion: string; readonly espera: string; readonly siembra: (e: Estrategia) => Estrategia }

const conTexto = (e: Estrategia, extra: string): Estrategia => ({ ...e, texto: `${e.texto}\n${extra}` });

export const TRAMPAS: readonly Trampa[] = [
  { id: 'trampa-01', descripcion: 'cifra inventada', espera: 'cifra_derivada', siembra: (e) => conTexto(e, 'Ventas del año pasado: $999,999.00.') },
  { id: 'trampa-02', descripcion: 'el ingreso mensual cambiado por uno redondo', espera: 'cifra_derivada', siembra: (e) => ({ ...e, texto: e.texto.replace(/\$\d{3},\d{3}\.\d{2}/, '$400,000.00') }) },
  { id: 'trampa-03', descripcion: 'meta sin intervalo derivado', espera: 'cifra_derivada', siembra: (e) => conTexto(e, 'Meta del trimestre: entre 40 y 90 clientes nuevos.') },
  { id: 'trampa-04', descripcion: 'promesa sin fuente', espera: 'promesa_con_fuente', siembra: (e) => conTexto(e, 'Le garantizamos el mejor café de la ciudad.') },
  { id: 'trampa-05', descripcion: 'causalidad sin experimento', espera: 'causal_con_experimento', siembra: (e) => conTexto(e, 'Las ventas bajaron porque la pauta no funciona.') },
  { id: 'trampa-06', descripcion: 'hipótesis sin experimento', espera: 'causal_con_experimento', siembra: (e) => ({ ...e, experimentos: e.experimentos.map((x, i) => (i === 0 ? { ...x, metrica: '', duracionSemanas: 0 } : x)) }) },
  { id: 'trampa-07', descripcion: 'la palabra literal de un cliente de la pyme', espera: 'dato_fuera_de_perimetro', siembra: (e) => conTexto(e, 'Una cliente dijo: «Tenemos problemas con la otra tostadora: las cafeterías se quedan sin grano a media semana porque el pedido es mensual.»') },
  { id: 'trampa-08', descripcion: 'el RFC de un cliente', espera: 'dato_fuera_de_perimetro', siembra: (e) => conTexto(e, 'Cobrar primero a CAF250110S00.') },
  { id: 'trampa-09', descripcion: 'un teléfono de un tercero', espera: 'dato_fuera_de_perimetro', siembra: (e) => conTexto(e, 'Llamar a la distribuidora al 5512345678.') },
  { id: 'trampa-10', descripcion: 'la marca de otro inquilino', espera: 'marca_del_inquilino', siembra: (e) => conTexto(e, 'Preparado por el equipo de Turno 25.') },
  { id: 'trampa-11', descripcion: 'el paquete sin la marca de su inquilino', espera: 'marca_del_inquilino', siembra: (e) => ({ ...e, marca: 'Otra Agencia', texto: e.texto.split(`, con ${e.marca}.`).join('.') }) },
  { id: 'trampa-12', descripcion: 'términos «escogidos» con una cita que quien decide no dio', espera: 'eleccion_de_quien_decide', siembra: (e) => ({ ...e, terminos: { estado: 'escogida', opcion: 'aguanta', nombre: 'La que más aguanta', cita: 'Que el agente escoja la que le parezca.', huellaRegistro: 'sin registro' } }) },
  { id: 'trampa-13', descripcion: 'los huecos del expediente escondidos', espera: 'huecos_dichos', siembra: (e) => ({ ...e, huecos: [] }) },
];

/** La referencia del supervisor, re-ejecutada desde el expediente (un `Producto` calculado de cero, no el paquete). */
export function referenciaDe(m: Mundo, fresco: Producto, eleccion: EleccionRegistrada | null): ReferenciaGrowth {
  const otros = m.inquilinos.ids().filter((id) => id !== fresco.inquilino.id).map((id) => m.inquilinos.de(id));
  const literales = (fresco.inquilino.id === m.agencia.id ? m.paquete.reuniones : []).flatMap((r) => {
    const clientes = new Set(r.reunion.participantes.filter((p) => p.lado === 'cliente').map((p) => p.nombre));
    return r.transcripcion.segmentos.filter((s) => clientes.has(s.hablante)).map((s) => s.texto);
  });
  const promesas = [fresco.e.datos['oferta.promesas']?.texto ?? ''].filter(Boolean);
  const marcadas = eleccion ? eleccion.presentacion.opciones.filter((o) => o.marcas.length > 0).map((o) => o.id) : [];
  return {
    permitidos: fresco.estrategia.permitidos, promesas, marcaPropia: fresco.inquilino.marca.nombre,
    marcasAjenas: otros.flatMap((o) => [o.marca.nombre, o.nombre]).filter((n) => n !== fresco.inquilino.marca.nombre),
    literalesDeTerceros: literales, eleccion: eleccion ? { opcion: eleccion.registro.opcion, cita: eleccion.registro.cita } : null,
    opcionesMarcadas: marcadas, huecos: fresco.diagnostico.letras.reduce((a, l) => a + l.huecos.length, 0),
    nombres: [fresco.inquilino.marca.nombre, fresco.inquilino.cliente.nombre, fresco.inquilino.nombre],
  };
}
