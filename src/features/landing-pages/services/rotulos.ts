/** Cómo se llama cada cosa del editor en la pantalla: campos, ajustes, figuras. */

export const ROTULOS_AJUSTE: Readonly<Record<string, string>> = {
  fondo: 'Fondo', espacio: 'Espacio', alineacion: 'Alineación', titular: 'Tamaño del titular', columnas: 'Columnas',
};

const VALORES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  fondo: { base: 'Claro', superficie: 'Superficie', sutil: 'Sutil', inverso: 'Oscuro' },
  espacio: { s: 'Compacto', m: 'Normal', l: 'Amplio' },
  alineacion: { izquierda: 'A la izquierda', centro: 'Al centro' },
  titular: { m: 'Mediano', l: 'Grande', xl: 'Muy grande' },
  columnas: { 1: 'Una', 2: 'Dos', 3: 'Tres' },
};

export const rotuloValor = (clave: string, valor: string | number) => VALORES[clave]?.[String(valor)] ?? String(valor);

export const FIGURAS: Readonly<Record<string, string>> = {
  documento: 'Documento', codigo: 'Código', conversacion: 'Conversación', lista: 'Lista', caja: 'Caja', plato: 'Plato', prenda: 'Prenda', sello: 'Sello',
};

const CAMPOS: Readonly<Record<string, string>> = {
  titular: 'Titular', bajada: 'Bajada', promesa: 'Promesa', titulo: 'Título', detalle: 'Detalle', pregunta: 'Pregunta', respuesta: 'Respuesta',
  'seo.titulo': 'Título en buscadores', 'seo.descripcion': 'Descripción en buscadores',
};

/** `items.2.titulo` → «Título»; `items.2` (una oferta) → «Promesa»; en la sección libre, «Lo que dice» y «Renglón 3». */
export function rotuloCampo(campo: string): string {
  if (CAMPOS[campo]) return CAMPOS[campo]!;
  if (/(^|\.)imagen\.alt$/.test(campo)) return 'Texto alternativo: lo que escucha quien no ve la foto';
  const renglon = /elementos\.\d+\.items\.(\d+)$/.exec(campo);
  if (renglon) return `Renglón ${Number(renglon[1]) + 1}`;
  if (/elementos\.\d+\.texto$/.test(campo)) return 'Lo que dice';
  const ultimo = campo.split('.').at(-1) ?? campo;
  return /^\d+$/.test(ultimo) ? 'Promesa' : CAMPOS[ultimo] ?? ultimo;
}

/** El elemento de la lista al que pertenece un campo, o `null` si es del bloque. */
export const elementoDe = (campo: string): number | null => {
  const m = /^items\.(\d+)/.exec(campo);
  return m ? Number(m[1]) : null;
};
