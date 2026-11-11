/**
 * La hoja de contactos para quien los atiende (C3 T-12). Toda celda va entre comillas, y la que empieza con `=`, `+`,
 * `-`, `@`, tabulador o retorno se neutraliza con un apóstrofo: una hoja de cálculo no la ejecuta como fórmula.
 * Lleva BOM para que Excel lea los acentos.
 */
import { UTM, type Contacto } from './puerto.js';

const PELIGROSO = /^[=+\-@\t\r]/;

function celda(v: string | number | null): string {
  const t = v === null ? '' : String(v);
  const segura = PELIGROSO.test(t) ? `'${t}` : t;
  return `"${segura.replace(/"/g, '""')}"`;
}

const ENCABEZADO = ['Nombre', 'Correo', 'WhatsApp o teléfono', 'Empresa', 'Primer envío', 'Último envío', 'Envíos', 'Landing del último envío', ...UTM, 'Aviso aceptado', 'Finalidad'];

export function aCsv(contactos: readonly Contacto[]): string {
  const filas = contactos.map((c) => {
    const u = c.envios[c.envios.length - 1]!;
    return [c.nombre, c.correo, c.telefono, c.empresa, c.creado, c.ultimoEnvio, c.envios.length, u.landing, ...UTM.map((k) => u.utm[k] ?? null), u.aviso, u.finalidad];
  });
  return `﻿${[ENCABEZADO, ...filas].map((f) => f.map(celda).join(',')).join('\r\n')}\r\n`;
}
