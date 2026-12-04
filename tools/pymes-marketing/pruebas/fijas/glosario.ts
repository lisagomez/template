/**
 * Entradas fijas para L10 (sin cambio silencioso): exportaciones del Administrador de anuncios con las trampas que el
 * glosario de Meta resuelve (frecuencia de varios días, resultados vacíos, clics en cero, tipos mezclados, una fila
 * por periodo con la frecuencia que da Meta). `salidas()` corre el código de pymes-marketing tal cual; su foto ANTES
 * de importar el glosario está en `glosario-antes.json` y la prueba `pruebas/glosario.ts` exige que toda diferencia
 * esté listada, con su porqué, en `tools/glosario-meta/fuentes/cambios.json`.
 */
import { leeAnuncios, campanas, senales, recomendaciones } from '../../dist/pulso/index.js';

const dia = (d: number) => new Date(Date.UTC(2026, 8, 1 + d)).toISOString().slice(0, 10);

/** 40 días por día: la forma más común de exportar. */
export function diario(): string {
  const f = ['Día,Nombre de la campaña,Importe gastado (MXN),Impresiones,Clics en el enlace,Resultados,Tipo de resultado,Frecuencia'];
  for (let d = 0; d < 40; d++) {
    f.push(`${dia(d)},A - Mensajes,"$120.00",2000,30,${d % 3 === 0 ? 2 : 1},Mensajes,${(1.5 + (d % 10) / 10).toFixed(1)}`);
    f.push(`${dia(d)},B - Ventas,"$200.00",2500,25,${d < 25 ? 1 : 0},Compras,${d >= 30 ? '3.4' : '2.2'}`);
    f.push(`${dia(d)},C - Alcance,"$60.00",6000,${d % 4 === 0 ? 0 : 6},,,2.8`);
    f.push(`${dia(d)},D - Mezcla,"$80.00",1500,40,1,${d % 2 ? 'Clientes potenciales' : 'Mensajes'},1.9`);
    f.push(`${dia(d)},E - Clics sin venta,"$90.00",1000,${d % 5 === 0 ? 0 : 30},0,Compras,1.4`);
    f.push(`${dia(d)},F - Fatiga,"$70.00",1800,22,2,Mensajes,${d >= 36 ? '3.5' : '2.6'}`);
  }
  return f.join('\n');
}

/** Una fila por campaña con el periodo entero: la frecuencia es la que Meta deduplicó en ese periodo. */
export function periodo(): string {
  return [
    'Inicio del informe,Fin del informe,Nombre de la campaña,Importe gastado (MXN),Impresiones,Clics en el enlace,Resultados,Tipo de resultado,Frecuencia',
    '2026-09-01,2026-10-10,P - Mensajes,"$4,800.00",80000,1200,52,Mensajes,3.6',
    '2026-09-01,2026-10-10,Q - Ventas,"$8,000.00",100000,1000,30,Compras,2.1',
  ].join('\n');
}

export function salidas() {
  const out: Record<string, unknown> = {};
  for (const [nombre, csv] of Object.entries({ diario: diario(), periodo: periodo() })) {
    const cs = campanas(leeAnuncios(csv));
    out[nombre] = { campanas: cs, senales: senales(cs), recomendaciones: recomendaciones(cs) };
  }
  return JSON.parse(JSON.stringify(out)) as Record<string, unknown>;
}
