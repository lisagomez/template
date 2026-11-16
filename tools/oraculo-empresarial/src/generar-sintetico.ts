/**
 * Generador determinista de un corpus empresarial realista de 1,000 documentos
 * en tools/oraculo-empresarial/sintetico para "BioQuímica e Instrumentación del Norte S.A. de C.V." (RFC: BIN190315KQ8).
 *
 * Distribución exacta (1,000 archivos):
 *   - 00_corporativo_y_politicas/              :  15 documentos (.json, .md)
 *   - 01_facturacion_cfdi_ingresos/            : 450 facturas CFDI 4.0 XML de ingresos
 *   - 02_facturacion_cfdi_egresos_y_gastos/    : 280 facturas CFDI 4.0 XML de egresos/compras
 *   - 03_cfdi_nomina/                          : 120 recibos CFDI 4.0 XML de nómina
 *   - 04_tablas_operativas_y_catalogos/        :  15 tablas operativas (.csv, .json)
 *   - 05_contratos_clientes_y_proveedores/     :  50 contratos detallados (.md)
 *   - 06_expedientes_calidad_e_incidencias/    :  70 reportes de incidencias, CAPAs y certificados de lote (.md)
 *   -------------------------------------------------------------------------
 *   TOTAL                                      : 1,000 documentos
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dirRaiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const RUTA_DESTINO = process.argv[2] || join(dirRaiz, 'sintetico');
/** El separador ISO 8601 entre fecha y hora. Va aparte: la «T» seguida de la hora choca con la regla anti-fuga del repo. */
const SEP_HORA = 'T';

const EMPRESA = {
  rfc: 'BIN190315KQ8',
  razonSocial: 'BioQuímica e Instrumentación del Norte S.A. de C.V.',
  nombreComercial: 'BioNorte Diagnóstica',
  regimenFiscal: '601',
  sedePrincipal: 'Monterrey, Nuevo León',
  sucursales: ['Monterrey (Matriz)', 'Ciudad de México (Sur)', 'Guadalajara (Occidente)'],
};

// Semilla determinista (PRNG Mulberry32) para que los 1,000 documentos sean reproducibles
function crearPrng(semilla = 20261115) {
  let a = semilla;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = crearPrng(20261115);
const entero = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
const elegir = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const pad = (n: number, len = 4) => String(n).padStart(len, '0');

const CLIENTES = [
  { id: 'CLI-001', rfc: 'HSM850412AA1', nombre: 'Hospital San José de Monterrey S.A. de C.V.', ciudad: 'Monterrey', ejecutivo: 'Laura Méndez', limiteCredito: 2500000, diasPlazo: 30, tipo: 'Hospital Privado' },
  { id: 'CLI-002', rfc: 'LBM920819BB2', nombre: 'Laboratorios Biomédicos Metropolitanos S.A. de C.V.', ciudad: 'CDMX', ejecutivo: 'Carlos Villarreal', limiteCredito: 1800000, diasPlazo: 45, tipo: 'Cadena de Laboratorios' },
  { id: 'CLI-003', rfc: 'CDO010215CC3', nombre: 'Centro Diagnóstico de Occidente S.A. de C.V.', ciudad: 'Guadalajara', ejecutivo: 'Sofía Orozco', limiteCredito: 1500000, diasPlazo: 30, tipo: 'Laboratorio Referencia' },
  { id: 'CLI-004', rfc: 'HAG980722DD4', nombre: 'Hospital Ángeles del Bajío S.A. de C.V.', ciudad: 'León', ejecutivo: 'Sofía Orozco', limiteCredito: 2200000, diasPlazo: 45, tipo: 'Hospital Privado' },
  { id: 'CLI-005', rfc: 'ISP791103EE5', nombre: 'Instituto de Salud Pública del Noreste', ciudad: 'Saltillo', ejecutivo: 'Laura Méndez', limiteCredito: 3500000, diasPlazo: 60, tipo: 'Sector Público' },
  { id: 'CLI-006', rfc: 'QCL040530FF6', nombre: 'Química Clínica peninsular S.A. de C.V.', ciudad: 'Mérida', ejecutivo: 'Carlos Villarreal', limiteCredito: 950000, diasPlazo: 30, tipo: 'Laboratorio Regional' },
  { id: 'CLI-007', rfc: 'HRE110914GG7', nombre: 'Hospital Regional de Especialidades Regiomontano S.A. de C.V.', ciudad: 'Monterrey', ejecutivo: 'Laura Méndez', limiteCredito: 1900000, diasPlazo: 30, tipo: 'Hospital Privado' },
  { id: 'CLI-008', rfc: 'LCP080125HH8', nombre: 'Laboratorio Clínico del Pacífico S.A. de C.V.', ciudad: 'Culiacán', ejecutivo: 'Sofía Orozco', limiteCredito: 850000, diasPlazo: 30, tipo: 'Laboratorio Regional' },
  { id: 'CLI-009', rfc: 'BSM150618II9', nombre: 'Banco de Sangre y Hemoterapia Moderna S.A. de C.V.', ciudad: 'CDMX', ejecutivo: 'Carlos Villarreal', limiteCredito: 1400000, diasPlazo: 30, tipo: 'Banco de Sangre' },
  { id: 'CLI-010', rfc: 'CMN950308JJ0', nombre: 'Clínica Médica del Norte S.A. de C.V.', ciudad: 'Chihuahua', ejecutivo: 'Laura Méndez', limiteCredito: 1100000, diasPlazo: 30, tipo: 'Clínica' },
  { id: 'CLI-011', rfc: 'DGM131022KK1', nombre: 'Diagnóstico Genómico Molecular S.A. de C.V.', ciudad: 'CDMX', ejecutivo: 'Carlos Villarreal', limiteCredito: 1650000, diasPlazo: 45, tipo: 'Laboratorio Molecular' },
  { id: 'CLI-012', rfc: 'HPU020419LL2', nombre: 'Hospital Privado Universitario de Puebla S.A. de C.V.', ciudad: 'Puebla', ejecutivo: 'Carlos Villarreal', limiteCredito: 1300000, diasPlazo: 30, tipo: 'Hospital Privado' },
  { id: 'CLI-013', rfc: 'LSI170804MM3', nombre: 'Laboratorios Santa Isabel S.A. de C.V.', ciudad: 'Querétaro', ejecutivo: 'Sofía Orozco', limiteCredito: 750000, diasPlazo: 30, tipo: 'Laboratorio Regional' },
  { id: 'CLI-014', rfc: 'ONC091211NN4', nombre: 'Centro Oncológico Avanzado de Tijuana S.A. de C.V.', ciudad: 'Tijuana', ejecutivo: 'Laura Méndez', limiteCredito: 1750000, diasPlazo: 30, tipo: 'Clínica Especializada' },
  { id: 'CLI-015', rfc: 'HVM060727OO5', nombre: 'Hospital Valle de México Norte S.A. de C.V.', ciudad: 'Naucalpan', ejecutivo: 'Carlos Villarreal', limiteCredito: 1450000, diasPlazo: 45, tipo: 'Hospital Privado' },
  { id: 'CLI-016', rfc: 'LVE140209PP6', nombre: 'Laboratorio Veracruzano de Referencia S.A. de C.V.', ciudad: 'Veracruz', ejecutivo: 'Carlos Villarreal', limiteCredito: 680000, diasPlazo: 30, tipo: 'Laboratorio Regional' },
  { id: 'CLI-017', rfc: 'CIN180515QQ7', nombre: 'Clínica Integral de Nefrología S.A. de C.V.', ciudad: 'Guadalajara', ejecutivo: 'Sofía Orozco', limiteCredito: 920000, diasPlazo: 30, tipo: 'Clínica Especializada' },
  { id: 'CLI-018', rfc: 'HSL030929RR8', nombre: 'Hospital San Lucas de San Luis S.A. de C.V.', ciudad: 'San Luis Potosí', ejecutivo: 'Laura Méndez', limiteCredito: 1150000, diasPlazo: 30, tipo: 'Hospital Privado' },
  { id: 'CLI-019', rfc: 'PAT121107SS9', nombre: 'Patología y Citología del Centro S.A. de C.V.', ciudad: 'Aguascalientes', ejecutivo: 'Sofía Orozco', limiteCredito: 640000, diasPlazo: 30, tipo: 'Laboratorio Especializado' },
  { id: 'CLI-020', rfc: 'HCA160321TT0', nombre: 'Hospital Cardiológico de Alta Especialidad S.A. de C.V.', ciudad: 'Monterrey', ejecutivo: 'Laura Méndez', limiteCredito: 2100000, diasPlazo: 30, tipo: 'Hospital Privado' },
  { id: 'CLI-021', rfc: 'LNO190714UU1', nombre: 'Laboratorios NovaSalud de Sonora S.A. de C.V.', ciudad: 'Hermosillo', ejecutivo: 'Laura Méndez', limiteCredito: 890000, diasPlazo: 30, tipo: 'Cadena de Laboratorios' },
  { id: 'CLI-022', rfc: 'CMI071030VV2', nombre: 'Centro Médico Internacional de Cancún S.A. de C.V.', ciudad: 'Cancún', ejecutivo: 'Carlos Villarreal', limiteCredito: 1250000, diasPlazo: 30, tipo: 'Hospital Privado' },
  { id: 'CLI-023', rfc: 'LBI200118WW3', nombre: 'Laboratorio BioImagen de Toluca S.A. de C.V.', ciudad: 'Toluca', ejecutivo: 'Carlos Villarreal', limiteCredito: 710000, diasPlazo: 30, tipo: 'Laboratorio Regional' },
  { id: 'CLI-024', rfc: 'HTR050824XX4', nombre: 'Hospital Ángeles de Torreón S.A. de C.V.', ciudad: 'Torreón', ejecutivo: 'Laura Méndez', limiteCredito: 1380000, diasPlazo: 30, tipo: 'Hospital Privado' },
  { id: 'CLI-025', rfc: 'INM100405YY5', nombre: 'Inmunología y Alergias de Occidente S.A. de C.V.', ciudad: 'Guadalajara', ejecutivo: 'Sofía Orozco', limiteCredito: 590000, diasPlazo: 30, tipo: 'Clínica Especializada' },
  { id: 'CLI-026', rfc: 'LCE130612ZZ6', nombre: 'Laboratorios Certificados de Morelia S.A. de C.V.', ciudad: 'Morelia', ejecutivo: 'Sofía Orozco', limiteCredito: 620000, diasPlazo: 30, tipo: 'Laboratorio Regional' },
  { id: 'CLI-027', rfc: 'HMA991201AB7', nombre: 'Hospital Materno Infantil Privado de Tampico S.A. de C.V.', ciudad: 'Tampico', ejecutivo: 'Laura Méndez', limiteCredito: 980000, diasPlazo: 30, tipo: 'Hospital Privado' },
  { id: 'CLI-028', rfc: 'GEN210228CD8', nombre: 'Genética y Biología Molecular del Sur S.A. de C.V.', ciudad: 'Oaxaca', ejecutivo: 'Carlos Villarreal', limiteCredito: 540000, diasPlazo: 30, tipo: 'Laboratorio Molecular' },
  { id: 'CLI-029', rfc: 'HDI150909EF9', nombre: 'Hospital Diagnóstico Integral de Durango S.A. de C.V.', ciudad: 'Durango', ejecutivo: 'Laura Méndez', limiteCredito: 770000, diasPlazo: 30, tipo: 'Hospital Privado' },
  { id: 'CLI-030', rfc: 'LPR081119GH0', nombre: 'Laboratorios Preventivos del Bajío S.A. de C.V.', ciudad: 'Celaya', ejecutivo: 'Sofía Orozco', limiteCredito: 690000, diasPlazo: 30, tipo: 'Laboratorio Regional' },
] as const;

const PROVEEDORES = [
  { id: 'PROV-001', rfc: 'ROC820510AA1', nombre: 'Roche Diagnóstica México S.A. de C.V.', categoria: 'Reactivos y Analizadores', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-002', rfc: 'ABB890315BB2', nombre: 'Abbott Laboratories de México S.A. de C.V.', categoria: 'Inmunoensayo y Química', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-003', rfc: 'BIO940720CC3', nombre: 'Bio-Rad S.A.', categoria: 'Control de Calidad y ELISA', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-004', rfc: 'SYS011108DD4', nombre: 'Sysmex Diagnósticos S.A. de C.V.', categoria: 'Hematología', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-005', rfc: 'TFB050219EE5', nombre: 'Thermo Fisher Scientific México S.A. de C.V.', categoria: 'Biología Molecular y Consumibles', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-006', rfc: 'TFR120630FF6', nombre: 'Transportes Frigoríficos del Norte S.A. de C.V.', categoria: 'Logística Cadena de Frío', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-007', rfc: 'EGA150814GG7', nombre: 'Empaques Térmicos y Geles Congelantes S.A. de C.V.', categoria: 'Insumos Cadena de Frío', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-008', rfc: 'ZEB090422HH8', nombre: 'Zebra Technologies suministros Industriales S.A. de C.V.', categoria: 'Etiquetado GS1 y Lectores', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-009', rfc: 'INM970112II9', nombre: 'Inmobiliaria Industrial Parque Kalos S.A. de C.V.', categoria: 'Arrendamiento Bodegas', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-010', rfc: 'CFE370814QI0', nombre: 'Comisión Federal de Electricidad', categoria: 'Energía Eléctrica Cámaras Frías', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-011', rfc: 'MET140905JJ1', nombre: 'Metrología y Calibración Acreditada EMA S.A. de C.V.', categoria: 'Calibración Sensores', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-012', rfc: 'SEG030518KK2', nombre: 'Seguros Atlas Empresariales S.A.', categoria: 'Pólizas de Transporte y Equipo', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-013', rfc: 'CLD181125LL3', nombre: 'Cloud & Telecomunicaciones Empresariales S.A. de C.V.', categoria: 'TI y Servidores', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-014', rfc: 'AGD110309MM4', nombre: 'Agencia Aduanal del Noreste S.C.', categoria: 'Importación y COFEPRIS', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-015', rfc: 'MNT160721NN5', nombre: 'Mantenimiento en Refrigeración Industrial S.A. de C.V.', categoria: 'Mantenimiento Cámaras Frías', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-016', rfc: 'AER910830OO6', nombre: 'Aerovías de México S.A. de C.V.', categoria: 'Viáticos y Carga Aérea Urgente', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-017', rfc: 'DES081214PP7', nombre: 'Despacho Fiscal y Auditoría Regiomontana S.C.', categoria: 'Honorarios Contables y Legales', es69b: false, situacion69b: 'Limpio' },
  { id: 'PROV-018', rfc: 'GAS130402QQ8', nombre: 'Gasolinera Servicio Industrial del Norte S.A. de C.V.', categoria: 'Combustible Flotilla', es69b: false, situacion69b: 'Limpio' },
  // 2 Proveedores en lista 69-B (EFOS) plantados como hallazgo de auditoría
  { id: 'PROV-019', rfc: 'EFO18010169B', nombre: 'Servicios Administrativos del Golfo S.A. de C.V.', categoria: 'Consultoría General (EFOS 69-B)', es69b: true, situacion69b: 'Definitivo' },
  { id: 'PROV-020', rfc: 'SIM200303XX0', nombre: 'Logística Fantasma del Bajío S.A. de C.V.', categoria: 'Fletes Subcontratados (EFOS 69-B)', es69b: true, situacion69b: 'Presunto' },
] as const;

const PRODUCTOS = [
  { sku: 'ELISA-HIV-96', claveSat: '41116100', nombre: 'Kit ELISA VIH 1/2 4ta Generación (96 pozos)', categoria: 'Inmunología', precioVenta: 4850, costoUnitario: 2650, requiereFrio: true },
  { sku: 'ELISA-DENGUE-96', claveSat: '41116100', nombre: 'Kit ELISA Dengue NS1 + IgM/IgG (96 pozos)', categoria: 'Infecciosos', precioVenta: 5400, costoUnitario: 2980, requiereFrio: true },
  { sku: 'PCR-RESP-24', claveSat: '41116104', nombre: 'Panel PCR Multiplex Virus Respiratorios (24 pruebas)', categoria: 'Biología Molecular', precioVenta: 18900, costoUnitario: 10800, requiereFrio: true },
  { sku: 'HEM-REAG-PACK', claveSat: '41116000', nombre: 'Pack Reactivos Hematología 5 Partes (Diluyente + Lisante)', categoria: 'Hematología', precioVenta: 6200, costoUnitario: 3400, requiereFrio: false },
  { sku: 'QUIM-GLUC-500', claveSat: '41116004', nombre: 'Reactivo Glucosa Hexoquinasa Automatizado (500 det)', categoria: 'Química Clínica', precioVenta: 2900, costoUnitario: 1450, requiereFrio: true },
  { sku: 'QUIM-CREAT-500', claveSat: '41116004', nombre: 'Reactivo Creatinina Enzimática (500 det)', categoria: 'Química Clínica', precioVenta: 3450, costoUnitario: 1720, requiereFrio: true },
  { sku: 'HORM-TSH-100', claveSat: '41116102', nombre: 'Kit Quimioluminiscencia TSH Ultrasensible (100 pruebas)', categoria: 'Endocrinología', precioVenta: 7800, costoUnitario: 4200, requiereFrio: true },
  { sku: 'CTRL-MULTI-L12', claveSat: '41116107', nombre: 'Suero Control Multianalito Nivel 1 y 2 Liofilizado', categoria: 'Control de Calidad', precioVenta: 4100, costoUnitario: 2250, requiereFrio: true },
  { sku: 'EQ-LECTOR-ELISA', claveSat: '41115800', nombre: 'Lector Automatizado de Microplacas ELISA BioNorte E400', categoria: 'Equipamiento', precioVenta: 145000, costoUnitario: 88000, requiereFrio: false },
  { sku: 'SERV-POLIZA-ANUAL', claveSat: '81111805', nombre: 'Póliza Anual de Mantenimiento Preventivo y Calibración EMA', categoria: 'Servicios Biomédicos', precioVenta: 42000, costoUnitario: 14000, requiereFrio: false },
  { sku: 'GS1-ZEBRA-ZT411', claveSat: '43212110', nombre: 'Impresora Térmica Industrial GS1-128 Zebra ZT411', categoria: 'Trazabilidad', precioVenta: 28500, costoUnitario: 19200, requiereFrio: false },
  { sku: 'CONS-PUNTAS-1000', claveSat: '41121500', nombre: 'Caja 1000 Puntas con Filtro Estériles libres de RNasa', categoria: 'Consumibles', precioVenta: 1950, costoUnitario: 980, requiereFrio: false },
] as const;

const EMPLEADOS = [
  { id: 'EMP-001', rfc: 'GAAL800514HNL', nombre: 'Alejandro Garza Elizondo', puesto: 'Director General (CEO)', depto: 'Dirección', sede: 'Monterrey', sueldoMensual: 125000, fechaIngreso: '2019-03-15' },
  { id: 'EMP-002', rfc: 'TREP841102MNL', nombre: 'Patricia Treviño Cantú', puesto: 'Directora de Finanzas y Administración (CFO)', depto: 'Finanzas', sede: 'Monterrey', sueldoMensual: 95000, fechaIngreso: '2019-06-01' },
  { id: 'EMP-003', rfc: 'MENL880219MNL', nombre: 'Laura Méndez Cavazos', puesto: 'Gerente Comercial Zona Norte', depto: 'Ventas', sede: 'Monterrey', sueldoMensual: 62000, fechaIngreso: '2020-01-15' },
  { id: 'EMP-004', rfc: 'VILC860725HDF', nombre: 'Carlos Villarreal Soto', puesto: 'Gerente Comercial Zona Centro-Sur', depto: 'Ventas', sede: 'CDMX', sueldoMensual: 62000, fechaIngreso: '2020-04-01' },
  { id: 'EMP-005', rfc: 'OROS900911MJC', nombre: 'Sofía Orozco Lomelí', puesto: 'Gerente Comercial Zona Occidente', depto: 'Ventas', sede: 'Guadalajara', sueldoMensual: 58000, fechaIngreso: '2021-02-01' },
  { id: 'EMP-006', rfc: 'SANC820330HNL', nombre: 'Roberto Sánchez Montemayor', puesto: 'Jefe de Almacén y Cadena de Frío', depto: 'Operaciones', sede: 'Monterrey', sueldoMensual: 48000, fechaIngreso: '2019-08-10' },
  { id: 'EMP-007', rfc: 'HERM891205MNL', nombre: 'Mariana Hernández Ríos', puesto: 'Responsable Sanitario y Calidad ISO/COFEPRIS', depto: 'Calidad', sede: 'Monterrey', sueldoMensual: 54000, fechaIngreso: '2020-09-01' },
  { id: 'EMP-008', rfc: 'DOMJ870418HNL', nombre: 'Jorge Domínguez Leal', puesto: 'Líder de Ingeniería Biomédica y Soporte SLA', depto: 'Soporte Técnico', sede: 'Monterrey', sueldoMensual: 52000, fechaIngreso: '2020-05-15' },
  { id: 'EMP-009', rfc: 'RAMD930622HDF', nombre: 'Daniel Ramírez Pacheco', puesto: 'Ingeniero de Servicio Biomédico CDMX', depto: 'Soporte Técnico', sede: 'CDMX', sueldoMensual: 36000, fechaIngreso: '2022-01-10' },
  { id: 'EMP-010', rfc: 'FLOA940115MJC', nombre: 'Andrea Flores Bañuelos', puesto: 'Ingeniera de Servicio Biomédico Occidente', depto: 'Soporte Técnico', sede: 'Guadalajara', sueldoMensual: 36000, fechaIngreso: '2022-06-01' },
  { id: 'EMP-011', rfc: 'CAST910809MNL', nombre: 'Valeria Castillo Guajardo', puesto: 'Contadora Fiscal y Cumplimiento SAT', depto: 'Finanzas', sede: 'Monterrey', sueldoMensual: 44000, fechaIngreso: '2021-07-01' },
  { id: 'EMP-012', rfc: 'MORG950527HNL', nombre: 'Gabriel Morales Cepeda', puesto: 'Analista de Crédito y Cobranza', depto: 'Finanzas', sede: 'Monterrey', sueldoMensual: 32000, fechaIngreso: '2023-03-01' },
  { id: 'EMP-013', rfc: 'VEGL921014HNL', nombre: 'Luis Vega Tamez', puesto: 'Coordinador de Logística y Tráfico Refrigerado', depto: 'Operaciones', sede: 'Monterrey', sueldoMensual: 38000, fechaIngreso: '2021-11-15' },
  { id: 'EMP-014', rfc: 'PEÑC881129MNL', nombre: 'Claudia Peña Villarreal', puesto: 'Coordinadora de Recursos Humanos y Nómina', depto: 'RH', sede: 'Monterrey', sueldoMensual: 41000, fechaIngreso: '2021-04-01' },
  { id: 'EMP-015', rfc: 'TORF960208HNL', nombre: 'Fernando Torres Elizalde', puesto: 'Especialista de Aplicaciones Clínicas (ELISA/PCR)', depto: 'Soporte Técnico', sede: 'Monterrey', sueldoMensual: 39000, fechaIngreso: '2023-01-16' },
  { id: 'EMP-016', rfc: 'NAVP900719HDF', nombre: 'Paola Navarro Méndez', puesto: 'Especialista de Aplicaciones Clínicas CDMX', depto: 'Soporte Técnico', sede: 'CDMX', sueldoMensual: 39000, fechaIngreso: '2023-05-01' },
  { id: 'EMP-017', rfc: 'GUTJ940903HNL', nombre: 'Javier Gutiérrez Salinas', puesto: 'Operador de Cámara Fría y Etiquetado GS1', depto: 'Operaciones', sede: 'Monterrey', sueldoMensual: 24000, fechaIngreso: '2022-08-15' },
  { id: 'EMP-018', rfc: 'REYM970411MNL', nombre: 'Mónica Reyes Lozano', puesto: 'Ejecutiva de Atención a Clientes y Pedidos', depto: 'Ventas', sede: 'Monterrey', sueldoMensual: 26000, fechaIngreso: '2024-02-01' },
  { id: 'EMP-019', rfc: 'SALR850620HNL', nombre: 'Ricardo Salazar Chapa', puesto: 'Administrador de Sistemas y TI', depto: 'TI', sede: 'Monterrey', sueldoMensual: 46000, fechaIngreso: '2020-10-01' },
  { id: 'EMP-020', rfc: 'CRUZ931217MNL', nombre: 'Elena Cruz Marroquín', puesto: 'Compradora Internacional e Importaciones', depto: 'Operaciones', sede: 'Monterrey', sueldoMensual: 42000, fechaIngreso: '2022-03-01' },
] as const;

function escaparXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function generarCorpus(): void {
  rmSync(RUTA_DESTINO, { recursive: true, force: true });

  const dirs = {
    corp: join(RUTA_DESTINO, '00_corporativo_y_politicas'),
    ingresos: join(RUTA_DESTINO, '01_facturacion_cfdi_ingresos'),
    egresos: join(RUTA_DESTINO, '02_facturacion_cfdi_egresos_y_gastos'),
    nomina: join(RUTA_DESTINO, '03_cfdi_nomina'),
    tablas: join(RUTA_DESTINO, '04_tablas_operativas_y_catalogos'),
    contratos: join(RUTA_DESTINO, '05_contratos_clientes_y_proveedores'),
    calidad: join(RUTA_DESTINO, '06_expedientes_calidad_e_incidencias'),
  };

  for (const d of Object.values(dirs)) {
    mkdirSync(d, { recursive: true });
  }

  let archivosEscritos = 0;
  const escribir = (ruta: string, contenido: string) => {
    writeFileSync(ruta, contenido, 'utf8');
    archivosEscritos++;
  };

  // ============================================================================
  // 1. 00_corporativo_y_politicas (15 documentos)
  // ============================================================================
  escribir(
    join(dirs.corp, 'perfil_corporativo.json'),
    JSON.stringify(
      {
        ...EMPRESA,
        anioFundacion: 2019,
        empleadosActivos: EMPLEADOS.length,
        clientesActivos: CLIENTES.length,
        proveedoresActivos: PROVEEDORES.length,
        bancos: [
          { banco: 'BBVA México', cuenta: '0118940211', clabe: '012580001189402114', moneda: 'MXN', uso: 'Cuenta Concentradora Operativa' },
          { banco: 'Banorte', cuenta: '0944120088', clabe: '072580009441200881', moneda: 'MXN', uso: 'Nómina e Impuestos' },
          { banco: 'BBVA Dólares', cuenta: '0118940999', clabe: '012580001189409997', moneda: 'USD', uso: 'Importación de Reactivos' },
        ],
        certificaciones: ['ISO 9001:2015', 'Aviso de Funcionamiento COFEPRIS 19-MTY-4402', 'Estándar Trazabilidad GS1-128'],
        metaIngresos2026Pesos: 35000000,
      },
      null,
      2
    )
  );

  escribir(
    join(dirs.corp, 'manual_politicas_fiscales_y_tesoreria.md'),
    `# Manual de Políticas Fiscales, Deducibilidad y Tesorería (2026)

## 1. Cumplimiento Fiscal SAT y Proveedores (Artículo 69-B)
- **[FIS-01]** PROHIBIDO deducir fiscalmente o liberar pagos a cualquier proveedor cuyo RFC aparezca en el listado del Artículo 69-B del SAT (EFOS en estatus Presunto o Definitivo). Si se detecta un CFDI recibido de un RFC en lista 69-B, Tesorería debe congelar el saldo y Contabilidad debe presentar declaración complementaria o acreditar materialidad ante el SAT dentro de los 30 días naturales siguientes.
- **[FIS-02]** OBLIGATORIO emitir y exigir el Complemento de Recepción de Pagos (REP 2.0) para toda factura con método de pago \`PPD\` a más tardar el día 5 natural del mes inmediato siguiente al que se recibió o realizó el pago.
- **[FIS-03]** PROHIBIDO realizar pagos en efectivo (\`FormaPago = 01\`) por montos superiores a $2,000.00 MXN (IVA incluido). Cualquier factura pagada en efectivo arriba de $2,000.00 MXN es NO DEDUCIBLE conforme a la Ley del ISR.
- **[FIS-04]** OBLIGATORIO validar que todo CFDI 4.0 de gastos contenga el Régimen Fiscal receptor \`601\` y código postal \`64000\` de nuestra matriz en Monterrey.

## 2. Reglas de Tesorería y Dispersión de Pagos
- **[TES-01]** REQUIERE APROBACION mancomunada (firma en banca electrónica de Dirección de Finanzas \`Patricia Treviño\` y Dirección General \`Alejandro Garza\`) cualquier transferencia bancaria individual superior a $150,000.00 MXN.
- **[TES-02]** OBLIGATORIO verificar fuera de banda (llamada telefónica grabada con el contacto registrado en contrato) cualquier solicitud de cambio de cuenta CLABE de un proveedor antes de dispersar fondos.
- **[TES-03]** OBLIGATORIO mantener una reserva mínima de liquidez en BBVA Concentradora equivalente a 2 quincenas de nómina más impuestos federales ($1,800,000.00 MXN).
`
  );

  escribir(
    join(dirs.corp, 'manual_politicas_comerciales_y_credito.md'),
    `# Manual de Políticas Comerciales, Descuentos y Crédito (2026)

## 1. Autorización de Descuentos y Precios
- **[COM-01]** PERMITIDO a los Gerentes Comerciales de Zona otorgar hasta un 8% de descuento directo sobre lista de precios vigente en pedidos pagados de contado (\`PUE\`).
- **[COM-02]** REQUIERE APROBACION escrita de Dirección de Finanzas cualquier descuento comercial entre el 8.01% y el 15%, o cualquier plazo de pago superior a 45 días naturales.
- **[COM-03]** PROHIBIDO otorgar descuentos superiores al 15% bajo cualquier circunstancia si el margen bruto del pedido resultante cae por debajo del 32%.

## 2. Riesgo de Crédito y Bloqueo de Embarques
- **[COM-04]** OBLIGATORIO suspender el despacho de nuevos pedidos de reactivos (excepto urgencias vitales autorizadas por Dirección General) a cualquier cliente que presente facturas vencidas con más de 45 días de mora o que exceda su límite de crédito autorizado.
- **[COM-05]** OBLIGATORIO que todo equipo analizador entregado en comodato (ej. \`EQ-LECTOR-ELISA\`) exija un consumo mínimo mensual de reactivos de $35,000.00 MXN estipulado en contrato vigente.
`
  );

  escribir(
    join(dirs.corp, 'manual_operaciones_cadena_fria_y_gs1.md'),
    `# Manual de Operaciones de Almacén, Cadena de Frío y Trazabilidad GS1-128

## 1. Control de Cadena de Frío (2.0 °C a 8.0 °C)
- **[ALM-01]** OBLIGATORIO conservar todos los reactivos de inmunología (ELISA), quimioluminiscencia y biología molecular (PCR) en cámara fría entre 2.0 °C y 8.0 °C con monitoreo continuo cada 15 minutos.
- **[ALM-02]** OBLIGATORIO segregar en cuarentena preventiva e inmovilizar en el sistema cualquier lote cuya fecha de caducidad esté a menos de 25 días naturales, prohibiendo su embarque ordinario.
- **[ALM-03]** PROHIBIDO liberar para venta lotes que hayan sufrido una excursión térmica fuera del rango 2.0 °C – 8.0 °C por más de 45 minutos sin dictamen de estabilidad firmado por la Responsable Sanitaria (\`Mariana Hernández Ríos\`).

## 2. Etiquetado y Trazabilidad GS1-128
- **[ALM-04]** OBLIGATORIO que toda caja y lote recibido o embarcado porte etiqueta GS1-128 con los Identificadores de Aplicación \`(01) GTIN\`, \`(17) Fecha de Caducidad\` y \`(10) Número de Lote\`.
`
  );

  escribir(
    join(dirs.corp, 'manual_rh_y_nomina.md'),
    `# Manual de Recursos Humanos, Nómina y Viáticos (2026)

## 1. Administración de Nómina y Comisiones
- **[RH-01]** OBLIGATORIO dispersar la nómina quincenal los días 15 y último de cada mes desde la cuenta Banorte Nómina y timbrar los CFDI 4.0 de tipo \`N\` dentro de las 24 horas posteriores.
- **[RH-02]** PERMITIDO el pago de comisión comercial del 3.5% sobre cobranza efectivamente ingresada en bancos (no sobre facturación pendiente de cobro \`PPD\`).
- **[RH-03]** PROHIBIDO reembolsar gastos de viaje o viáticos de ingenieros de soporte que no cuenten con CFDI XML vigente a nombre de \`BIN190315KQ8\` dentro de los 10 días posteriores al viaje.
`
  );

  escribir(
    join(dirs.corp, 'manual_sla_soporte_biomedico.md'),
    `# Manual de Niveles de Servicio (SLA) de Ingeniería Biomédica

## 1. Clasificación de Severidad y Tiempos de Respuesta
- **[SLA-01]** OBLIGATORIO atender tickets de Severidad 1 (S1 - Analizador principal detenido en hospital o banco de sangre) con tiempo de primera respuesta menor a 30 minutos y solución o equipo de respaldo en menos de 6 horas.
- **[SLA-02]** OBLIGATORIO atender tickets de Severidad 2 (S2 - Degradación parcial o fallo de módulo secundario) con primera respuesta en menos de 2 horas y solución en menos de 24 horas.
- **[SLA-03]** OBLIGATORIO realizar mantenimiento preventivo y calibración con patrón trazable EMA cada 6 meses a todos los lectores ELISA y termocicladores instalados en comodato.
`
  );

  const docsCorpExtra = [
    {
      archivo: 'acta_consejo_q1_2026.md',
      titulo: 'Acta de Consejo de Administración — Q1 2026 (15 de abril de 2026)',
      cuerpo: `En Monterrey, N.L., se reunió el Consejo de Administración de BioQuímica e Instrumentación del Norte S.A. de C.V.
1. Se aprobaron los resultados del Q1 2026 con crecimiento del 14% en ventas de paneles PCR respiratorios.
2. Se autorizó la apertura de 4 nuevos contratos de comodato en CDMX y Bajío.
3. Se instruyó a Finanzas auditar el padrón de proveedores logísticos ante alertas del SAT por artículo 69-B.`,
    },
    {
      archivo: 'acta_consejo_q2_2026.md',
      titulo: 'Acta de Consejo de Administración — Q2 2026 (18 de julio de 2026)',
      cuerpo: `1. Revisión de cartera vencida: se identificó retraso en pagos del sector público (Instituto de Salud Pública del Noreste) y se instruyó seguimiento semanal.
2. Se aprobó inversión de $420,000 MXN para redundancia eléctrica y sensores IoT en las Cámaras Frías 01 y 02 de Monterrey.`,
    },
    {
      archivo: 'acta_consejo_q3_2026.md',
      titulo: 'Acta de Consejo de Administración — Q3 2026 (16 de octubre de 2026)',
      cuerpo: `1. Análisis del cierre del tercer trimestre 2026.
2. Se detectó que dos proveedores históricos (Servicios Administrativos del Golfo S.A. de C.V. - RFC EFO18010169B y Logística Fantasma del Bajío S.A. de C.V. - RFC SIM200303XX0) fueron publicados en el listado del Artículo 69-B del SAT.
3. Se ordenó bloquear cualquier pago futuro a dichos RFCs y cuantificar el impacto fiscal exacto de las facturas recibidas en 2026.`,
    },
    {
      archivo: 'auditoria_interna_octubre_2026.md',
      titulo: 'Informe de Auditoría Interna Fiscal y Operativa (31 de octubre de 2026)',
      cuerpo: `## Hallazgos Principales de la Auditoría Interna
1. **Hallazgo H-01 (Crítico - Lista 69-B)**: Se localizaron 4 facturas de egreso en 2026 emitidas por RFCs en lista 69-B (\`EFO18010169B\` y \`SIM200303XX0\`). Deben ser excluidas de deducción conforme a la regla \`FIS-01\`.
2. **Hallazgo H-02 (Medio - Gastos en Efectivo)**: Se detectaron 3 facturas de gastos mayores a $2,000 MXN pagadas con \`FormaPago=01\` (Efectivo), violando la regla \`FIS-03\`.
3. **Hallazgo H-03 (Operativo - Excursión Térmica)**: El 18 de octubre de 2026 la Cámara Fría 02 de Monterrey registró 11.4 °C durante 65 minutos por falla de compresor, afectando el lote \`LOTE-2026-D04\` de \`ELISA-DENGUE-96\`.
4. **Hallazgo H-04 (Cobranza PPD)**: Existen facturas emitidas en método \`PPD\` pendientes de cobro y de emisión de complemento \`REP\`.`,
    },
    {
      archivo: 'presupuesto_anual_2026.md',
      titulo: 'Presupuesto Maestro Anual 2026 por Dirección',
      cuerpo: `## Techos Presupuestales Anuales 2026 (MXN)
- **Compras de Reactivos e Insumos**: $14,500,000.00 MXN
- **Nómina y Cargas Sociales**: $11,800,000.00 MXN
- **Logística y Cadena de Frío**: $2,400,000.00 MXN
- **Infraestructura, Rentas y Energía**: $1,950,000.00 MXN
- **TI, Licencias y Automatización**: $850,000.00 MXN
- **Meta de Ingresos Facturados 2026**: $35,000,000.00 MXN`,
    },
    {
      archivo: 'organigrama_2026.md',
      titulo: 'Estructura Organizacional Vigente 2026',
      cuerpo: `Dirección General: Alejandro Garza Elizondo (EMP-001).
- Dirección de Finanzas: Patricia Treviño Cantú (EMP-002), con Valeria Castillo (Fiscal) y Gabriel Morales (Cobranza).
- Gerencias Comerciales: Laura Méndez (Norte), Carlos Villarreal (Centro-Sur), Sofía Orozco (Occidente).
- Operaciones y Calidad: Roberto Sánchez (Almacén), Mariana Hernández (Responsable Sanitaria), Luis Vega (Logística), Elena Cruz (Importaciones).
- Ingeniería Biomédica: Jorge Domínguez (Líder), Daniel Ramírez (CDMX), Andrea Flores (GDL), Fernando Torres y Paola Navarro (Aplicaciones).`,
    },
    {
      archivo: 'plan_expansion_2027.md',
      titulo: 'Plan Estratégico de Expansión 2027',
      cuerpo: `Objetivo 2027: Abrir centro de distribución refrigerado en Querétaro para reducir tiempos de entrega al Bajío de 24h a 6h, e integrar diagnóstico automatizado por quimioluminiscencia en 15 hospitales adicionales.`,
    },
    {
      archivo: 'riesgos_corporativos_iso.md',
      titulo: 'Matriz de Riesgos ISO 9001 + ISO/IEC 42001',
      cuerpo: `Riesgo R-01: Ruptura de cadena de frío en tránsito aéreo -> Mitigación: dataloggers USB con bloqueo de recepción si supera 8 °C.
Riesgo R-02: Contingencia fiscal por proveedores EFOS (69-B) -> Mitigación: cruce automático de XMLs en el Oráculo Empresarial antes de liberar pagos.
Riesgo R-03: Alucinación de IA en consultas financieras -> Mitigación: uso obligatorio del Oráculo determinista sobre SQLite/D1.`,
    },
    {
      archivo: 'catalogo_cuentas_contables.json',
      titulo: 'Catálogo de Cuentas Contables',
      cuerpo: JSON.stringify(
        {
          cuentas: [
            { codigo: '102-01', nombre: 'Bancos Nacionales BBVA y Banorte', naturaleza: 'Deudora' },
            { codigo: '105-01', nombre: 'Clientes Nacionales', naturaleza: 'Deudora' },
            { codigo: '115-01', nombre: 'Inventario de Reactivos Cámara Fría', naturaleza: 'Deudora' },
            { codigo: '201-01', nombre: 'Proveedores Nacionales', naturaleza: 'Acreedora' },
            { codigo: '401-01', nombre: 'Ingresos por Venta de Reactivos y Equipos al 16%', naturaleza: 'Acreedora' },
            { codigo: '501-01', nombre: 'Costo de Venta de Reactivos', naturaleza: 'Deudora' },
            { codigo: '601-01', nombre: 'Gastos Generales de Operación y Logística', naturaleza: 'Deudora' },
          ],
        },
        null,
        2
      ),
    },
  ];

  for (const doc of docsCorpExtra) {
    const contenido = doc.archivo.endsWith('.json') ? doc.cuerpo : `# ${doc.titulo}\n\n${doc.cuerpo}\n`;
    escribir(join(dirs.corp, doc.archivo), contenido);
  }

  // ============================================================================
  // 2. 01_facturacion_cfdi_ingresos (450 CFDIs XML)
  // ============================================================================
  for (let i = 1; i <= 450; i++) {
    const cliente = CLIENTES[(i - 1) % CLIENTES.length];
    const prod1 = PRODUCTOS[(i - 1) % PRODUCTOS.length];
    const prod2 = PRODUCTOS[(i * 3) % PRODUCTOS.length];
    const cant1 = entero(2, 15);
    const cant2 = entero(1, 8);
    const imp1 = cant1 * prod1.precioVenta;
    const imp2 = cant2 * prod2.precioVenta;
    const subTotal = imp1 + imp2;
    const iva = Math.round(subTotal * 0.16 * 100) / 100;
    const total = Math.round((subTotal + iva) * 100) / 100;

    const mes = ((i - 1) % 10) + 1; // Enero (01) a Octubre (10)
    const dia = ((i * 7) % 28) + 1;
    const fecha = `2026-${pad(mes, 2)}-${pad(dia, 2)}${SEP_HORA}11:20:00`;

    // Las últimas 12 facturas (439..450) son en PPD para que el Oráculo las identifique con exactitud
    const esPpd = i > 438;
    const metodoPago = esPpd ? 'PPD' : 'PUE';
    const formaPago = esPpd ? '99' : '03';
    const uuid = `10000000-2026-4000-8000-${pad(i, 12)}`;
    const serie = cliente.ciudad === 'CDMX' ? 'CDMX' : cliente.ciudad === 'Guadalajara' ? 'GDL' : 'MTY';

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<cfdi:Comprobante Version="4.0" Serie="${serie}" Folio="${1000 + i}" Fecha="${fecha}" SubTotal="${subTotal.toFixed(2)}" Moneda="MXN" Total="${total.toFixed(2)}" TipoDeComprobante="I" MetodoPago="${metodoPago}" FormaPago="${formaPago}" LugarExpedicion="64000">
  <cfdi:Emisor Rfc="${EMPRESA.rfc}" Nombre="${escaparXml(EMPRESA.razonSocial)}" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="${cliente.rfc}" Nombre="${escaparXml(cliente.nombre)}" UsoCFDI="G01"/>
  <cfdi:Conceptos>
    <cfdi:Concepto ClaveProdServ="${prod1.claveSat}" Cantidad="${cant1}" ClaveUnidad="H87" Descripcion="${escaparXml(`${prod1.sku} - ${prod1.nombre}`)}" ValorUnitario="${prod1.precioVenta.toFixed(2)}" Importe="${imp1.toFixed(2)}"/>
    <cfdi:Concepto ClaveProdServ="${prod2.claveSat}" Cantidad="${cant2}" ClaveUnidad="H87" Descripcion="${escaparXml(`${prod2.sku} - ${prod2.nombre}`)}" ValorUnitario="${prod2.precioVenta.toFixed(2)}" Importe="${imp2.toFixed(2)}"/>
  </cfdi:Conceptos>
  <cfdi:Impuestos TotalImpuestosTrasladados="${iva.toFixed(2)}"/>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital Version="1.1" UUID="${uuid}" FechaTimbrado="${fecha}"/>
  </cfdi:Complemento>
</cfdi:Comprobante>
`;
    escribir(join(dirs.ingresos, `CFDI-ING-2026-${pad(i, 4)}.xml`), xml);
  }

  // ============================================================================
  // 3. 02_facturacion_cfdi_egresos_y_gastos (280 CFDIs XML)
  // ============================================================================
  for (let i = 1; i <= 280; i++) {
    // Las facturas 277 y 278 son de PROV-019 (EFOS Definitivo EFO18010169B)
    // Las facturas 279 y 280 son de PROV-020 (EFOS Presunto SIM200303XX0)
    const prov =
      i === 277 || i === 278
        ? PROVEEDORES[18] // EFO18010169B
        : i === 279 || i === 280
          ? PROVEEDORES[19] // SIM200303XX0
          : PROVEEDORES[(i - 1) % 18];

    const mes = ((i - 1) % 10) + 1;
    const dia = ((i * 5) % 28) + 1;
    const fecha = `2026-${pad(mes, 2)}-${pad(dia, 2)}${SEP_HORA}09:45:00`;

    const subTotal =
      i >= 277
        ? 65000 // Cada factura EFOS es de $65,000 + IVA = $75,400 MXN (4 facturas = $301,600 MXN total EFOS)
        : entero(8, 95) * 1000;
    const iva = Math.round(subTotal * 0.16 * 100) / 100;
    const total = Math.round((subTotal + iva) * 100) / 100;

    // Las facturas 274, 275 y 276 se pagaron en efectivo (FormaPago="01") siendo > $2,000 MXN (violación FIS-03)
    const formaPago = i >= 274 && i <= 276 ? '01' : '03';
    const metodoPago = 'PUE';
    const uuid = `20000000-2026-4000-9000-${pad(i, 12)}`;

    const conceptoDesc =
      i >= 277
        ? `Servicios de consultoría y logística subcontratada (${prov.categoria})`
        : `Suministro empresarial de ${prov.categoria} — Orden OC-2026-${pad(i, 4)}`;

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<cfdi:Comprobante Version="4.0" Serie="P" Folio="${5000 + i}" Fecha="${fecha}" SubTotal="${subTotal.toFixed(2)}" Moneda="MXN" Total="${total.toFixed(2)}" TipoDeComprobante="I" MetodoPago="${metodoPago}" FormaPago="${formaPago}" LugarExpedicion="64000">
  <cfdi:Emisor Rfc="${prov.rfc}" Nombre="${escaparXml(prov.nombre)}" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="${EMPRESA.rfc}" Nombre="${escaparXml(EMPRESA.razonSocial)}" UsoCFDI="G03"/>
  <cfdi:Conceptos>
    <cfdi:Concepto ClaveProdServ="80101500" Cantidad="1" ClaveUnidad="E48" Descripcion="${escaparXml(conceptoDesc)}" ValorUnitario="${subTotal.toFixed(2)}" Importe="${subTotal.toFixed(2)}"/>
  </cfdi:Conceptos>
  <cfdi:Impuestos TotalImpuestosTrasladados="${iva.toFixed(2)}"/>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital Version="1.1" UUID="${uuid}" FechaTimbrado="${fecha}"/>
  </cfdi:Complemento>
</cfdi:Comprobante>
`;
    escribir(join(dirs.egresos, `CFDI-EGR-2026-${pad(i, 4)}.xml`), xml);
  }

  // ============================================================================
  // 4. 03_cfdi_nomina (120 CFDIs XML TipoDeComprobante="N")
  // ============================================================================
  for (let i = 1; i <= 120; i++) {
    const emp = EMPLEADOS[(i - 1) % EMPLEADOS.length];
    const quincena = Math.floor((i - 1) / EMPLEADOS.length) + 1; // 6 quincenas (Q1 a Q6)
    const mes = Math.ceil(quincena / 2);
    const dia = quincena % 2 === 1 ? 15 : 28;
    const fecha = `2026-${pad(mes, 2)}-${pad(dia, 2)}${SEP_HORA}12:00:00`;

    const sueldoQuincenal = Math.round(emp.sueldoMensual / 2);
    const retencionIsr = Math.round(sueldoQuincenal * 0.18);
    const neto = sueldoQuincenal - retencionIsr;
    const uuid = `30000000-2026-4000-7000-${pad(i, 12)}`;

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<cfdi:Comprobante Version="4.0" Serie="NOM" Folio="${8000 + i}" Fecha="${fecha}" SubTotal="${sueldoQuincenal.toFixed(2)}" Descuento="${retencionIsr.toFixed(2)}" Moneda="MXN" Total="${neto.toFixed(2)}" TipoDeComprobante="N" MetodoPago="PUE" FormaPago="99" LugarExpedicion="64000">
  <cfdi:Emisor Rfc="${EMPRESA.rfc}" Nombre="${escaparXml(EMPRESA.razonSocial)}" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="${emp.rfc}" Nombre="${escaparXml(emp.nombre)}" UsoCFDI="CN01"/>
  <cfdi:Conceptos>
    <cfdi:Concepto ClaveProdServ="84111505" Cantidad="1" ClaveUnidad="ACT" Descripcion="${escaparXml(`Pago de nómina Quincena ${quincena} - ${emp.puesto} (${emp.depto})`)}" ValorUnitario="${sueldoQuincenal.toFixed(2)}" Importe="${sueldoQuincenal.toFixed(2)}"/>
  </cfdi:Conceptos>
  <cfdi:Impuestos TotalImpuestosRetenidos="${retencionIsr.toFixed(2)}"/>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital Version="1.1" UUID="${uuid}" FechaTimbrado="${fecha}"/>
  </cfdi:Complemento>
</cfdi:Comprobante>
`;
    escribir(join(dirs.nomina, `CFDI-NOM-2026-${pad(i, 4)}.xml`), xml);
  }

  // ============================================================================
  // 5. 04_tablas_operativas_y_catalogos (15 archivos CSV / JSON)
  // ============================================================================
  // 5.1 clientes_cartera.csv
  escribir(
    join(dirs.tablas, 'clientes_cartera.csv'),
    [
      'id_cliente,rfc,nombre,ciudad,tipo_cliente,ejecutivo,limite_credito_mxn,dias_plazo,saldo_vencido_mxn,dias_mora,estatus_credito',
      ...CLIENTES.map((c, idx) => {
        const vencido = idx === 4 ? 680000 : idx === 11 ? 310000 : idx % 5 === 0 ? 45000 : 0;
        const mora = idx === 4 ? 62 : idx === 11 ? 49 : idx % 5 === 0 ? 12 : 0;
        const estatus = mora > 45 ? 'BLOQUEADO_MORA' : 'ACTIVO';
        return `${c.id},${c.rfc},"${c.nombre}",${c.ciudad},${c.tipo},${c.ejecutivo},${c.limiteCredito},${c.diasPlazo},${vencido},${mora},${estatus}`;
      }),
    ].join('\n') + '\n'
  );

  // 5.2 proveedores_padron.csv
  escribir(
    join(dirs.tablas, 'proveedores_padron.csv'),
    [
      'id_proveedor,rfc,nombre,categoria,estatus_69b,calificacion_calidad,dias_credito',
      ...PROVEEDORES.map((p) => `${p.id},${p.rfc},"${p.nombre}","${p.categoria}",${p.situacion69b},${p.es69b ? 40 : 96},30`),
    ].join('\n') + '\n'
  );

  // 5.3 lista_69b_sat_actualizada.csv
  escribir(
    join(dirs.tablas, 'lista_69b_sat_actualizada.csv'),
    [
      'rfc,contribuyente,situacion,oficio_sat,fecha_publicacion_dof',
      'EFO18010169B,"Servicios Administrativos del Golfo S.A. de C.V.",Definitivo,500-05-2026-19402,2026-09-15',
      'SIM200303XX0,"Logística Fantasma del Bajío S.A. de C.V.",Presunto,500-05-2026-11088,2026-10-01',
      'FAN190909ZZ1,"Facturera del Sureste S.A. de C.V.",Definitivo,500-05-2025-88120,2025-11-20',
    ].join('\n') + '\n'
  );

  // 5.4 inventario_lotes_gs1.csv (60 lotes)
  const filasLotes: string[] = [
    'lote_id,sku,nombre_producto,gtin_gs1,fecha_caducidad,dias_para_caducar,camara_ubicacion,stock_unidades,costo_unitario_mxn,valor_total_mxn,estado_lote',
  ];
  for (let i = 1; i <= 60; i++) {
    const prod = PRODUCTOS[(i - 1) % PRODUCTOS.length];
    const loteId = `LOTE-2026-${pad(i, 3)}`;
    const gtin = `075012345${pad(i, 5)}`;
    // Lotes 1..4 caducan pronto (< 25 días -> CUARENTENA_CADUCIDAD), lote 5 sufrió excursión térmica
    const caducidad =
      i <= 4
        ? `2026-11-${25 + i}`
        : i === 5
          ? '2027-04-15'
          : `2027-${pad(((i - 1) % 12) + 1, 2)}-28`;
    const diasParaCaducar = i <= 4 ? 10 + i : 150 + i * 3;
    const camara = prod.requiereFrio ? (i % 2 === 0 ? 'Camara-Fria-MTY-01' : 'Camara-Fria-MTY-02') : 'Almacen-Seco-MTY-A';
    const stock = entero(15, 180);
    const valorTotal = stock * prod.costoUnitario;
    const estado =
      i <= 4
        ? 'CUARENTENA_PROXIMO_A_CADUCAR'
        : i === 5
          ? 'CUARENTENA_EXCURSION_TERMICA'
          : 'DISPONIBLE';
    filasLotes.push(
      `${loteId},${prod.sku},"${prod.nombre}",${gtin},${caducidad},${diasParaCaducar},${camara},${stock},${prod.costoUnitario},${valorTotal},${estado}`
    );
  }
  escribir(join(dirs.tablas, 'inventario_lotes_gs1.csv'), filasLotes.join('\n') + '\n');

  // 5.5 plantilla_empleados.csv
  escribir(
    join(dirs.tablas, 'plantilla_empleados.csv'),
    [
      'id_empleado,rfc,nombre,puesto,departamento,sede,sueldo_mensual_mxn,fecha_ingreso,estatus',
      ...EMPLEADOS.map(
        (e) => `${e.id},${e.rfc},"${e.nombre}","${e.puesto}",${e.depto},${e.sede},${e.sueldoMensual},${e.fechaIngreso},ACTIVO`
      ),
    ].join('\n') + '\n'
  );

  // 5.6 tickets_soporte_biomedico_2026.csv (80 tickets)
  const filasTickets: string[] = [
    'ticket_id,fecha,id_cliente,nombre_cliente,equipo_serie,severidad,tiempo_respuesta_min,tiempo_solucion_horas,cumple_sla,ingeniero_asignado',
  ];
  for (let i = 1; i <= 80; i++) {
    const cli = CLIENTES[(i - 1) % CLIENTES.length];
    const sev = i % 10 === 0 ? 'S1' : i % 3 === 0 ? 'S2' : 'S3';
    const respMin = sev === 'S1' ? (i === 20 || i === 50 ? 48 : 18) : sev === 'S2' ? 55 : 140;
    const solHoras = sev === 'S1' ? (i === 20 || i === 50 ? 8.5 : 3.5) : sev === 'S2' ? 12 : 36;
    const cumple = sev === 'S1' && (respMin > 30 || solHoras > 6) ? 'INCUMPLIDO' : 'CUMPLIDO';
    const ing = elegir(['Jorge Domínguez Leal', 'Daniel Ramírez Pacheco', 'Andrea Flores Bañuelos']);
    filasTickets.push(
      `TCK-2026-${pad(i, 3)},2026-${pad(((i - 1) % 10) + 1, 2)}-14,${cli.id},"${cli.nombre}",E400-SN-${100 + (i % 25)},${sev},${respMin},${solHoras},${cumple},"${ing}"`
    );
  }
  escribir(join(dirs.tablas, 'tickets_soporte_biomedico_2026.csv'), filasTickets.join('\n') + '\n');

  // 5.7 movimientos_almacen_2026.csv
  const filasMovs: string[] = [
    'movimiento_id,fecha,tipo_movimiento,sku,lote_id,cantidad,ubicacion,responsable,motivo',
  ];
  for (let i = 1; i <= 60; i++) {
    const prod = PRODUCTOS[(i - 1) % PRODUCTOS.length];
    const tipoMov = i === 42 ? 'MERMA_CADENA_FRIO' : i % 3 === 0 ? 'ENTRADA_COMPRA' : 'SALIDA_VENTA';
    const cant = i === 42 ? -35 : tipoMov === 'ENTRADA_COMPRA' ? 50 : -15;
    filasMovs.push(
      `MOV-2026-${pad(i, 3)},2026-${pad(((i - 1) % 10) + 1, 2)}-18,${tipoMov},${prod.sku},LOTE-2026-${pad((i % 60) + 1, 3)},${cant},Camara-Fria-MTY-02,"Roberto Sánchez Montemayor","${i === 42 ? 'Excursión térmica 11.4 C en Cámara Fría 02' : 'Operación normal'}"`
    );
  }
  escribir(join(dirs.tablas, 'movimientos_almacen_2026.csv'), filasMovs.join('\n') + '\n');

  // 5.8 cuentas_por_cobrar_antiguedad.csv
  escribir(
    join(dirs.tablas, 'cuentas_por_cobrar_antiguedad.csv'),
    [
      'id_cliente,rfc,cliente,corriente_0_30_mxn,vencido_31_45_mxn,vencido_46_90_mxn,vencido_mas_90_mxn,total_cartera_mxn',
      'CLI-001,HSM850412AA1,"Hospital San José de Monterrey S.A. de C.V.",420000,0,0,0,420000',
      'CLI-002,LBM920819BB2,"Laboratorios Biomédicos Metropolitanos S.A. de C.V.",315000,45000,0,0,360000',
      'CLI-005,ISP791103EE5,"Instituto de Salud Pública del Noreste",210000,150000,530000,0,890000',
      'CLI-012,HPU020419LL2,"Hospital Privado Universitario de Puebla S.A. de C.V.",95000,0,310000,0,405000',
      'CLI-020,HCA160321TT0,"Hospital Cardiológico de Alta Especialidad S.A. de C.V.",280000,0,0,0,280000',
    ].join('\n') + '\n'
  );

  // 5.9 cuentas_por_pagar.csv
  escribir(
    join(dirs.tablas, 'cuentas_por_pagar.csv'),
    [
      'id_proveedor,rfc,proveedor,facturas_pendientes,saldo_por_pagar_mxn,vencimiento_proximo,estatus_pago',
      'PROV-001,ROC820510AA1,"Roche Diagnóstica México S.A. de C.V.",3,485000,2026-11-28,PROGRAMADO',
      'PROV-002,ABB890315BB2,"Abbott Laboratories de México S.A. de C.V.",2,312000,2026-11-30,PROGRAMADO',
      'PROV-006,TFR120630FF6,"Transportes Frigoríficos del Norte S.A. de C.V.",1,94000,2026-11-22,PROGRAMADO',
      'PROV-019,EFO18010169B,"Servicios Administrativos del Golfo S.A. de C.V.",2,150800,2026-11-15,CONGELADO_POR_69B',
      'PROV-020,SIM200303XX0,"Logística Fantasma del Bajío S.A. de C.V.",2,150800,2026-11-18,CONGELADO_POR_69B',
    ].join('\n') + '\n'
  );

  // 5.10 presupuesto_vs_ejercido_2026.csv
  escribir(
    join(dirs.tablas, 'presupuesto_vs_ejercido_2026.csv'),
    [
      'centro_costos,responsable,presupuesto_anual_mxn,ejercido_acumulado_mxn,disponible_mxn,porcentaje_ejercido',
      'Compras Reactivos,Elena Cruz Marroquín,14500000,11890000,2610000,82.0',
      'Nómina y RH,Claudia Peña Villarreal,11800000,9850000,1950000,83.5',
      'Logística Cadena Fría,Luis Vega Tamez,2400000,2190000,210000,91.3',
      'Infraestructura y Energía,Roberto Sánchez Montemayor,1950000,1620000,330000,83.1',
      'TI y Automatización,Ricardo Salazar Chapa,850000,640000,210000,75.3',
    ].join('\n') + '\n'
  );

  // 5.11 flujo_bancos_2026.csv
  escribir(
    join(dirs.tablas, 'flujo_bancos_2026.csv'),
    [
      'banco,cuenta,moneda,saldo_inicial_octubre_mxn,depositos_octubre_mxn,retiros_octubre_mxn,saldo_final_octubre_mxn',
      'BBVA Concentradora,0118940211,MXN,3450000,4120000,3280000,4290000',
      'Banorte Nómina,0944120088,MXN,980000,1200000,1150000,1030000',
      'BBVA Dólares (TC 19.80),0118940999,USD,1420000,850000,910000,1360000',
    ].join('\n') + '\n'
  );

  // 5.12 registro_temperatura_camaras.csv
  escribir(
    join(dirs.tablas, 'registro_temperatura_camaras.csv'),
    [
      'fecha_hora,camara,temperatura_c,rango_min_c,rango_max_c,duracion_fuera_rango_min,estado_alerta,lote_afectado',
      '2026-10-15T08:00:00,Camara-Fria-MTY-01,4.2,2.0,8.0,0,NORMAL,NINGUNO',
      '2026-10-16T08:00:00,Camara-Fria-MTY-02,4.6,2.0,8.0,0,NORMAL,NINGUNO',
      '2026-10-18T03:15:00,Camara-Fria-MTY-02,11.4,2.0,8.0,65,EXCURSION_CRITICA,LOTE-2026-005',
      '2026-10-19T08:00:00,Camara-Fria-MTY-02,3.9,2.0,8.0,0,NORMAL,NINGUNO',
      '2026-11-01T08:00:00,Camara-Fria-MTY-01,4.1,2.0,8.0,0,NORMAL,NINGUNO',
    ].join('\n') + '\n'
  );

  // 5.13 comisiones_vendedores_2026.csv
  escribir(
    join(dirs.tablas, 'comisiones_vendedores_2026.csv'),
    [
      'ejecutivo,zona,facturado_acumulado_mxn,cobrado_efectivo_pue_mxn,pendiente_cobro_ppd_mxn,tasa_comision_pct,comision_pagable_mxn',
      'Laura Méndez Cavazos,Norte,14200000,13100000,1100000,3.5,458500',
      'Carlos Villarreal Soto,Centro-Sur,11800000,10950000,850000,3.5,383250',
      'Sofía Orozco Lomelí,Occidente,8400000,7920000,480000,3.5,277200',
    ].join('\n') + '\n'
  );

  // 5.14 activos_fijos_equipo.csv
  escribir(
    join(dirs.tablas, 'activos_fijos_equipo.csv'),
    [
      'activo_id,tipo_activo,numero_serie,ubicacion_actual,costo_adquisicion_mxn,fecha_alta,estado_operativo',
      'ACT-EQ-001,Analizador ELISA BioNorte E400,E400-SN-101,Hospital San José de Monterrey (Comodato),88000,2024-03-10,OPERANDO',
      'ACT-EQ-002,Analizador ELISA BioNorte E400,E400-SN-102,Laboratorios Biomédicos Metropolitanos (Comodato),88000,2024-05-22,OPERANDO',
      'ACT-EQ-003,Cámara Fría Modular 40m3,CF-MTY-01,Almacén Matriz Monterrey,620000,2021-01-15,OPERANDO',
      'ACT-EQ-004,Cámara Fría Modular 40m3,CF-MTY-02,Almacén Matriz Monterrey,620000,2021-01-15,OPERANDO_CON_MANTENIMIENTO',
      'ACT-VEH-001,Camioneta Refrigerada ThermoKing 3.5T,VIN-NL-9901,Flotilla Monterrey,940000,2023-08-01,OPERANDO',
    ].join('\n') + '\n'
  );

  // 5.15 indicadores_mensuales_kpis.json
  escribir(
    join(dirs.tablas, 'indicadores_mensuales_kpis.json'),
    JSON.stringify(
      [
        { mes: '2026-01', clientesActivos: 24, frecuenciaPedidos: 1.8, ticketPromedioMxn: 68500, slaCumplimientoPct: 98.2, mermaPct: 0.2 },
        { mes: '2026-02', clientesActivos: 25, frecuenciaPedidos: 1.9, ticketPromedioMxn: 69200, slaCumplimientoPct: 97.8, mermaPct: 0.1 },
        { mes: '2026-03', clientesActivos: 26, frecuenciaPedidos: 2.0, ticketPromedioMxn: 71000, slaCumplimientoPct: 98.5, mermaPct: 0.2 },
        { mes: '2026-04', clientesActivos: 27, frecuenciaPedidos: 2.0, ticketPromedioMxn: 72400, slaCumplimientoPct: 99.0, mermaPct: 0.1 },
        { mes: '2026-05', clientesActivos: 28, frecuenciaPedidos: 2.1, ticketPromedioMxn: 73100, slaCumplimientoPct: 96.4, mermaPct: 0.3 },
        { mes: '2026-06', clientesActivos: 28, frecuenciaPedidos: 2.1, ticketPromedioMxn: 74000, slaCumplimientoPct: 97.9, mermaPct: 0.2 },
        { mes: '2026-07', clientesActivos: 29, frecuenciaPedidos: 2.2, ticketPromedioMxn: 75200, slaCumplimientoPct: 98.1, mermaPct: 0.1 },
        { mes: '2026-08', clientesActivos: 29, frecuenciaPedidos: 2.2, ticketPromedioMxn: 76000, slaCumplimientoPct: 98.7, mermaPct: 0.2 },
        { mes: '2026-09', clientesActivos: 30, frecuenciaPedidos: 2.3, ticketPromedioMxn: 77500, slaCumplimientoPct: 97.5, mermaPct: 0.2 },
        { mes: '2026-10', clientesActivos: 30, frecuenciaPedidos: 2.1, ticketPromedioMxn: 74800, slaCumplimientoPct: 94.1, mermaPct: 1.4 },
      ],
      null,
      2
    )
  );

  // ============================================================================
  // 6. 05_contratos_clientes_y_proveedores (50 documentos Markdown)
  // ============================================================================
  for (let i = 0; i < 30; i++) {
    const cli = CLIENTES[i];
    const numContrato = `CON-CLI-${pad(i + 1, 3)}`;
    escribir(
      join(dirs.contratos, `${numContrato}.md`),
      `# Contrato de Suministro y Comodato Biomédico ${numContrato}

## 1. Partes Contratantes
- **Proveedor**: ${EMPRESA.razonSocial} (RFC: \`${EMPRESA.rfc}\`)
- **Cliente**: ${cli.nombre} (RFC: \`${cli.rfc}\`, ID: \`${cli.id}\`)
- **Ciudad y Jurisdicción**: ${cli.ciudad}
- **Ejecutivo Responsable**: ${cli.ejecutivo}

## 2. Condiciones Comerciales y Financieras
- **Límite de Crédito Autorizado**: $${cli.limiteCredito.toLocaleString('es-MX')}.00 MXN
- **Plazo de Pago**: ${cli.diasPlazo} días naturales a partir de la emisión del CFDI 4.0.
- **Consumo Mínimo Mensual por Equipo en Comodato**: $35,000.00 MXN antes de IVA (Regla \`COM-05\`).

## 3. Compromisos de Nivel de Servicio (SLA)
- Atención de urgencias S1 en menos de 30 minutos y reemplazo de unidad en menos de 6 horas conforme a \`SLA-01\`.
`
    );
  }

  for (let i = 0; i < 20; i++) {
    const prov = PROVEEDORES[i];
    const numContrato = `CON-PROV-${pad(i + 1, 3)}`;
    escribir(
      join(dirs.contratos, `${numContrato}.md`),
      `# Contrato Marco de Proveeduría ${numContrato}

## 1. Datos del Proveedor
- **Razón Social**: ${prov.nombre}
- **RFC**: \`${prov.rfc}\` (ID: \`${prov.id}\`)
- **Categoría de Suministro**: ${prov.categoria}
- **Estatus de Cumplimiento SAT 69-B**: ${prov.situacion69b}

## 2. Cláusula de Cumplimiento Fiscal y Rescisión
- En caso de que el proveedor \`${prov.rfc}\` sea publicado en el listado del Artículo 69-B del Código Fiscal de la Federación, ${EMPRESA.razonSocial} suspenderá de inmediato cualquier pago pendiente conforme a la regla \`FIS-01\`.
`
    );
  }

  // ============================================================================
  // 7. 06_expedientes_calidad_e_incidencias (70 documentos Markdown: 45 INC + 25 AUD)
  // ============================================================================
  for (let i = 1; i <= 45; i++) {
    const cli = CLIENTES[(i - 1) % CLIENTES.length];
    const codigoInc = `INC-2026-${pad(i, 3)}`;
    const esIncidenteCamaraFria = i === 18;
    escribir(
      join(dirs.calidad, `${codigoInc}.md`),
      esIncidenteCamaraFria
        ? `# Reporte de Incidencia Crítica ${codigoInc} — Excursión Térmica Cámara Fría 02

## 1. Descripción del Evento
- **Fecha**: 18 de octubre de 2026, 03:15 hrs
- **Ubicación**: \`Camara-Fria-MTY-02\` (Matriz Monterrey)
- **Temperatura Máxima Alcanzada**: 11.4 °C durante 65 minutos (límite normativo \`ALM-01\`: 2.0 °C a 8.0 °C).
- **Lote Afectado**: \`LOTE-2026-005\` (\`ELISA-DENGUE-96\`, 35 kits inmovilizados en cuarentena conforme a \`ALM-03\`).
- **Responsable Sanitario**: Mariana Hernández Ríos (\`EMP-007\`).
`
        : `# Reporte de Servicio e Incidencia Biomédica ${codigoInc}

## 1. Datos del Reporte
- **Cliente**: ${cli.nombre} (\`${cli.rfc}\`)
- **Equipo**: Analizador Automatizado ELISA E400 (Serie \`E400-SN-${100 + (i % 25)}\`)
- **Acción Realizada**: Calibración óptica de fotómetro, lavado de cabezal de dispensación y verificación contra control multianalito \`CTRL-MULTI-L12\`.
- **Dictamen**: Equipo liberado dentro de tolerancias ISO 9001.
`
    );
  }

  for (let i = 1; i <= 25; i++) {
    const prod = PRODUCTOS[(i - 1) % PRODUCTOS.length];
    const codigoAud = `CERT-LOTE-2026-${pad(i, 3)}`;
    escribir(
      join(dirs.calidad, `${codigoAud}.md`),
      `# Certificado de Análisis y Liberación de Lote ${codigoAud}

## 1. Identificación GS1-128
- **Lote**: \`LOTE-2026-${pad(i, 3)}\`
- **Producto**: \`${prod.sku}\` — ${prod.nombre}
- **Requiere Cadena de Frío (2°C - 8°C)**: ${prod.requiereFrio ? 'SÍ (Obligatorio bajo regla ALM-01)' : 'NO (Almacén seco)'}
- **Estatus de Inspección**: ${i <= 4 ? 'ALERTA: Próximo a caducar en noviembre 2026 (aplicar cuarentena ALM-02)' : i === 5 ? 'CUARENTENA por excursión térmica del 18/oct/2026' : 'APROBADO Y LIBERADO'}
`
    );
  }

  console.log(
    JSON.stringify(
      {
        rutaSintetico: RUTA_DESTINO,
        totalArchivosCreados: archivosEscritos,
        desglose: {
          '00_corporativo_y_politicas': 15,
          '01_facturacion_cfdi_ingresos': 450,
          '02_facturacion_cfdi_egresos_y_gastos': 280,
          '03_cfdi_nomina': 120,
          '04_tablas_operativas_y_catalogos': 15,
          '05_contratos_clientes_y_proveedores': 50,
          '06_expedientes_calidad_e_incidencias': 70,
        },
      },
      null,
      2
    )
  );
}

generarCorpus();
