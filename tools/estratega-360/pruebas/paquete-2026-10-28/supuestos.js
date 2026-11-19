/*
 * Supuestos del caso de laboratorio "Grupo Ceiba 360" (EMPRESA FICTICIA, DATOS DUMMY).
 * Nada de aqui describe a una persona o negocio real. Cada cifra es un supuesto declarado
 * que la persona puede cambiar en la entrevista o en los controles del prototipo.
 * Se carga igual en Node (genera-seeds.js) y en el navegador (prototipo): define globalThis.SUPUESTOS.
 */
(function () {
  const S = {
    caso: 'Grupo Ceiba 360 (ficticio)',
    semilla: 360,
    inicio: '2025-01',
    corte: '2026-09',
    fin: '2031-12',

    politica: {
      isr: 0.30,               // LISR art. 9 (tasa PM); simplificado, sin pagos provisionales
      ptu: 0.10,               // LFT art. 117; base simplificada = utilidad fiscal del ano
      isrDividendo: 0.10,      // LISR art. 140: 10% adicional, retencion definitiva a persona fisica
      reservaPct: 0.05,        // LGSM art. 20
      reservaTopePct: 0.20,    // LGSM art. 20: hasta la quinta parte del capital social
      payout: 0.40,            // politica de dividendos propuesta (40% de la utilidad libre)
      cajaMinMeses: 3,         // caja minima antes de repartir: 3 meses de gasto fijo
      dso: 30, dpo: 20,        // dias de cobro y de pago
      inflPrecio: 0.04, inflCostos: 0.04,
      tasaDeuda: 0.155,        // linea revolvente: TIIE ~ Banxico 6.50% + 9 pp (supuesto)
      wacc: 0.22,              // costo de capital para VP (supuesto de etapa temprana)
      multiploArr: 3.0,        // valor de salida = ARR x 3 (conservador, supuesto)
      cargaSocios: 1.10,       // ISN y prestaciones minimas sobre la retribucion de socios
      cargaEquipo: 1.35,       // IMSS, INFONAVIT, ISN y prestaciones sobre nomina contratada
      comisionOrigenAliado: 0.15, // 15% del ingreso del primer ano de cada cliente originado
      comisionCRO: 0.03,       // 3% del ingreso del primer ano de clientes directos
      regaliaIP: 0.12,         // licencia intra-grupo de la Fabrica a cada vertical
      bonoPctEbitda: 0.10,     // bolsa anual de bono = 10% del EBITDA si margen >= 15%
      bonoUmbralMargen: 0.15,
      jvUmbralMrr: 250000, jvMesesSostenidos: 6,
      jvTramos: [ { mrr: 1000000, pct: 0.35 }, { mrr: 500000, pct: 0.275 }, { mrr: 250000, pct: 0.20 } ],
      ventanaRiesgoMeses: 24,  // meses en que el tiempo de socios se paga debajo de mercado
      pool: 0.10,              // bolsa de opciones para talento (holding)
      multiplicadores: { efectivo: 2.0, ip: 1.5, tiempo: 2.0, red: 1.0 }
    },

    escenarios: {
      base:        { crec: 1.00, churn: 1.00, precio: 1.00, conv: 1.00 },
      conservador: { crec: 0.70, churn: 1.25, precio: 0.95, conv: 0.85 },
      agresivo:    { crec: 1.30, churn: 0.85, precio: 1.05, conv: 1.10 }
    },

    // Fases de retribucion fija de socios: se sube de fase cuando el MRR del grupo cruza el umbral (no se baja).
    fases: [
      { id: 'F0', nombre: 'Arranque',     umbralMrr: 0 },
      { id: 'F1', nombre: 'Traccion',     umbralMrr: 250000 },
      { id: 'F2', nombre: 'Escala',       umbralMrr: 1000000 },
      { id: 'F3', nombre: 'Mercado',      umbralMrr: 2500000 }
    ],

    entidades: [
      { id: 'H', nombre: 'Ceiba Holding, S.A.P.I. de C.V.', tipo: 'holding', rol: 'Tenedora: capital de socios, gobierno, politica de dividendos y bolsa de opciones', responsabilidad: 'Limitada al pago de sus acciones (LGSM art. 87). No opera ni contrata personal.' },
      { id: 'FAB', nombre: 'Ceiba Fabrica, S.A. de C.V.', tipo: 'opco', padre: 'H', pct: 0.999, rol: 'Desarrolla y opera las herramientas; duena de la propiedad intelectual; licencia a verticales', responsabilidad: 'Responde por SLA tecnico, seguridad y datos personales (LFPDPPP). Contrata desarrollo y soporte.' },
      { id: 'COM', nombre: 'Ceiba Comercial, S.A. de C.V.', tipo: 'opco', padre: 'H', pct: 0.999, rol: 'Vende, factura (CFDI) y atiende a clientes de todas las verticales', responsabilidad: 'Responde ante el cliente por el contrato comercial y la facturacion. Contrata ventas e implementacion.' },
      { id: 'V1', nombre: 'Ceiba Salud', tipo: 'vertical', padre: 'H', rol: 'Vehiculo de la vertical Salud (unidad de negocio; JV al convertir)', responsabilidad: 'Antes de convertir: unidad de negocio de Comercial. Despues: SAPI propia con su aliado.' },
      { id: 'V2', nombre: 'Ceiba Comercio', tipo: 'vertical', padre: 'H', rol: 'Vehiculo de la vertical Comercio', responsabilidad: 'Idem' },
      { id: 'V3', nombre: 'Ceiba Industria', tipo: 'vertical', padre: 'H', rol: 'Vehiculo de la vertical Industria y logistica', responsabilidad: 'Idem' },
      { id: 'V4', nombre: 'Ceiba Despachos', tipo: 'vertical', padre: 'H', rol: 'Vertical Servicios profesionales (sin aliado vertical: lugar abierto)', responsabilidad: 'Unidad de negocio de Comercial.' }
    ],

    verticales: [
      { id: 'V1', nombre: 'Salud', aliado: 'P05', revShare: 0.08 },
      { id: 'V2', nombre: 'Comercio', aliado: 'P06', revShare: 0.07 },
      { id: 'V3', nombre: 'Industria y logistica', aliado: 'P07', revShare: 0.10 },
      { id: 'V4', nombre: 'Servicios profesionales', aliado: null, revShare: 0 }
    ],

    // ticket/setup en MXN sin IVA (2025); churn y crec mensuales; mercado = cuentas alcanzables
    nichos: [
      { id: 'N01', vertical: 'V1', nombre: 'Clinicas dentales',            ticket: 2900,  setup: 6000,  churn: 0.020, conv: 0.12, leads0: 45,  crec: 0.019, cac: 4200,  costoVar: 0.14, shareAliado: 0.45, mercado: 8000,  lanz: '2025-01', activos0: 6 },
      { id: 'N02', vertical: 'V1', nombre: 'Consultorios medicos',         ticket: 1490,  setup: 2500,  churn: 0.030, conv: 0.10, leads0: 60,  crec: 0.017, cac: 2100,  costoVar: 0.16, shareAliado: 0.35, mercado: 15000, lanz: '2025-06', activos0: 0 },
      { id: 'N03', vertical: 'V1', nombre: 'Laboratorios clinicos',        ticket: 5900,  setup: 18000, churn: 0.015, conv: 0.08, leads0: 15,  crec: 0.015, cac: 9500,  costoVar: 0.12, shareAliado: 0.55, mercado: 1200,  lanz: '2027-01', activos0: 0 },
      { id: 'N04', vertical: 'V2', nombre: 'Abarrotes y conveniencia',     ticket: 990,   setup: 0,     churn: 0.045, conv: 0.10, leads0: 120, crec: 0.017, cac: 650,   costoVar: 0.18, shareAliado: 0.60, mercado: 20000, lanz: '2025-03', activos0: 0 },
      { id: 'N05', vertical: 'V2', nombre: 'Distribuidoras mayoristas',    ticket: 7500,  setup: 25000, churn: 0.015, conv: 0.07, leads0: 12,  crec: 0.015, cac: 14000, costoVar: 0.12, shareAliado: 0.40, mercado: 900,   lanz: '2025-09', activos0: 0 },
      { id: 'N06', vertical: 'V2', nombre: 'Restaurantes',                 ticket: 1890,  setup: 3000,  churn: 0.040, conv: 0.09, leads0: 52,  crec: 0.017, cac: 2400,  costoVar: 0.16, shareAliado: 0.30, mercado: 6000,  lanz: '2026-06', activos0: 0 },
      { id: 'N07', vertical: 'V3', nombre: 'Manufactura con ERP',          ticket: 12500, setup: 45000, churn: 0.012, conv: 0.06, leads0: 9,  crec: 0.014, cac: 26000, costoVar: 0.10, shareAliado: 0.65, mercado: 600,   lanz: '2025-07', activos0: 0 },
      { id: 'N08', vertical: 'V3', nombre: 'Exportadores (etiquetas GS1)', ticket: 4900,  setup: 12000, churn: 0.018, conv: 0.08, leads0: 16,  crec: 0.015, cac: 7800,  costoVar: 0.12, shareAliado: 0.40, mercado: 1500,  lanz: '2026-01', activos0: 0 },
      { id: 'N09', vertical: 'V3', nombre: 'Transportistas de carga',      ticket: 3900,  setup: 8000,  churn: 0.025, conv: 0.07, leads0: 20,  crec: 0.015, cac: 6500,  costoVar: 0.14, shareAliado: 0.35, mercado: 2000,  lanz: '2027-06', activos0: 0 },
      { id: 'N10', vertical: 'V4', nombre: 'Despachos contables',          ticket: 2490,  setup: 4000,  churn: 0.022, conv: 0.11, leads0: 34,  crec: 0.017, cac: 3200,  costoVar: 0.14, shareAliado: 0,    mercado: 6000,  lanz: '2026-04', activos0: 0 },
      { id: 'N11', vertical: 'V4', nombre: 'Despachos legales',            ticket: 3490,  setup: 6000,  churn: 0.020, conv: 0.09, leads0: 16,  crec: 0.015, cac: 4800,  costoVar: 0.14, shareAliado: 0,    mercado: 2500,  lanz: '2027-01', activos0: 0 }
    ],

    // NOVA: Oferta (productos modulares). precio = referencia de lista; la monetizacion vive en el nicho.
    ofertas: [
      { id: 'O1', nombre: 'Recepcion con voz',        tipo: 'app',           modulos: 'agenda, voz local, recordatorios', reuso: 0.78 },
      { id: 'O2', nombre: 'Ventas por WhatsApp',      tipo: 'app',           modulos: 'catalogo, pedidos, cobranza',     reuso: 0.64 },
      { id: 'O3', nombre: 'Tablero con agente',       tipo: 'herramienta',   modulos: 'capa semantica, dbt, alertas',    reuso: 0.81 },
      { id: 'O4', nombre: 'Buzon fiscal CFDI',        tipo: 'herramienta',   modulos: 'descarga SAT, conciliacion',      reuso: 0.70 },
      { id: 'O5', nombre: 'Etiquetado GS1',           tipo: 'herramienta',   modulos: 'GTIN, SSCC, impresion',           reuso: 0.88 },
      { id: 'O6', nombre: 'Mesa de soporte ERP',      tipo: 'producto',      modulos: 'mesa experta, extractor, SLA',    reuso: 0.55 },
      { id: 'O7', nombre: 'Implementacion a medida',  tipo: 'servicio',      modulos: 'FDE, integraciones, migracion',   reuso: 0.30 }
    ],

    // NOVA: Vehiculo (como se entrega y se cobra)
    vehiculos: [
      { id: 'VH1', nombre: 'Suscripcion directa (SaaS)',          comisionCanal: 0 },
      { id: 'VH2', nombre: 'Marca blanca via aliado vertical',    comisionCanal: 0.15 },
      { id: 'VH3', nombre: 'Implementacion + suscripcion (FDE)',  comisionCanal: 0 },
      { id: 'VH4', nombre: 'Integrador / marketplace',            comisionCanal: 0.20 }
    ],

    // NOVA: Atencion (como se capta y se sostiene)
    canales: [
      { id: 'A1', nombre: 'Contenido organico' },
      { id: 'A2', nombre: 'Anuncios de desempeno' },
      { id: 'A3', nombre: 'Referidos de aliados' },
      { id: 'A4', nombre: 'Prospeccion WhatsApp y correo' },
      { id: 'A5', nombre: 'Eventos y camaras' }
    ],

    // nicho x oferta: peso del ingreso del nicho por oferta y vehiculo principal
    nichoOferta: [
      ['N01','O1',0.70,'VH2'],['N01','O3',0.20,'VH1'],['N01','O4',0.10,'VH1'],
      ['N02','O1',0.85,'VH1'],['N02','O4',0.15,'VH1'],
      ['N03','O1',0.40,'VH3'],['N03','O3',0.40,'VH3'],['N03','O7',0.20,'VH3'],
      ['N04','O2',1.00,'VH2'],
      ['N05','O2',0.45,'VH3'],['N05','O3',0.35,'VH3'],['N05','O7',0.20,'VH3'],
      ['N06','O2',0.70,'VH1'],['N06','O1',0.30,'VH1'],
      ['N07','O6',0.50,'VH4'],['N07','O3',0.25,'VH3'],['N07','O7',0.25,'VH3'],
      ['N08','O5',0.80,'VH1'],['N08','O4',0.20,'VH1'],
      ['N09','O2',0.40,'VH1'],['N09','O4',0.30,'VH1'],['N09','O3',0.30,'VH1'],
      ['N10','O4',0.75,'VH1'],['N10','O3',0.25,'VH1'],
      ['N11','O4',0.40,'VH1'],['N11','O3',0.30,'VH1'],['N11','O1',0.30,'VH1']
    ],

    // nicho x canal: mezcla de clientes nuevos por canal de atencion (suma 1 por nicho)
    nichoCanal: {
      N01: { A1: 0.20, A2: 0.25, A3: 0.40, A4: 0.10, A5: 0.05 },
      N02: { A1: 0.30, A2: 0.35, A3: 0.25, A4: 0.10, A5: 0.00 },
      N03: { A1: 0.10, A2: 0.10, A3: 0.50, A4: 0.10, A5: 0.20 },
      N04: { A1: 0.10, A2: 0.20, A3: 0.55, A4: 0.15, A5: 0.00 },
      N05: { A1: 0.10, A2: 0.10, A3: 0.40, A4: 0.25, A5: 0.15 },
      N06: { A1: 0.25, A2: 0.40, A3: 0.20, A4: 0.15, A5: 0.00 },
      N07: { A1: 0.10, A2: 0.05, A3: 0.60, A4: 0.10, A5: 0.15 },
      N08: { A1: 0.20, A2: 0.25, A3: 0.35, A4: 0.10, A5: 0.10 },
      N09: { A1: 0.20, A2: 0.30, A3: 0.30, A4: 0.20, A5: 0.00 },
      N10: { A1: 0.35, A2: 0.35, A3: 0.00, A4: 0.20, A5: 0.10 },
      N11: { A1: 0.35, A2: 0.30, A3: 0.00, A4: 0.25, A5: 0.10 }
    },

    // Participantes. tarifa = valor de mercado mensual de su tiempo a tiempo completo (180 h).
    participantes: [
      { id: 'P01', nombre: 'Mariana Ruiz',    tipo: 'socio_interno', rol: 'Direccion general y estrategia', horasMes: 180, tarifa: 140000, efectivo: 600000,  ip: 0,      red: 300000, retrib: [35000, 65000, 95000, 140000], pesoBono: 0.30 },
      { id: 'P02', nombre: 'Diego Paredes',   tipo: 'socio_interno', rol: 'Fabrica y tecnologia',          horasMes: 180, tarifa: 130000, efectivo: 150000,  ip: 900000, red: 0,      retrib: [35000, 60000, 90000, 130000], pesoBono: 0.30 },
      { id: 'P03', nombre: 'Sofia Lara',      tipo: 'socio_interno', rol: 'Comercial y atencion',          horasMes: 160, tarifa: 110000, efectivo: 100000,  ip: 0,      red: 400000, retrib: [25000, 45000, 70000, 110000], pesoBono: 0.25, comisionCRO: true },
      { id: 'P04', nombre: 'Andres Mora',     tipo: 'socio_interno', rol: 'Finanzas y cumplimiento (parcial)', horasMes: 60, tarifa: 120000, efectivo: 1200000, ip: 0,     red: 0,      retrib: [0, 15000, 25000, 45000], pesoBono: 0.15 },
      { id: 'P05', nombre: 'Dra. Elena Vidal', tipo: 'aliado_vertical', vertical: 'V1', rol: 'Lider de vertical Salud: validacion clinica, red de 120 clinicas, soporte nivel 2', horasMes: 40, tarifa: 120000, red: 600000 },
      { id: 'P06', nombre: 'Ramiro Perez',    tipo: 'aliado_vertical', vertical: 'V2', rol: 'Lider de vertical Comercio: red de 800 tiendas, distribucion, cobranza en campo', horasMes: 32, tarifa: 100000, red: 900000 },
      { id: 'P07', nombre: 'Laura Garza',     tipo: 'aliado_vertical', vertical: 'V3', rol: 'Lider de vertical Industria: consultora ERP con 45 clientes, implementacion', horasMes: 48, tarifa: 150000, red: 1100000 },
      { id: 'P08', nombre: 'Faro Marketing',  tipo: 'aliado_transversal', rol: 'Atencion: contenido, anuncios y medicion para todas las verticales', horasMes: 120, tarifa: 90000, fee: 20000, pct: 0.010, desde: '2025-06', phantom: 0.010 },
      { id: 'P09', nombre: 'Ortiz y Asociados', tipo: 'aliado_transversal', rol: 'Contable, fiscal y societario del grupo', horasMes: 40, tarifa: 95000, fee: 18000, pct: 0, desde: '2025-01', phantom: 0.005 },
      { id: 'P10', nombre: 'Nube Segura',     tipo: 'aliado_transversal', rol: 'Infraestructura, respaldo y ciberseguridad', horasMes: 40, tarifa: 90000, fee: 15000, pct: 0.004, desde: '2025-03', phantom: 0.005 }
    ],

    // Plan de vida (lo que el agente indaga en la entrevista). MXN mensuales netos de su bolsillo, antes de ISR personal.
    planVida: [
      { id: 'P01', objetivoHoy: 85000,  objetivo3a: 180000, patrimonio10a: 25000000, salidaAnios: 9, riesgo: 'alto',  prioridad: 'crecimiento', dedicacion: 'completa', nota: 'Quiere construir el grupo y vender una parte en 8-10 anos' },
      { id: 'P02', objetivoHoy: 70000,  objetivo3a: 150000, patrimonio10a: 18000000, salidaAnios: 10, riesgo: 'medio', prioridad: 'equilibrio', dedicacion: 'completa', nota: 'Valora autonomia tecnica y que su codigo previo se reconozca' },
      { id: 'P03', objetivoHoy: 60000,  objetivo3a: 140000, patrimonio10a: 10000000, salidaAnios: 8, riesgo: 'medio', prioridad: 'liquidez', dedicacion: 'completa', nota: 'Hipoteca: necesita flujo mensual estable antes que dividendos' },
      { id: 'P04', objetivoHoy: 25000,  objetivo3a: 60000,  patrimonio10a: 15000000, salidaAnios: 6, riesgo: 'medio', prioridad: 'patrimonio', dedicacion: 'parcial', nota: 'Socio capitalista-operador; busca dividendos y salida ordenada' },
      { id: 'P05', objetivoHoy: 30000,  objetivo3a: 90000,  patrimonio10a: 6000000,  salidaAnios: 10, riesgo: 'medio', prioridad: 'equilibrio', dedicacion: 'parcial', nota: 'Mantiene su clinica; quiere participacion si la vertical crece' },
      { id: 'P06', objetivoHoy: 40000,  objetivo3a: 120000, patrimonio10a: 8000000,  salidaAnios: 10, riesgo: 'alto',  prioridad: 'crecimiento', dedicacion: 'parcial', nota: 'Quiere que sus tiendas aliadas vendan mas, no solo comision' },
      { id: 'P07', objetivoHoy: 50000,  objetivo3a: 150000, patrimonio10a: 12000000, salidaAnios: 8, riesgo: 'medio', prioridad: 'equilibrio', dedicacion: 'parcial', nota: 'Su consultora sigue operando; teme canibalizar sus servicios' },
      { id: 'P08', objetivoHoy: 45000,  objetivo3a: 100000, patrimonio10a: 3000000,  salidaAnios: 5, riesgo: 'bajo',  prioridad: 'liquidez', dedicacion: 'parcial', nota: 'Agencia: prefiere fee estable mas bono por resultados' },
      { id: 'P09', objetivoHoy: 18000,  objetivo3a: 35000,  patrimonio10a: 1500000,  salidaAnios: 5, riesgo: 'bajo',  prioridad: 'liquidez', dedicacion: 'parcial', nota: 'Despacho: fee, sin riesgo de capital' },
      { id: 'P10', objetivoHoy: 15000,  objetivo3a: 40000,  patrimonio10a: 1500000,  salidaAnios: 5, riesgo: 'bajo',  prioridad: 'liquidez', dedicacion: 'parcial', nota: 'Proveedor: fee mas pequena participacion virtual' }
    ],

    // Tareas y alcance (RACI) y horas asignadas por area
    areas: [
      { id: 'estrategia',  nombre: 'Estrategia y gobierno',      base: 120, por100Clientes: 2,  por10Nuevos: 0 },
      { id: 'producto',    nombre: 'Producto y fabrica',         base: 160, por100Clientes: 10, por10Nuevos: 0 },
      { id: 'comercial',   nombre: 'Ventas y alianzas',          base: 100, por100Clientes: 0,  por10Nuevos: 18 },
      { id: 'atencion',    nombre: 'Atencion y exito de cliente', base: 40, por100Clientes: 14, por10Nuevos: 4 },
      { id: 'finanzas',    nombre: 'Finanzas y cumplimiento',    base: 50,  por100Clientes: 2,  por10Nuevos: 0 },
      { id: 'vertical',    nombre: 'Conocimiento de vertical',   base: 60,  por100Clientes: 3,  por10Nuevos: 3 }
    ],
    asignaciones: [
      ['P01','estrategia',100,'A'],['P01','comercial',40,'R'],['P01','finanzas',20,'C'],['P01','vertical',20,'C'],
      ['P02','producto',160,'A'],['P02','estrategia',20,'C'],
      ['P03','comercial',100,'A'],['P03','atencion',60,'A'],
      ['P04','finanzas',50,'A'],['P04','estrategia',10,'C'],
      ['P05','vertical',25,'R'],['P05','atencion',15,'R'],
      ['P06','vertical',12,'R'],['P06','comercial',20,'R'],
      ['P07','vertical',18,'R'],['P07','comercial',15,'R'],['P07','producto',15,'C'],
      ['P08','comercial',80,'R'],
      ['P09','finanzas',24,'R'],
      ['P10','producto',24,'R']
    ],

    // Gastos generales mensuales (2025, MXN) que crecen con inflacion de costos
    gastosGenerales: { oficina: 18000, herramientas: 12000, seguros: 4000, cumplimiento: 6000, infraestructuraBase: 15000 },
    auditoriaAnual: 60000, // abril: auditoria PLD/cumplimiento y dictamenes (supuesto)

    equipo: {
      soporte:     { costo: 28000, cada: 150 },  // 1 por cada 150 clientes activos
      desarrollo:  { costo: 60000, base: 1, cada: 220 },
      ventas:      { costo: 35000, cadaNuevos: 22 },
      implementacion: { costo: 48000, cadaSetups: 8 },
      gerencias:   { costo: 90000, porFase: [0, 0, 1, 2] } // mandos medios que entran con la fase
    },

    // Inversion (capex: plataforma, integraciones, equipo) y aportaciones de capital
    capex: { '2025-01': 450000, '2025-07': 250000, '2026-03': 300000, '2027-01': 600000, '2028-01': 800000, '2029-01': 900000, '2030-01': 1000000, '2031-01': 1100000 },
    aportaciones: [
      { mes: '2025-01', P01: 600000, P02: 150000, P03: 100000, P04: 1200000 }
    ],
    // Financiamiento recomendado por el agente (se puede apagar en el prototipo para ver el camino solo con deuda)
    ronda: { mes: '2026-11', monto: 12000000, pct: 0.20, nombre: 'Inversionista semilla (por definir)' },
    cajaMinOperativa: 150000,

    // Terminos que el agente propone despues de medir el equilibrio de los terminos iniciales.
    // Cada palanca dice por que se mueve: ningun cambio sale sin su razon.
    propuesta: {
      multiplicadores: { efectivo: 1.2 },
      verticales: { V1: { revShare: 0.05, jvFactor: 0.7 }, V3: { revShare: 0.13, jvFactor: 1.75 } },
      participantes: { P07: { pctSetup: 0.40 }, P08: { pct: 0.005, topeMensual: 25000, phantom: 0.004 }, P09: { phantom: 0.001 }, P10: { pct: 0, phantom: 0.0015 } },
      razones: [
        { palanca: 'Multiplicador del efectivo 2.0 a 1.2', quien: ['P04', 'P01'], porque: 'La ronda semilla pone precio de mercado al capital; el tiempo debajo de mercado sigue en 2.0 porque es el riesgo que no se puede comprar. Baja a Andres de 1.37 a la banda.' },
        { palanca: 'Salud: rev share 8% a 5% y JV 20% a 14%', quien: ['P05'], porque: 'La vertical Salud convierte primero y es la mas grande: con 40 h al mes, 20% la deja 53% arriba del grupo.' },
        { palanca: 'Industria: rev share 10% a 13%, JV 20% a 35% y 40% del setup por implementacion', quien: ['P07'], porque: 'Laura implementa (45 000 de setup por cliente) y su vertical convierte tarde; sin esto recibe la mitad de lo que aporta.' },
        { palanca: 'Faro: 1% sin tope a 0.5% con tope de 25 000 al mes y participacion virtual 0.4%', quien: ['P08'], porque: 'Un porcentaje de ingresos sin tope para un proveedor crece mas rapido que su trabajo: recibia 1.56 veces el valor de mercado de su tiempo.' },
        { palanca: 'Ortiz y Nube: participacion virtual 0.5% a 0.10-0.15%; Nube sin % de ingresos', quien: ['P09', 'P10'], porque: 'No arriesgan capital: su referencia es el valor de mercado de su tiempo, no el retorno de los socios. Estaban en 1.64 y 2.41.' }
      ]
    }
  };
  globalThis.SUPUESTOS = S;
})();
