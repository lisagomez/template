#!/usr/bin/env node
/**
 * El seguimiento del cerebro contra la verdad plantada (PRP-025, fase 6). Son n réplicas del lazo dinámico, de la semana 4
 * a la 10, con clínicas aleatorias, la política de medida y, en un tercio, una temporada. De cada réplica se mide:
 *  - «aplicada» donde el export la muestra, frente a lo plantado;
 *  - el resultado de cada orden con su métrica plantada, frente al lado de la regla en que cae la verdad, con cada nivel
 *    del rango.
 * El laboratorio fija el nivel al ver la tabla; este script no elige ninguno.
 *
 * Deja la huella de las observaciones de las primeras réplicas: `pruebas/cerebro-lazo.ts` las vuelve a correr y la exige.
 *
 *   node tools/growth-nova/evidencia/seguimiento-cerebro.ts [--n 200] [--semilla 61] [--salida <archivo>]
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cargaCatalogo, huellaDelCatalogo } from '../dist/cerebro/index.js';
import { huella } from '../dist/comun/huella.js';
import { CONTRATO_GROWTH_NOVA } from '../dist/contrato.js';
import { semillaDeReplica } from '../dist/laboratorio/calibracion-cerebro.js';
import { mideSeguimiento, NIVELES_MEDIDOS, observaLazo, TAMANOS_SEGUIMIENTO } from '../dist/laboratorio/lazo-cerebro.js';

const arg = (nombre: string, omision: string) => { const i = process.argv.indexOf(`--${nombre}`); return i > 0 ? process.argv[i + 1]! : omision; };
const n = Number(arg('n', '200')), semilla = Number(arg('semilla', '61'));
const salida = arg('salida', fileURLToPath(new URL('./seguimiento-cerebro.json', import.meta.url)));
// Cinco réplicas: entran pausas aplicadas a tiempo, tarde y sin aplicar, y la asistencia; la prueba las corre en segundos.
const REPLICAS_DE_LA_HUELLA = 5;

const inicio = performance.now();
const obs = Array.from({ length: n }, (_, r) => observaLazo(semillaDeReplica(semilla, r)));
const medida = mideSeguimiento(obs);
const cat = cargaCatalogo();

const evidencia = {
  prp: 'PRP-025', fase: 6, medido: new Date().toISOString(), segundos: Math.round((performance.now() - inicio) / 100) / 10,
  n, semilla, muestras: 4000, tamanos: TAMANOS_SEGUIMIENTO, niveles: NIVELES_MEDIDOS,
  metodo: {
    replicas: 'en cada réplica, una clínica aleatoria (clinicaAleatoria, como en la calibración) y, en un tercio de ellas, una temporada que nadie ordenó (los contactos y los clics de todos los anuncios por 0.6 a 1.2, desde una semana al azar entre la 5 y la 9); la semilla de la réplica r es semilla + 7919·(r + 1)',
    lazo: 'de la semana 4 a la 10, cada semana: los tres lotes por preparaLote, las propuestas por propuestasDeLotes con el catálogo del repo, el supervisor (una semana que no pasa detiene la medida), las decisiones de la política de medida y lo aplicado plantado en la clínica desde el lunes de revisión (o tres días después). La orden vence con su lote (30 días)',
    politica: 'con los bits de la huella de cada propuesta para aprobar: una de cada seis se rechaza, otra se aprueba y no se aplica, y las demás se aplican, una de cada cuatro a media semana; la de asistencia, con un efecto entre 0.55 y 0.95',
    verdad: 'verdadDeLaSemana: el valor plantado de la métrica de cada regla en su semana de revisión (contactos por cada mil del conjunto, con el gasto esperado de cada anuncio; asistencia de toda la agenda, con las citas esperadas de cada fuente), y si el export ya puede mostrar la orden aplicada (una semana entera después de aplicarla)',
    aplicada: 'aciertos = lecturas «si» o «no» que coinciden con lo plantado, donde el export lo muestra (pausar, mover y bajar); «no se puede saber» y «todavía no» se cuentan aparte',
    veredicto: 'por orden con su métrica plantada (pausar y asistencia), el primer resultado que no está pendiente; «al revés» es un «se sostiene» o un «se refuta» del lado contrario al de la verdad',
    banda: 'intervalo del 90 % de Jeffreys, Beta(½ + x, ½ + n − x); con x = 0 el límite de abajo es 0, y con x = n el de arriba es 1 (Brown, Cai y DasGupta, 2001)',
    sinRango: 'la contraprueba: con la mediana sola frente al umbral, sin rango, todo es concluyente y la tasa al revés tiene que subir',
  },
  versiones: { node: process.version, growthNova: CONTRATO_GROWTH_NOVA.version, catalogo: { version: cat.version, huella: huellaDelCatalogo(cat) } },
  reproducible: { replicas: REPLICAS_DE_LA_HUELLA, huella: huella(obs.slice(0, REPLICAS_DE_LA_HUELLA)) },
  medida,
};
writeFileSync(salida, `${JSON.stringify(evidencia, null, 2)}\n`);

const pct = (t: { media: number; banda: readonly [number, number] } | null) => (t ? `${(t.media * 100).toFixed(1)} % [${(t.banda[0] * 100).toFixed(1)}–${(t.banda[1] * 100).toFixed(1)}]` : '—');
const a = medida.aplicada;
console.log(`aplicada: ${a.aciertos} de ${a.lecturas} (${pct(a.tasa)}); no se puede saber ${a.noSePuede}; todavía no ${a.todaviaNo}`);
console.log(`órdenes con métrica plantada: ${medida.veredictos.ordenes}`);
for (const v of medida.veredictos.porNivel) {
  console.log(`  nivel ${v.nivel}: del lado ${v.delLado}, al revés ${v.alReves}, no concluyentes ${v.noConcluyentes} · al revés/órdenes ${pct(v.tasaAlReves)} · al revés/concluyentes ${pct(v.tasaAlRevesDeConcluyentes)} · concluyentes ${pct(v.tasaConcluyente)}`);
}
console.log(`  sin rango: al revés ${medida.veredictos.sinRango.alReves} (${pct(medida.veredictos.sinRango.tasaAlReves)})`);
console.log(`\n${n} réplicas en ${evidencia.segundos} s → ${salida}`);
