#!/usr/bin/env node
/**
 * La calibración del cerebro de anuncios (PRP-025, fase 3): n réplicas de clínicas con la verdad plantada y, por tipo y
 * por umbral, cuántas propuestas saldrían, cuántas contradicen la verdad y cuántas aciertan, con su banda del 90 %. El
 * laboratorio fija los umbrales al ver la tabla; este script no elige ninguno.
 *
 * Deja, además de las curvas, la huella de las observaciones de las primeras réplicas y la de sus curvas:
 * `pruebas/cerebro-calibracion.ts` las vuelve a correr y exige las dos (la medida y el barrido se reproducen sin repetir
 * las n réplicas).
 *
 *   node tools/growth-nova/evidencia/calibracion-cerebro.ts [--n 1000] [--semilla 25] [--salida <archivo>]
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cargaCatalogo, huellaDelCatalogo } from '../dist/cerebro/index.js';
import { huella } from '../dist/comun/huella.js';
import { CONTRATO_GROWTH_NOVA } from '../dist/contrato.js';
import {
  CANDIDATOS_DEL_PROTOTIPO, curvas, observaReplica, punto, REJILLA, semillaDeReplica, TAMANOS_CALIBRACION,
} from '../dist/laboratorio/calibracion-cerebro.js';

const arg = (nombre: string, omision: string) => { const i = process.argv.indexOf(`--${nombre}`); return i > 0 ? process.argv[i + 1]! : omision; };
const n = Number(arg('n', '1000')), semilla = Number(arg('semilla', '25'));
const salida = arg('salida', fileURLToPath(new URL('./calibracion-cerebro.json', import.meta.url)));
// 60 réplicas: entran campañas chicas sin los datos mínimos de pausar y de mover, y el barrido las ejercita.
const REPLICAS_DE_LA_HUELLA = 60;

const inicio = performance.now();
const obs = Array.from({ length: n }, (_, r) => observaReplica(semillaDeReplica(semilla, r)));
const tipos = curvas(obs);
const cat = cargaCatalogo();
const candidato = (k: string) => (k === 'frecuencia' ? CANDIDATOS_DEL_PROTOTIPO.frecuencia : k === 'diferencia' ? CANDIDATOS_DEL_PROTOTIPO.diferencia : CANDIDATOS_DEL_PROTOTIPO.prob);

const evidencia = {
  prp: 'PRP-025', fase: 3, medido: new Date().toISOString(), segundos: Math.round((performance.now() - inicio) / 100) / 10,
  n, semilla, muestras: 4000, tamanos: TAMANOS_CALIBRACION, rejilla: REJILLA,
  metodo: {
    replicas: 'en cada réplica, una clínica con otros parámetros plantados (clinicaAleatoria: anuncios del mismo conjunto entre 35 % menos y 35 % más, cansancio en la mitad de los A y la cuarta parte de los B, asistencia U(0.55, 0.9), lo cobrado por cada mil cerca entre conjuntos) y otros títulos (titulosAleatorios: ruido, correlación o causa, un tercio cada uno); la semilla de la réplica r es semilla + 7919·(r + 1)',
    medida: 'lo mismo que el cerebro en producción: src/cerebro/medidas.ts con la semilla 1 y 4,000 muestras del contrato, sobre las últimas 4 semanas (2 por lado para el cansancio)',
    propuesta: 'con un umbral, la propuesta sale si su regla lo alcanza entero, como «alcanza» en src/cerebro/reglas.ts (pausar también pide la regla del kernel y datos mínimos; mover compara solo conjuntos con 10 contactos y 10 pacientes, el mínimo del kernel, y pide un monto de al menos un peso)',
    tasas: 'dañina = dañinas ÷ propuestas (de lo que saldría, cuánto contradice la verdad); útil = útiles ÷ oportunidades (de lo que hay que encontrar, cuánto encuentra)',
    banda: 'intervalo del 90 % de Jeffreys, Beta(½ + x, ½ + n − x); con x = 0 el límite de abajo es 0, y con x = n el de arriba es 1 (Brown, Cai y DasGupta, 2001)',
    cero: 'el umbral 0 es la contraprueba: sin umbral, la tasa dañina tiene que subir',
    prototipo: 'los valores del prototipo (90 %, 3.5 vistas, 15 %) se muestran para comparar, no son una propuesta',
  },
  versiones: { node: process.version, growthNova: CONTRATO_GROWTH_NOVA.version, catalogo: { version: cat.version, huella: huellaDelCatalogo(cat) } },
  reproducible: { replicas: REPLICAS_DE_LA_HUELLA, huella: huella(obs.slice(0, REPLICAS_DE_LA_HUELLA)), huellaCurvas: huella(curvas(obs.slice(0, REPLICAS_DE_LA_HUELLA))) },
  tipos,
  contraprueba: tipos.map((c) => {
    const claves = Object.keys(c.curva[0]!.umbral);
    return { tipo: c.tipo, cero: punto(c, Object.fromEntries(claves.map((k) => [k, 0]))), prototipo: punto(c, Object.fromEntries(claves.map((k) => [k, candidato(k)]))) };
  }),
};
writeFileSync(salida, `${JSON.stringify(evidencia, null, 2)}\n`);

const pct = (t: { media: number; banda: readonly [number, number] } | null) => (t ? `${(t.media * 100).toFixed(1)} % [${(t.banda[0] * 100).toFixed(1)}–${(t.banda[1] * 100).toFixed(1)}]` : '—');
for (const c of tipos) {
  console.log(`\n${c.tipo} (casos ${c.casos}, oportunidades ${c.oportunidades})`);
  for (const p of c.curva) console.log(`  ${JSON.stringify(p.umbral).padEnd(36)} propuestas ${String(p.propuestas).padStart(5)}  dañina ${pct(p.tasaDanina).padEnd(22)} útil ${pct(p.tasaUtil)}`);
}
console.log(`\n${n} réplicas en ${evidencia.segundos} s → ${salida}`);
