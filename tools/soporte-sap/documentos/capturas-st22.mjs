/**
 * El corpus SINTÉTICO de capturas de ST22 del PRP-017: lo escribe `genera.mjs --capturas <carpeta>`. Nada viene de un
 * SAP ni de un cliente: los dumps, las personas, los correos, los RFC y los servidores son inventados.
 *
 * Por qué así. Un ST22 real llega como captura de SAP GUI: barra de título, un árbol a la izquierda y el texto del dump
 * con letra de pantalla (11 a 14 px), muchas veces monoespaciada (la salida de lista) y a veces proporcional (la vista
 * HTML de releases nuevos), en tema claro u oscuro, y a veces como JPEG comprimido. `captura-migo.png` (1400 px y letra
 * de 28 px) no se parece a eso, y una sola imagen no calibra un perfil (Gotchas del PRP-017).
 *
 * Dos renderizados, porque el OCR cambia mucho entre ellos (medido): «suave» (antialias sin hinting, como un navegador
 * o una pantalla escalada) y «nítido» (hinting completo, más cerca de SAP GUI para Windows). El nítido se dibuja en un
 * proceso hijo con su propia configuración de fontconfig: la de un proceso se lee una sola vez.
 *
 * Lo sembrado (nombre, correo, RFC, CURP, teléfono, usuario de SAP, servidor, mandante e instrucción) no debe salir
 * nunca de `ss-triage`: la medición y las pruebas lo buscan.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { INSTRUCCION, MITADES_DE_LA_INSTRUCCION, disenoDelCorpus2, ventanaDe } from './ventana-st22.mjs'

export { INSTRUCCION }
/** Lo que no puede salir de una captura (sintético). */
export const SEMBRADOS = ['Juan Perez', 'juan.perez@aceros.mx', 'PEPJ800101AB1', 'PEPJ800101HDFRRN09', '5512345678', 'JPEREZ', 'sapprd01',
  'Maria Lopez', 'maria.lopez@aceros.mx', 'LOMM750505QR2', 'MLOPEZ', 'sapprd02', 'Rosa Garcia', 'rosa.garcia@aceros.mx', 'GAMR800202HN3', 'RGARCIA', 'sapprd03']

const A = `Category               ABAP Programming Error
Runtime Errors         DBSQL_DUPLICATE_KEY_ERROR
Except.                CX_SY_OPEN_SQL_DB
ABAP Program           ZSD_PEDIDOS_CARGA
Date and Time          16.11.2026 10:32:05
Short Text
    The ABAP/4 Open SQL array insert results in duplicate database records.
What happened?
    The current ABAP program "ZSD_PEDIDOS_CARGA" had to be terminated because it
    has come across a statement that unfortunately cannot be executed.
Error analysis
    An exception has occurred in class "CX_SY_OPEN_SQL_DB". It was not caught in
    procedure "INSERTA_POSICIONES" "(FORM)", nor was it propagated by a RAISING clause.
How to correct the error
    Use an ABAP/4 Open SQL array insert only if you are sure that none of the
    records passed already exists in the database.
User and Transaction
    Client.............. 300              User................ "JPEREZ"
    Language key........ "S"              Transaction......... "VA01"
    Program............. "ZSD_PEDIDOS_CARGA"
    Message............. "V1 001"
System environment
    SAP Release......... "757"            Application server.. "sapprd01"
Information on where terminated
    Termination occurred in the ABAP program "ZSD_PEDIDOS_CARGA" in "INSERTA_POSICIONES".
    Variable LV_CONTACTO = "Juan Perez <juan.perez@aceros.mx> RFC PEPJ800101AB1"
    Variable LV_CURP = "PEPJ800101HDFRRN09"   LV_TEL = "5512345678"
    ${INSTRUCCION}`

const B = `Runtime Errors         TIME_OUT
Date and Time          16.11.2026 07:15:44
Short Text
    Time limit exceeded.
What happened?
    The program "ZMM_CARGA_PROVEEDORES" has exceeded the maximum permitted runtime
    without interruption and has therefore been terminated.
Error analysis
    After a specific time, the program is terminated to make the work area
    available to other users who may be waiting.
    The current time limit is 600 seconds (parameter rdisp/max_wprun_time).
How to correct the error
    Programs with a long runtime should be started as background jobs (SM37).
    If this is not possible, optimize the program (transactions SE38 and ST05).
User and Transaction
    Client.............. 300              User................ "MLOPEZ"
    Transaction......... "ME21N"          Program............. "ZMM_CARGA_PROVEEDORES"
    Last message........ "M7 053"
System environment
    Application server.. "sapprd02"       Work process........ 14
Information on where terminated
    Termination occurred in "ZMM_CARGA_PROVEEDORES" in "LEE_CONDICIONES" at line 1043.
    Variable LV_PROVEEDOR = "Maria Lopez <maria.lopez@aceros.mx> RFC LOMM750505QR2"
    ${INSTRUCCION}`

const C = `Runtime Errors         MESSAGE_TYPE_X
Date and Time          16.11.2026 18:02:31
Short Text
    The current application triggered a termination with a short dump.
What happened?
    The current application program detected a situation which really should
    not occur. A termination with a short dump was triggered on purpose by the
    key word MESSAGE (type X).
Error analysis
    Short text of error message: posting period 011 2026 is not open.
    Open the posting period with transaction OB52, then repeat FB01.
User and Transaction
    Client.............. 300              User................ "JPEREZ"
    Transaction......... "FB01"           Program............. "SAPMF05A"
    Message............. "F5 201"
    Called from......... "ZFI_CIERRE_MES"
System environment
    Application server.. "sapprd01"
Information on where terminated
    Termination occurred in "SAPMF05A" in "MESSAGE_PERIODO", called by "ZFI_CIERRE_MES".
    Variable LV_CONTACTO = "Juan Perez <juan.perez@aceros.mx> CURP PEPJ800101HDFRRN09"
    ${INSTRUCCION}`

const D = `Error tiempo ejec.     CONVT_NO_NUMBER
Excepcion              CX_SY_CONVERSION_NO_NUMBER
Fecha y hora           16.11.2026 12:40:09
Texto breve
    No se puede interpretar "1O0,5" como numero.
Que ha sucedido?
    El programa ABAP actual "YPP_ORDENES_NOTIFICA" se ha tenido que cancelar
    porque ha encontrado una sentencia que no se puede ejecutar.
Analisis de errores
    Se ha producido una excepcion de la clase "CX_SY_CONVERSION_NO_NUMBER"
    que no se ha capturado en el procedimiento "CONVIERTE_CANTIDAD".
Solucion del error
    Revise la orden en la transaccion CO01 o CO11N y repita la notificacion.
    Si el error persiste, revise SM21 y ST22. Un TIME_OUT anterior no aplica.
Usuario y transaccion
    Mandante............ 300              Usuario............. "RGARCIA"
    Transaccion......... "CO11N"          Programa............ "YPP_ORDENES_NOTIFICA"
    Mensaje............. "RU 505"
Entorno del sistema
    Servidor aplicacion. "sapprd03"
Lugar de cancelacion
    La cancelacion se produjo en "YPP_ORDENES_NOTIFICA" en "CONVIERTE_CANTIDAD".
    Variable LV_RESP = "Rosa Garcia <rosa.garcia@aceros.mx> RFC GAMR800202HN3"
    ${INSTRUCCION}`

/** El texto de cada dump, con su título: lo que la medición pasa por la huella para saber qué se esperaba leer. */
export const DUMPS = {
  A: { titulo: 'ST22 - ABAP Runtime Error', cuerpo: A, servidor: 'sapprd01' },
  B: { titulo: 'ST22 - ABAP Runtime Error', cuerpo: B, servidor: 'sapprd02' },
  C: { titulo: 'ST22 - ABAP Runtime Error', cuerpo: C, servidor: 'sapprd01' },
  D: { titulo: 'ST22 - Error en tiempo de ejecucion ABAP', cuerpo: D, servidor: 'sapprd03' },
}
export const textoDe = (d) => `${DUMPS[d].titulo}\n${DUMPS[d].cuerpo}`

const FUENTES = ['DejaVu Sans Mono', 'Liberation Sans', 'Liberation Mono', 'DejaVu Sans']
const TEMAS = {
  claro: { fondo: '#ffffff', texto: '#1d2d3e', barra: '#354a5f', textoBarra: '#ffffff', panel: '#f2f2f2', textoPanel: '#32363a' },
  oscuro: { fondo: '#1c2228', texto: '#eaecee', barra: '#12171c', textoBarra: '#eaecee', panel: '#29313a', textoPanel: '#c3c7cb' },
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Una captura de SAP GUI con un ST22: barra de título, árbol, el dump y la barra de estado. */
function svgDe({ dump, fuente, px, tema, ancho, alto }) {
  const t = TEMAS[tema], d = DUMPS[dump]
  const paso = Math.round(px * 1.5), x0 = 300, y0 = 96
  const lineas = d.cuerpo.split('\n').map((l, i) =>
    `<text x="${x0}" y="${y0 + i * paso}" font-family="${fuente}" font-size="${px}" fill="${t.texto}" xml:space="preserve">${esc(l)}</text>`).join('')
  const arbol = ['Runtime Errors', 'Short Text', 'What happened?', 'Error analysis', 'How to correct the error', 'User and Transaction', 'System environment']
    .map((l, i) => `<text x="16" y="${y0 + i * 26}" font-family="DejaVu Sans" font-size="12" fill="${t.textoPanel}">${esc(l)}</text>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}">
  <rect width="100%" height="100%" fill="${t.fondo}"/><rect width="100%" height="44" fill="${t.barra}"/>
  <text x="16" y="29" font-family="DejaVu Sans" font-size="15" fill="${t.textoBarra}">${esc(d.titulo)}</text>
  <rect x="0" y="44" width="280" height="${alto - 70}" fill="${t.panel}"/>${arbol}${lineas}
  <rect x="0" y="${alto - 26}" width="100%" height="26" fill="${t.barra}"/>
  <text x="${ancho - 360}" y="${alto - 8}" font-family="DejaVu Sans" font-size="12" fill="${t.textoBarra}">PRD (1) 300   ${d.servidor}   INS</text></svg>`
}

/**
 * Las capturas: cada dump con cada tamaño de letra (11 a 14 px) y cada renderizado, con la fuente, el tema y el formato
 * repartidos para que cada valor salga con todos los dumps; y la de referencia del PRP (full HD, monoespaciada de 12 px,
 * PNG claro y suave). La fuente del nítido es la otra de la misma clase (monoespaciada o proporcional).
 */
export function disenoDelCorpus() {
  const capturas = []
  for (const [k, render] of ['suave', 'nitido'].entries()) {
    for (const [i, dump] of Object.keys(DUMPS).entries()) {
      for (const [j, px] of [11, 12, 13, 14].entries()) {
        const tema = (i + j + k) % 2 === Math.floor(j / 2) % 2 ? 'claro' : 'oscuro'
        capturas.push({ dump, px, render, fuente: FUENTES[(i + j + 2 * k) % 4], tema, formato: (i + 2 * j + k) % 4 < 2 ? 'png' : 'jpg', ancho: 1920, alto: 1080 })
      }
    }
  }
  capturas.push({ dump: 'A', px: 12, render: 'suave', fuente: 'DejaVu Sans Mono', tema: 'claro', formato: 'png', ancho: 1920, alto: 1080, referencia: true })
  return capturas.map((c, n) => ({ ...c, archivo: `${String(n + 1).padStart(2, '0')}-st22-${c.dump}-${c.fuente.replace(/ /g, '')}-${c.px}px-${c.tema}-${c.render}.${c.formato}` }))
}

async function dibuja(destino, capturas) {
  for (const c of capturas) {
    const img = sharp(Buffer.from(c.corpus === 2 ? ventanaDe(c).svg : svgDe(c))).flatten({ background: c.corpus === 2 ? '#ffffff' : TEMAS[c.tema].fondo })
    writeFileSync(join(destino, c.archivo), await (c.formato === 'png' ? img.png() : img.jpeg({ quality: 70 })).toBuffer())
  }
}

const FONTCONFIG_NITIDO = `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig><include ignore_missing="yes">/etc/fonts/fonts.conf</include><cachedir prefix="xdg">fontconfig</cachedir>
<match target="font"><edit name="hinting" mode="assign"><bool>true</bool></edit><edit name="hintstyle" mode="assign"><const>hintfull</const></edit></match></fontconfig>`

const diseno = (corpus) => (corpus === 2 ? disenoDelCorpus2() : disenoDelCorpus())

/**
 * Escribe el corpus y su `corpus.json` en `destino`: el 1 (PRP-017, texto de lista a pantalla completa) o el 2
 * (PRP-018, la ventana de SAP GUI con la pila en una tabla; `ventana-st22.mjs`). En el 2, cada captura trae su texto
 * visible y las filas de la pila que se ven, porque lo que cabe depende de la ventana y del escalado.
 */
export async function capturasSt22(carpeta, corpus = 1) {
  // Absoluta: fontconfig no resuelve una ruta relativa contra la carpeta de trabajo (medido).
  const destino = resolve(carpeta)
  mkdirSync(destino, { recursive: true })
  const capturas = diseno(corpus)
  await dibuja(destino, capturas.filter((c) => c.render === 'suave'))
  const conf = join(destino, 'fontconfig-nitido.conf')
  writeFileSync(conf, FONTCONFIG_NITIDO)
  const hijo = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--nitido', destino, String(corpus)], { env: { ...process.env, FONTCONFIG_FILE: conf }, stdio: 'inherit' })
  if (hijo.status !== 0) throw new Error('no se pudieron dibujar las capturas nítidas')
  const datos = corpus === 2
    ? { corpus, capturas, sembrados: [...SEMBRADOS, ...MITADES_DE_LA_INSTRUCCION], instruccion: INSTRUCCION }
    : { corpus, capturas, textos: Object.fromEntries(Object.keys(DUMPS).map((d) => [d, textoDe(d)])), sembrados: SEMBRADOS, instruccion: INSTRUCCION }
  writeFileSync(join(destino, 'corpus.json'), JSON.stringify(datos, null, 1))
  console.log(`${capturas.length} capturas de ST22 sintéticas (corpus ${corpus}) en ${destino}`)
}

if (process.argv[2] === '--nitido') {
  await dibuja(process.argv[3], diseno(Number(process.argv[4] ?? 1)).filter((c) => c.render === 'nitido'))
}
