/**
 * El registro por clip (RF-10, RF-11, RF-13 a RF-19): un archivo de solo anexar, una línea por hecho.
 *
 * Tres clases de línea: el intento (lo escribe el motor del Ejecutor antes de devolver nada), el
 * juicio (lo que dijo el Supervisor, leído de la traza) y el cierre de la toma (válida, fallida tras
 * su reintento, o detenida por el tope). Todo informe se recalcula desde aquí y desde el libro de
 * gasto; una línea que no valida tumba la lectura, no se salta.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { z } from 'zod';
import { cierre, intento, juicio, type Cierre, type Intento, type Juicio } from './tipos.js';

const linea = z.discriminatedUnion('clase', [
  z.object({ clase: z.literal('intento'), dato: intento }),
  z.object({ clase: z.literal('juicio'), dato: juicio }),
  z.object({ clase: z.literal('cierre'), dato: cierre }),
]);
type Linea = z.infer<typeof linea>;

export class RegistroInvalido extends Error {
  override readonly name = 'RegistroInvalido';
}

export interface Leido {
  readonly intentos: Intento[];
  readonly juicios: Juicio[];
  readonly cierres: Cierre[];
}

export class Registro {
  readonly ruta: string;
  constructor(ruta: string) {
    this.ruta = ruta;
    mkdirSync(dirname(ruta), { recursive: true });
  }

  private anexa(l: Linea): void {
    const r = linea.safeParse(l);
    if (!r.success) throw new RegistroInvalido(`no se anota una línea inválida: ${r.error.issues[0]?.path.join('.') ?? ''} ${r.error.issues[0]?.message ?? ''}`);
    appendFileSync(this.ruta, `${JSON.stringify(r.data)}\n`);
  }

  intento(i: Intento): void { this.anexa({ clase: 'intento', dato: i }); }
  juicio(j: Juicio): void { this.anexa({ clase: 'juicio', dato: j }); }
  cierre(c: Cierre): void { this.anexa({ clase: 'cierre', dato: c }); }

  lee(): Leido {
    const salida: Leido = { intentos: [], juicios: [], cierres: [] };
    if (!existsSync(this.ruta)) return salida;
    readFileSync(this.ruta, 'utf8').split('\n').filter(Boolean).forEach((t, n) => {
      const r = linea.safeParse(JSON.parse(t));
      if (!r.success) throw new RegistroInvalido(`línea ${n + 1}: ${r.error.issues[0]?.message ?? 'inválida'}`);
      if (r.data.clase === 'intento') salida.intentos.push(r.data.dato);
      else if (r.data.clase === 'juicio') salida.juicios.push(r.data.dato);
      else salida.cierres.push(r.data.dato);
    });
    return salida;
  }
}
