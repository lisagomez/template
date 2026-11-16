/**
 * Contrato del Almacén Elástico del Oráculo Empresarial.
 * Diseñado para operar 100% en local sobre SQLite (node:sqlite) y migrar de forma
 * transparente a Cloudflare D1 (SQLite serverless) + Cloudflare R2 (Blobs).
 */

export type ModoAlmacen = 'local' | 'cloudflare' | 'hibrido';

export interface EntidadEmpresa {
  id: string;
  inquilino: string;
  tipo: string; // 'cliente' | 'proveedor' | 'producto' | 'empleado' | 'lote' | 'activo' | 'contacto' | string
  clave: string; // RFC, SKU, CURP, código o slug único
  nombre: string;
  estado: string;
  datos: Record<string, unknown>;
  origenArchivo: string;
  actualizadoEn: string;
}

export interface EventoEmpresa {
  id: string;
  inquilino: string;
  dominio: string; // 'finanzas' | 'ventas' | 'compras' | 'inventario' | 'operacion' | 'auditoria'
  tipo: string; // 'cfdi_ingreso' | 'cfdi_egreso' | 'venta' | 'gasto' | 'movimiento_stock' | 'cita'
  fecha: string;
  entidadId: string | null;
  entidadNombre: string | null;
  montoCentavos: number;
  moneda: string;
  concepto: string;
  datos: Record<string, unknown>;
  origenArchivo: string;
  huellaPrevia: string;
  huella: string;
  creadoEn: string;
}

export interface DocumentoEmpresa {
  id: string;
  inquilino: string;
  tipo: string; // 'cfdi_xml' | 'tabla_csv' | 'documento_md' | 'politica' | 'contrato' | 'pdf' | 'json' | 'otro'
  nombreArchivo: string;
  rutaOriginal: string;
  hashArchivo: string;
  tamanoBytes: number;
  fechaDocumento: string | null;
  emisorRfc: string | null;
  receptorRfc: string | null;
  totalCentavos: number | null;
  moneda: string | null;
  resumen: string;
  extraido: Record<string, unknown>;
  ingestadoEn: string;
}

export interface ReglaEmpresa {
  id: string;
  inquilino: string;
  dominio: string; // 'fiscal' | 'comercial' | 'rh' | 'operaciones' | 'sla' | 'seguridad' | 'general'
  codigo: string;
  titulo: string;
  condicion: string;
  veredicto: 'PERMITIDO' | 'PROHIBIDO' | 'REQUIERE_APROBACION' | 'OBLIGATORIO' | 'INFORMATIVO';
  explicacion: string;
  citaTextual: string;
  origenArchivo: string;
}

export interface TablaElasticaMeta {
  nombreTabla: string; // ej. 'tabla_ventas_2026'
  nombreOriginal: string;
  origenArchivo: string;
  columnas: { nombre: string; tipoSql: 'TEXT' | 'REAL' | 'INTEGER'; ejemplo: string }[];
  totalFilas: number;
  ingestadoEn: string;
}

export interface PropuestaFreno {
  id: string;
  inquilino: string;
  accion: string;
  descripcion: string;
  datosPropuestos: Record<string, unknown>;
  citaRequerida: string;
  huella: string;
  estado: 'PENDIENTE' | 'CONFIRMADA' | 'RECHAZADA';
  creadoEn: string;
  resueltoEn: string | null;
}

export interface ImpactoBusqueda {
  origenId: string;
  tipo: string; // 'documento' | 'entidad' | 'evento' | 'regla' | 'tabla'
  titulo: string;
  fragmento: string;
  origenArchivo: string;
  relevancia: number;
}

export interface RadiografiaEmpresa {
  inquilino: string;
  modoAlmacen: ModoAlmacen;
  rutaBaseDatos: string;
  resumenGeneral: {
    totalDocumentos: number;
    totalEntidades: number;
    totalEventos: number;
    totalReglas: number;
    totalTablasElasticas: number;
    propuestasPendientesFreno: number;
  };
  entidadesPorTipo: { tipo: string; cantidad: number }[];
  documentosPorTipo: { tipo: string; cantidad: number }[];
  finanzas: {
    ingresosCentavos: number;
    egresosCentavos: number;
    balanceNetoCentavos: number;
    ingresosFormateados: string;
    egresosFormateados: string;
    balanceFormateado: string;
    totalFacturasIngreso: number;
    totalFacturasEgreso: number;
    monedasDetectadas: string[];
  };
  topClientes: { clave: string; nombre: string; totalPesos: number; operaciones: number }[];
  topProveedores: { clave: string; nombre: string; totalPesos: number; operaciones: number }[];
  tablasDisponibles: TablaElasticaMeta[];
  dominioReglas: { dominio: string; cantidad: number }[];
  integridadCadenaEventos: {
    integra: boolean;
    eventosVerificados: number;
    ultimaHuella: string;
  };
}

export interface ConfigCloudflare {
  accountId: string;
  apiToken: string;
  d1DatabaseId: string;
  r2BucketName?: string;
}
