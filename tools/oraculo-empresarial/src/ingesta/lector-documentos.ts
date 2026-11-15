/**
 * Lector de documentos de texto, manuales, contratos y políticas (.md, .txt, .json, .yaml, .pdf).
 * - Fragmenta por secciones encabezadas para indexarlas en FTS5 con cita exacta.
 * - Extrae reglas de negocio deterministas para el Grafo de Reglas cuando detecta
 *   políticas, límites, SLAs, restricciones o lineamientos.
 */
import { basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import type { ReglaEmpresa } from '../almacen/tipos.ts';

export interface DocumentoTextoProcesado {
  resumen: string;
  fragmentos: { titulo: string; contenido: string }[];
  reglasExtraidas: Omit<ReglaEmpresa, 'id' | 'inquilino'>[];
}

export function extraerTextoPdfLocal(rutaPdf: string): string {
  // Intentar pdftotext si existe en el sistema; si no, extraer cadenas legibles del binario PDF
  try {
    const out = execFileSync('pdftotext', [rutaPdf, '-'], { encoding: 'utf8', timeout: 5000 });
    if (out && out.trim().length > 20) return out;
  } catch {
    // Fallback determinista: extraer bloques de texto entre paréntesis o streams ASCII legibles
  }
  try {
    const out = execFileSync('strings', ['-n', '6', rutaPdf], { encoding: 'utf8', timeout: 5000 });
    return out
      .split('\n')
      .filter((l) => /[a-zA-ZáéíóúÁÉÍÓÚñÑ]{3,}/.test(l) && !/^(\/Type|\/Font|\/Filter|\/Length|obj|endobj|stream|endstream)/.test(l.trim()))
      .slice(0, 400)
      .join('\n');
  } catch {
    return `Archivo PDF registrado: ${basename(rutaPdf)}`;
  }
}

export function procesarDocumentoTexto(
  nombreArchivo: string,
  rutaOriginal: string,
  contenido: string
): DocumentoTextoProcesado {
  const lineas = contenido.replace(/\r\n/g, '\n').split('\n');
  const fragmentos: { titulo: string; contenido: string }[] = [];
  const reglasExtraidas: Omit<ReglaEmpresa, 'id' | 'inquilino'>[] = [];

  let tituloActual = 'Introducción';
  let bufferActual: string[] = [];

  const volcarSeccion = () => {
    const texto = bufferActual.join('\n').trim();
    if (texto.length > 0) {
      fragmentos.push({ titulo: tituloActual, contenido: texto });
      extraerReglasDeSeccion(nombreArchivo, rutaOriginal, tituloActual, texto, reglasExtraidas);
    }
    bufferActual = [];
  };

  for (const linea of lineas) {
    const matchHeader = linea.match(/^(#{1,4})\s+(.+)$/);
    if (matchHeader) {
      volcarSeccion();
      tituloActual = matchHeader[2].trim();
    } else {
      bufferActual.push(linea);
    }
  }
  volcarSeccion();

  // Si un documento grande no tenía encabezados Markdown, partir en bloques de ~1200 caracteres
  if (fragmentos.length === 1 && fragmentos[0].contenido.length > 1500) {
    const textoTotal = fragmentos[0].contenido;
    fragmentos.length = 0;
    const parrafos = textoTotal.split(/\n\s*\n/);
    let acum = '';
    let parte = 1;
    for (const p of parrafos) {
      if ((acum + '\n\n' + p).length > 1200 && acum.length > 0) {
        fragmentos.push({ titulo: `Sección ${parte++}`, contenido: acum.trim() });
        acum = p;
      } else {
        acum = acum ? `${acum}\n\n${p}` : p;
      }
    }
    if (acum.trim()) {
      fragmentos.push({ titulo: `Sección ${parte}`, contenido: acum.trim() });
    }
  }

  const titulos = fragmentos.map((f) => f.titulo).slice(0, 6).join(' · ');
  const primeraLinea = lineas.find((l) => l.trim().length > 10 && !l.startsWith('#'))?.trim() ?? '';
  const resumen = `${nombreArchivo} (${fragmentos.length} secciones: ${titulos}). ${primeraLinea.slice(0, 220)}`;

  return { resumen, fragmentos, reglasExtraidas };
}

function inferirDominio(texto: string, nombreArchivo: string): string {
  const fuente = `${nombreArchivo} ${texto}`.toLowerCase();
  if (/sat|cfdi|deducib|impuesto|iva|isr|fiscal|69-b|factura/i.test(fuente)) return 'fiscal';
  if (/sla|soporte|incidencia|ticket|severidad|respuesta/i.test(fuente)) return 'sla';
  if (/descuento|venta|comision|cliente|precio|cotizacion|credito|cobranza/i.test(fuente)) return 'comercial';
  if (/vacacion|nomina|empleado|viatico|reembolso|rh|permiso|horario/i.test(fuente)) return 'rh';
  if (/inventario|almacen|caducidad|lote|merma|recepcion|proveedor|compra/i.test(fuente)) return 'operaciones';
  if (/seguridad|acceso|contraseña|secreto|respaldo|privacidad|datos/i.test(fuente)) return 'seguridad';
  return 'general';
}

function inferirVeredicto(texto: string): ReglaEmpresa['veredicto'] {
  const t = texto.toUpperCase();
  if (/\b(PROHIBIDO|NO PERMITIDO|NO ES DEDUCIBLE|RECHAZAR|BLOQUEAR|NUNCA|JAMAS|JAMÁS)\b/.test(t)) {
    return 'PROHIBIDO';
  }
  if (/\b(REQUIERE APROBACION|REQUIERE APROBACIÓN|REQUIERE AUTORIZACION|REQUIERE AUTORIZACIÓN|PREVIA AUTORIZACION|COMITE|COMITÉ|FIRMA DE)\b/.test(t)) {
    return 'REQUIERE_APROBACION';
  }
  if (/\b(OBLIGATORIO|DEBE|DEBERÁ|INDISPENSABLE|REQUISITO|EXIGE|SIEMPRE)\b/.test(t)) {
    return 'OBLIGATORIO';
  }
  if (/\b(PERMITIDO|AUTORIZADO|DEDUCIBLE|ACEPTADO|VÁLIDO|VALIDO)\b/.test(t)) {
    return 'PERMITIDO';
  }
  return 'INFORMATIVO';
}

function extraerReglasDeSeccion(
  nombreArchivo: string,
  rutaOriginal: string,
  tituloSeccion: string,
  textoSeccion: string,
  destino: Omit<ReglaEmpresa, 'id' | 'inquilino'>[]
): void {
  const lineas = textoSeccion.split('\n');
  const prefijoArchivo = basename(nombreArchivo).replace(/\.[^.]+$/, '').toUpperCase().slice(0, 6);

  for (const linea of lineas) {
    const limpia = linea.trim();
    if (limpia.length < 20) continue;

    // Patrón 1: Regla explícita tipo "- [REG-01] ...", "- **[REG-01]** ..." o "- **R-01**: ..."
    const matchExplicito = limpia.match(
      /^[-*•]?\s*(?:\*\*\[([A-Z0-9_-]{3,20})\]\*\*|\[([A-Z0-9_-]{3,20})\]|\*\*([A-Z]{1,5}-\d{1,4})\*\*)\s*[:\-–—]?\s*(.+)$/i
    );
    if (matchExplicito) {
      const codigo = (matchExplicito[1] || matchExplicito[2] || matchExplicito[3]).toUpperCase();
      const cuerpo = matchExplicito[4].trim();
      destino.push({
        dominio: inferirDominio(`${tituloSeccion} ${cuerpo}`, nombreArchivo),
        codigo,
        titulo: `${tituloSeccion} — ${cuerpo.slice(0, 70)}`,
        condicion: tituloSeccion,
        veredicto: inferirVeredicto(cuerpo),
        explicacion: cuerpo,
        citaTextual: limpia,
        origenArchivo: rutaOriginal,
      });
      continue;
    }

    // Patrón 2: Viñetas normativas con palabras clave de política/regla/límite
    if (
      /^[-*•]\s+/.test(limpia) &&
      /\b(prohibido|obligatorio|deducible|autorizaci[oó]n|aprobaci[oó]n|l[ií]mite|tope|m[aá]ximo|m[ií]nimo|plazo|sla|penalizaci[oó]n|descuento|cr[eé]dito|69-b|cfdi)\b/i.test(
        limpia
      )
    ) {
      const textoSinVineta = limpia.replace(/^[-*•]\s+/, '').trim();
      const indice = destino.length + 1;
      const codigo = `${prefijoArchivo}-${String(indice).padStart(2, '0')}`;
      destino.push({
        dominio: inferirDominio(`${tituloSeccion} ${textoSinVineta}`, nombreArchivo),
        codigo,
        titulo: `${tituloSeccion}: ${textoSinVineta.slice(0, 65)}`,
        condicion: tituloSeccion,
        veredicto: inferirVeredicto(textoSinVineta),
        explicacion: textoSinVineta,
        citaTextual: textoSinVineta,
        origenArchivo: rutaOriginal,
      });
    }
  }
}
