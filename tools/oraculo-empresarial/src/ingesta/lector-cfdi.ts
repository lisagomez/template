/**
 * Lector determinista de CFDI XML (SAT v3.3 y v4.0).
 * Como establece la doctrina de Turno 25: si hay XML, el XML es el documento fiscal
 * y la fuente de verdad (no se adivina con LLM).
 */

export interface CfdiExtraido {
  esCfdi: boolean;
  version: string;
  uuid: string;
  serie: string;
  folio: string;
  fecha: string;
  tipoDeComprobante: 'I' | 'E' | 'P' | 'N' | 'T' | string;
  metodoPago: string;
  formaPago: string;
  moneda: string;
  subTotal: number;
  descuento: number;
  total: number;
  totalCentavos: number;
  emisor: { rfc: string; nombre: string; regimenFiscal: string };
  receptor: { rfc: string; nombre: string; usoCfdi: string };
  impuestosTrasladados: number;
  impuestosRetenidos: number;
  conceptos: {
    claveProdServ: string;
    cantidad: number;
    claveUnidad: string;
    descripcion: string;
    valorUnitario: number;
    importe: number;
  }[];
}

function extraerAtributo(tagXml: string, nombreAtributo: string): string {
  const regex = new RegExp(`\\b${nombreAtributo}\\s*=\\s*["']([^"']*)["']`, 'i');
  const m = tagXml.match(regex);
  return m ? decodificarEntidadesXml(m[1].trim()) : '';
}

function decodificarEntidadesXml(texto: string): string {
  return texto
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

export function parsearCfdiXml(contenidoXml: string): CfdiExtraido | null {
  if (!/<(?:cfdi:)?Comprobante\b/i.test(contenidoXml)) {
    return null;
  }

  const tagComprobante = contenidoXml.match(/<(?:cfdi:)?Comprobante\b[^>]*>/i)?.[0] ?? '';
  const tagEmisor = contenidoXml.match(/<(?:cfdi:)?Emisor\b[^>]*>/i)?.[0] ?? '';
  const tagReceptor = contenidoXml.match(/<(?:cfdi:)?Receptor\b[^>]*>/i)?.[0] ?? '';
  const tagTimbre = contenidoXml.match(/<(?:tfd:)?TimbreFiscalDigital\b[^>]*>/i)?.[0] ?? '';

  // Impuestos globales (último nodo cfdi:Impuestos con TotalImpuestosTrasladados o Retenidos)
  const tagsImpuestos = [...contenidoXml.matchAll(/<(?:cfdi:)?Impuestos\b[^>]*>/gi)].map((m) => m[0]);
  const tagImpuestoGlobal =
    tagsImpuestos.find(
      (t) => /TotalImpuestosTrasladados|TotalImpuestosRetenidos/i.test(t)
    ) ?? '';

  const conceptosMatches = [...contenidoXml.matchAll(/<(?:cfdi:)?Concepto\b[^>]*>/gi)];
  const conceptos = conceptosMatches.map((m) => {
    const t = m[0];
    return {
      claveProdServ: extraerAtributo(t, 'ClaveProdServ'),
      cantidad: Number(extraerAtributo(t, 'Cantidad') || '1'),
      claveUnidad: extraerAtributo(t, 'ClaveUnidad'),
      descripcion: extraerAtributo(t, 'Descripcion'),
      valorUnitario: Number(extraerAtributo(t, 'ValorUnitario') || '0'),
      importe: Number(extraerAtributo(t, 'Importe') || '0'),
    };
  });

  const total = Number(extraerAtributo(tagComprobante, 'Total') || '0');
  const subTotal = Number(extraerAtributo(tagComprobante, 'SubTotal') || '0');
  const descuento = Number(extraerAtributo(tagComprobante, 'Descuento') || '0');
  const version = extraerAtributo(tagComprobante, 'Version') || '4.0';
  const uuid = extraerAtributo(tagTimbre, 'UUID') || '';

  return {
    esCfdi: true,
    version,
    uuid,
    serie: extraerAtributo(tagComprobante, 'Serie'),
    folio: extraerAtributo(tagComprobante, 'Folio'),
    fecha: (extraerAtributo(tagComprobante, 'Fecha') || '').slice(0, 10),
    tipoDeComprobante: extraerAtributo(tagComprobante, 'TipoDeComprobante') || 'I',
    metodoPago: extraerAtributo(tagComprobante, 'MetodoPago'),
    formaPago: extraerAtributo(tagComprobante, 'FormaPago'),
    moneda: extraerAtributo(tagComprobante, 'Moneda') || 'MXN',
    subTotal,
    descuento,
    total,
    totalCentavos: Math.round(total * 100),
    emisor: {
      rfc: extraerAtributo(tagEmisor, 'Rfc').toUpperCase(),
      nombre: extraerAtributo(tagEmisor, 'Nombre') || extraerAtributo(tagEmisor, 'Rfc'),
      regimenFiscal: extraerAtributo(tagEmisor, 'RegimenFiscal'),
    },
    receptor: {
      rfc: extraerAtributo(tagReceptor, 'Rfc').toUpperCase(),
      nombre: extraerAtributo(tagReceptor, 'Nombre') || extraerAtributo(tagReceptor, 'Rfc'),
      usoCfdi: extraerAtributo(tagReceptor, 'UsoCFDI'),
    },
    impuestosTrasladados: Number(extraerAtributo(tagImpuestoGlobal, 'TotalImpuestosTrasladados') || '0'),
    impuestosRetenidos: Number(extraerAtributo(tagImpuestoGlobal, 'TotalImpuestosRetenidos') || '0'),
    conceptos,
  };
}
