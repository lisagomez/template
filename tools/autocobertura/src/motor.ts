/**
 * El motor del Ejecutor: el agente de código del trío. Andamio → generador → corredor ↔ arreglo, todo
 * dentro del workspace de la tarea e intento.
 *
 * Dos lazos de arreglo (Fixer), uno dentro del otro:
 *  - dentro: si la corrida cae, la salida vuelve al generador, hasta `rondasMax` por intento;
 *  - fuera: si el Supervisor rechaza, el Orquestador reencarga con sus hallazgos en `observaciones`,
 *    hasta `intentos_max`, y al tope escala a una persona. Ese lazo ya es del trío y aquí no se repite.
 *
 * Lo que mide el motor viaja en `artefactos` y NO cuenta: el Supervisor vuelve a correr todo.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import type { EntradaMotor, Motor, SalidaMotor } from '../../trio/dist/index.js';
import { escribeAndamio, rutaValida } from './andamio.js';
import { mide, resumenDeFallas, TIMEOUT_DEFAULT_MS, type Medicion } from './corredor.js';
import type { Generador } from './generador.js';

export const RONDAS_DEFAULT = 3;

const esquemaContexto = z.looseObject({
  ruta: z.string().refine(rutaValida, 'ruta inválida'),
  prueba: z.string().refine(rutaValida, 'ruta de prueba inválida'),
  importa: z.string().min(1),
  fuente: z.string(),
  exportaciones: z.array(z.string()),
});

export interface OpcionesMotor {
  readonly generador: Generador;
  readonly rondasMax?: number;
  readonly timeoutMs?: number;
}

export function motorAutocobertura(o: OpcionesMotor): Motor {
  const rondasMax = o.rondasMax ?? RONDAS_DEFAULT;
  return {
    nombre: `autocobertura:${o.generador.nombre}`,
    async corre({ tarea, dir, medidor }: EntradaMotor): Promise<SalidaMotor> {
      const c = esquemaContexto.parse(tarea.contexto);
      escribeAndamio(dir, c);
      let previo: { codigo: string; fallas: string } | null = null;
      let m: Medicion | null = null;
      let rondas = 0;
      while (rondas < rondasMax) {
        rondas += 1;
        const codigo = await o.generador.genera({ ...c, observaciones: tarea.observaciones, previo }, medidor);
        writeFileSync(join(dir, c.prueba), codigo);
        m = await mide(dir, c.prueba, c.ruta, o.timeoutMs ?? TIMEOUT_DEFAULT_MS);
        if (m.verde) break;
        previo = { codigo, fallas: resumenDeFallas(m) };
      }
      const cob = m?.cobertura ?? null;
      return {
        artefactos: { generador: o.generador.nombre, rondas, verde: m?.verde ?? false, cobertura: cob ? { lineas: cob.lineas.pct, funciones: cob.funciones.pct, ramas: cob.ramas.pct } : null },
        notas: `${c.prueba}: ${rondas} ronda(s), ${m?.verde ? 'en verde' : 'en rojo'}${cob ? `, líneas ${cob.lineas.pct} %` : ''}`,
      };
    },
  };
}
