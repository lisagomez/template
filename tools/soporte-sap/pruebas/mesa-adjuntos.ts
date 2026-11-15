/**
 * Los adjuntos de la mesa (revisión 15 de la AISIA), EJECUTADOS: el archivo se lee como en el navegador del experto
 * (APIs web, sin servidor) y de él solo sale lo técnico; el servidor vuelve a comprobar cada código y el agente lo recibe
 * como un documento leído. Cada prueba de «no sale» siembra el dato que no debe salir y busca que no esté.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deflateRawSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { EXPERTO, POST, importa, pide } from './_mesa.mts'
import { RAIZ } from './_ayuda.ts'

const adj = await importa('src/features/soporte-sap/mesa/services/adjunto.ts')
const lee = await importa('src/features/soporte-sap/mesa/services/lee-adjunto.ts')
const { transaccionesConocidas } = await importa('src/features/soporte-sap/mesa/services/mesa.ts')
const CATALOGO: ReadonlySet<string> = transaccionesConocidas()

/** Lo que no puede salir de un adjunto: personas, empresas, identificadores y el usuario de SAP de alguien. */
const PERSONALES = ['Juan', 'Pérez', 'JUAN', 'PEREZ', 'juan.perez@aceros.mx', 'PEPJ800101AB1', 'PEPJ800101HDFRRN09', '5512345678', '012180001234567891', 'ACEROS', 'NORTE', 'ZAPATA', 'MARIA', 'JPEREZ', '12345678901']
const CON_DATOS = [
  'Usuario;Nombre;Correo;RFC;Transacción;Mensaje;Detalle',
  'JPEREZ_01;Juan Pérez;juan.perez@aceros.mx;PEPJ800101AB1;MIGO;M7053;Periodo cerrado en la sociedad 1000',
  'ZAPATA_MARIA;María Zapata;maria@aceros.mx;PEPJ800101HDFRRN09;ME21N;M7 053;Tel 5512345678 CLABE 012180001234567891',
  'JPEREZ;ACEROS DEL NORTE SA DE CV;;;MIGO;CFDI40102;Job ZFI_CIERRE_MES cancelado: DBSQL_SQL_ERROR, ver SAP Note 3797111 y /UI2/FLP, NSS 12345678901',
  ';;;;PC00_M32_CALC;;',
].join('\r\n')
const sinPersonales = (x: unknown) => { const t = JSON.stringify(x); for (const p of PERSONALES) assert.ok(!t.includes(p), `«${p}» salió del adjunto: ${t}`) }

test('adjunto · de un texto solo sale lo técnico, y ningún dato de una persona o una empresa', () => {
  const h = adj.huellaTecnica(CON_DATOS, CATALOGO)
  assert.deepEqual([...h.transacciones].sort(), ['/UI2/FLP', 'ME21N', 'MIGO', 'PC00_M32_CALC'])
  assert.deepEqual([...h.mensajes].sort(), ['CFDI40102', 'M7 053'])
  assert.ok(!JSON.stringify(h).includes('3797111'), 'el número de una SAP Note no sale: el filtro lo tomaría por dato personal')
  assert.deepEqual([...h.objetos].sort(), ['DBSQL_SQL_ERROR', 'ZFI_CIERRE_MES'])
  sinPersonales(h)
  assert.ok(!h.transacciones.includes('JUAN') && !h.objetos.includes('ZAPATA_MARIA') && !h.objetos.includes('JPEREZ_01'), 'un usuario con forma de objeto no pasa')
})

test('adjunto · CSV en UTF-8 y en Windows-1252 (lo que exporta Excel en español): filas, columnas y la misma huella', async () => {
  for (const bytes of [new TextEncoder().encode(CON_DATOS), Buffer.from(CON_DATOS, 'latin1')]) {
    const r = await lee.leeAdjunto('export.csv', new Uint8Array(bytes), CATALOGO)
    assert.ok('adjunto' in r, JSON.stringify(r))
    assert.equal(r.adjunto.tipo, 'csv'); assert.equal(r.adjunto.filas, 5); assert.equal(r.adjunto.columnas, 7); assert.equal(r.adjunto.paginas, null)
    assert.ok(r.adjunto.transacciones.includes('MIGO') && r.adjunto.mensajes.includes('M7 053'))
    sinPersonales(r.adjunto)
    assert.equal(adj.ADJUNTO.safeParse(r.adjunto).success, true, 'lo que sale cabe en el contrato, sin campos de más')
  }
})

/** Un ZIP mínimo como el de Excel: cada parte con su cabecera local y su entrada en el directorio central. */
function zipDe(partes: Record<string, string>, metodo: 0 | 8 = 8): Uint8Array {
  const locales: Buffer[] = [], centrales: Buffer[] = []
  let desplazamiento = 0
  for (const [nombre, contenido] of Object.entries(partes)) {
    const n = Buffer.from(nombre), crudo = Buffer.from(contenido), datos = metodo === 8 ? deflateRawSync(crudo) : crudo
    const l = Buffer.alloc(30)
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(metodo, 8); l.writeUInt32LE(datos.length, 18); l.writeUInt32LE(crudo.length, 22); l.writeUInt16LE(n.length, 26)
    const c = Buffer.alloc(46)
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(metodo, 10); c.writeUInt32LE(datos.length, 20); c.writeUInt32LE(crudo.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(desplazamiento, 42)
    locales.push(l, n, datos); centrales.push(c, n)
    desplazamiento += 30 + n.length + datos.length
  }
  const central = Buffer.concat(centrales), fin = Buffer.alloc(22)
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(Object.keys(partes).length, 8); fin.writeUInt16LE(Object.keys(partes).length, 10); fin.writeUInt32LE(central.length, 12); fin.writeUInt32LE(desplazamiento, 16)
  return new Uint8Array(Buffer.concat([...locales, central, fin]))
}
const fila = (r: number, celdas: string[]) => `<row r="${r}">${celdas.join('')}</row>`
const XLSX = {
  '[Content_Types].xml': '<Types/>',
  'xl/sharedStrings.xml': '<sst><si><t>Juan Pérez</t></si><si><t>MIGO</t></si><si><r><t>Mensaje M7</t></r><r><t xml:space="preserve"> 053 &amp; algo</t></r></si><si><t>ACEROS DEL NORTE SA DE CV</t></si></sst>',
  'xl/worksheets/sheet1.xml': `<worksheet><sheetData>${fila(1, ['<c r="A1" t="s"><v>0</v></c>', '<c r="B1" t="s"><v>1</v></c>', '<c r="C1" t="s"><v>2</v></c>'])}${fila(2, ['<c r="A2" t="s"><v>3</v></c>', '<c r="B2" t="inlineStr"><is><t>ZFI_CIERRE</t></is></c>', '<c r="C2"><v>4500001234</v></c>'])}<row r="3"/></sheetData></worksheet>`,
  'xl/worksheets/sheet2.xml': `<worksheet><sheetData>${fila(1, ['<c r="A1" t="str"><v>ME21N</v></c>', '<c r="B1" t="inlineStr"><is><t>PEPJ800101AB1</t></is></c>'])}</sheetData></worksheet>`,
}

test('adjunto · Excel (.xlsx) leído por su ZIP y su XML, comprimido o no: celdas compartidas, en línea y de fórmula', async () => {
  for (const metodo of [8, 0] as const) {
    const r = await lee.leeAdjunto('reporte.xlsx', zipDe(XLSX, metodo), CATALOGO)
    assert.ok('adjunto' in r, JSON.stringify(r))
    assert.equal(r.adjunto.tipo, 'xlsx'); assert.equal(r.adjunto.filas, 3, 'las filas vacías no cuentan'); assert.equal(r.adjunto.columnas, 3)
    assert.deepEqual([...r.adjunto.transacciones].sort(), ['ME21N', 'MIGO'])
    assert.deepEqual(r.adjunto.mensajes, ['M7 053'], 'un texto partido en tramos se lee entero, con sus entidades')
    assert.deepEqual(r.adjunto.objetos, ['ZFI_CIERRE'])
    sinPersonales(r.adjunto)
  }
})

test('adjunto · lo que no se lee se dice, y nunca a medias: bomba ZIP, .xls viejo, PDF escaneado, otro tipo, vacío y grande', async () => {
  const bomba = zipDe({ 'xl/worksheets/sheet1.xml': `<worksheet><sheetData>${'<row><c t="inlineStr"><is><t>MIGO</t></is></c></row>'.repeat(200_000)}</sheetData></worksheet>` })
  assert.ok(bomba.length < 200_000, 'el ZIP es pequeño y lo que esconde no')
  await assert.rejects(lee.partesDelZip(bomba, () => true, 1024 * 1024), /infla más/)
  const viejo = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0])
  assert.match((await lee.leeAdjunto('nomina.xls', viejo, CATALOGO)).error, /97-2003.*\.xlsx/)
  const escaneo = new TextEncoder().encode('%PDF-1.4\n1 0 obj << /Type /Page >> endobj\n%%EOF')
  assert.match((await lee.leeAdjunto('escaneo.pdf', escaneo, CATALOGO)).error, /no tiene texto.*a mano/)
  assert.match((await lee.leeAdjunto('foto.png', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0]), CATALOGO)).error, /solo se leen CSV, Excel/)
  assert.match((await lee.leeAdjunto('vacio.csv', new Uint8Array(), CATALOGO)).error, /vacío/)
  assert.match((await lee.leeAdjunto('grande.csv', new Uint8Array(adj.BYTES_MAXIMOS + 1), CATALOGO)).error, /pesa más/)
  const cifrado = zipDe({ 'xl/worksheets/sheet1.xml': '<x/>' })
  cifrado[cifrado.length - 22 - 46 - 'xl/worksheets/sheet1.xml'.length + 8] = 1
  assert.match((await lee.leeAdjunto('cifrado.xlsx', cifrado, CATALOGO)).error, /cifrado/)
})

test('adjunto · un PDF con capa de texto se lee en el navegador (la capa 0 del extractor), con sus páginas', async () => {
  const pdf = new Uint8Array(readFileSync(join(RAIZ, 'tools', 'soporte-sap', 'documentos', 'spool-job.pdf')))
  const r = await lee.leeAdjunto('spool.pdf', pdf, CATALOGO)
  assert.ok('adjunto' in r, JSON.stringify(r))
  assert.equal(r.adjunto.tipo, 'pdf'); assert.ok((r.adjunto.paginas ?? 0) >= 1); assert.equal(r.adjunto.filas, null)
  assert.ok(adj.piezasDe(r.adjunto).length > 0, `el spool trae algo técnico: ${JSON.stringify(r.adjunto)}`)
})

const ENTRADA = { sistema: 'S4HANA', modulo: 'MM', transaccion: '', mensaje: '', sociedad: '', periodo: '', intento: '', muestras: [] as string[], sintoma: 'No deja contabilizar la entrada de mercancía; el detalle viene en el archivo.' }
const ingresa = async (entrada: unknown) => {
  const r = await POST(pide('POST', '', EXPERTO, { tipo: 'ingresa', entrada }))
  return { status: r.status, ...((await r.json()) as { caso?: { pasos: Array<{ etapa: string; sale: string; detalle: string[] }>; entrada: { adjuntos?: unknown[] }; resultado: { tipo: string } }; error?: string }) }
}

test('adjunto · el agente lo recibe como documento leído: lo usa para entender el caso y lo enseña en la línea de tiempo', async () => {
  const migo = 'Usuario;Nombre;Transacción;Mensaje;Detalle\nJPEREZ;Juan Pérez;MIGO;M7053;Periodo cerrado en la sociedad 1000\n'
  const leido = await lee.leeAdjunto('export.csv', new TextEncoder().encode(migo), CATALOGO)
  assert.ok('adjunto' in leido)
  const r = await ingresa({ ...ENTRADA, adjuntos: [leido.adjunto] })
  assert.equal(r.status, 200, r.error)
  assert.equal(r.caso!.resultado.tipo, 'solucion', 'con lo técnico del adjunto, el agente encuentra la regla del M7 053')
  const evidencia = r.caso!.pasos.find((p) => p.etapa === 'evidencia')
  assert.match(evidencia?.sale ?? '', /tu navegador la leyó y solo mandó lo técnico/)
  assert.ok(evidencia!.detalle.includes('transacción MIGO') && evidencia!.detalle.includes('mensaje M7 053'))
  const entiende = r.caso!.pasos.find((p) => p.etapa === 'entiende')
  assert.match(entiende?.sale ?? '', /transacción MIGO/, 'sin escribir la transacción, el agente la sacó del adjunto')
  assert.match(entiende?.sale ?? '', /mensaje M7 053/)
  sinPersonales(r.caso)
})

test('adjunto · el servidor no le cree a la pantalla: un código sin forma técnica, un campo de más o demasiados se rechazan', async () => {
  const bueno = { tipo: 'csv', filas: 2, columnas: 3, paginas: null, transacciones: ['MIGO'], mensajes: ['M7 053'], objetos: [] }
  assert.equal((await ingresa({ ...ENTRADA, adjuntos: [bueno] })).status, 200)
  const malos: Array<[string, unknown]> = [
    // Estos dos no los ve el filtro de datos personales (no tienen forma de nombre ni de identificador): solo la forma técnica.
    ['una palabra de la razón social como transacción', { ...bueno, transacciones: ['ACEROS'] }],
    ['la razón social como objeto', { ...bueno, objetos: ['ACEROS_NORTE'] }],
    ['un nombre como transacción', { ...bueno, transacciones: ['JUAN'] }],
    ['un RFC como transacción', { ...bueno, transacciones: ['PEPJ800101AB1'] }],
    ['un usuario como objeto', { ...bueno, objetos: ['ZAPATA_MARIA'] }],
    ['un nombre como mensaje', { ...bueno, mensajes: ['Juan 123'] }],
    ['el nombre del archivo', { ...bueno, nombre: 'nomina-juan-perez.csv' }],
    ['las celdas', { ...bueno, celdas: ['Juan Pérez'] }],
    ['un tipo que no se lee', { ...bueno, tipo: 'docx' }],
    ['un número largo', { ...bueno, notas: ['3797111'] }],
  ]
  for (const [que, x] of malos) {
    const r = await ingresa({ ...ENTRADA, adjuntos: [x] })
    assert.equal(r.status, 400, `${que}: ${r.status}`)
    assert.ok(!/JUAN|ZAPATA|ACEROS/.test(JSON.stringify(r)), `${que}: el rechazo no repite el dato`)
  }
  assert.equal((await ingresa({ ...ENTRADA, adjuntos: [bueno, bueno, bueno, bueno] })).status, 400, 'más de tres')
})
