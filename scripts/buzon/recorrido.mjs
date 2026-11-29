/**
 * Recorrido del buzón en el navegador (spec 015), contra el stack REAL del despacho y con datos sintéticos. No lo
 * corre ningún gate: es la evidencia de que las pantallas, las rutas y la base se entienden de verdad (fase 4, y la
 * base de TAR-19 en la fase 8).
 *
 * Se corre con `npm run recorrido:buzon` (scripts/buzon/recorrido.sh): levanta un stack desechable del despacho,
 * aplica las migraciones, da de alta una cuenta sintética, arranca el extractor y la app, corre este archivo y lo
 * borra todo al terminar. Variables: APP, SALIDA, XML y, opcional, LISTADO_REAL (el CSV del SAT, prueba de escala).
 */
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { guardaCaptura } from '../lib/captura.mjs';

const APP = process.env.APP ?? 'http://localhost:3001';
const SALIDA = process.env.SALIDA;
const XML = process.env.XML;
mkdirSync(join(SALIDA, 'capturas'), { recursive: true });
const pasos = [];
const paso = (n, ok, detalle = '') => { pasos.push({ n, ok, detalle }); console.log(`${ok ? '✓' : '✗'} ${n}${detalle ? ` — ${detalle}` : ''}`); };

// La guía de primer arranque de la capa (Brújula) tapa la pantalla en una sesión nueva y se come los clics: se da
// por terminada antes de cargar, como en los recorridos del banco y de Estratega 360. Sin esto, el recorrido se
// cortaba en el primer clic tras entrar (medido el 2026-11-28).
const GUIA = ['capa:laboratorio:capa/laboratorio/laboratorio/capa/primer-arranque', JSON.stringify({ version: 1, terminado: true, paso: 4, nivel: 'lo-importante', voz: false })];
const navegador = await chromium.launch();
const contexto = await navegador.newContext({ viewport: { width: 1000, height: 1400 } });
await contexto.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }, GUIA);
const pagina = await contexto.newPage();
const foto = (nombre) => pagina.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(SALIDA, 'capturas', `${nombre}.webp`)));
try {
  await pagina.goto(`${APP}/buzon`);
  paso('sin sesión, /buzon manda a entrar', pagina.url().includes('/login'));
  await pagina.fill('input[name="correo"]', 'contadora@despacho-ejemplo.mx');
  await pagina.fill('input[name="contrasena"]', 'sintetica-larga-1234');
  await pagina.click('button[type="submit"]');
  await pagina.waitForURL('**/buzon', { timeout: 30000 });
  paso('la contadora entra y llega al buzón', true);

  for (const [rfc, nombre] of [['XAXX010101000', 'Pyme receptora'], ['ABC010203XY9', 'Otra pyme']]) {
    await pagina.fill('[data-prueba="rfc"]', rfc);
    await pagina.fill('[data-prueba="nombre"]', nombre);
    await pagina.click('[data-prueba="dar-de-alta"]');
    await pagina.getByText(nombre).waitFor();
  }
  paso('alta de dos pymes', true);
  await foto('01-pymes');

  const pyme = pagina.locator('[data-prueba="pyme"]', { hasText: 'Pyme receptora' });
  const enlace = await pyme.getByRole('link').getAttribute('href');
  await pagina.goto(`${APP}${enlace}`);
  paso('RF-2: sin consentimiento no hay zona de subida, y lo dice', await pagina.locator('[data-prueba="sin-consentimiento"]').isVisible());
  await foto('02-sin-consentimiento');

  await pagina.goto(`${APP}/buzon`);
  await pyme.locator('[data-prueba="consentimiento-archivo"]').setInputFiles({ name: 'consentimiento-firmado.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 consentimiento sintetico') });
  await pyme.locator('[data-prueba="consentimiento-fecha"]').fill('2026-10-01');
  await pyme.locator('[data-prueba="registrar"]').click();
  await pyme.locator('[data-prueba="consentimiento-vigente"]').waitFor();
  paso('RF-1: consentimiento escrito registrado', true);

  await pagina.goto(`${APP}${enlace}`);
  await pagina.locator('[data-prueba="archivos"]').setInputFiles(XML);
  await pagina.click('[data-prueba="subir"]');
  await pagina.locator('[data-prueba="resultados"] li').first().waitFor({ timeout: 60000 });
  paso('el XML entra', (await pagina.locator('[data-prueba="resultados"]').innerText()).includes('entró'), await pagina.locator('[data-prueba="resultados"]').innerText());
  await pagina.reload();
  const doc = pagina.locator('[data-prueba="documento"]').first();
  paso('RF-15: dice «sello no verificado»', await doc.locator('[data-prueba="sello"]').isVisible());
  paso('RF-17: con el RFC del emisor sin validar, «Confirmar» está deshabilitado y dice por qué',
    !(await doc.locator('[data-prueba="confirmar"]').isEnabled()) && /rfc_emisor/.test(await doc.locator('[data-prueba="pendientes"]').innerText()));
  await foto('03-xml-con-rfc-por-revisar');
  const forzado = await pagina.evaluate(async (url) => (await fetch(url, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accion: 'confirmar' }) })).json(),
    `${APP}/api/buzon/documentos/${await doc.getAttribute('data-id')}`);
  paso('RF-17: aunque se llame a la API a mano, la base no deja confirmar', /campos por revisar/.test(forzado.error ?? ''), forzado.error ?? '');
  await doc.locator('[data-prueba="guardar-rfc_emisor"]').click();
  await pagina.locator('[data-prueba="documento"] [data-prueba="confirmar"]:enabled').waitFor();
  paso('revisado el campo, «Confirmar» se habilita', true);
  await doc.locator('[data-prueba="confirmar"]').click();
  await pagina.locator('[data-prueba="documento"][data-estado="confirmado"]').waitFor();
  paso('RF-16: confirmado por la persona, CFDI por CFDI', true);
  await foto('04-confirmado');

  await pagina.locator('[data-prueba="archivos"]').setInputFiles({ name: 'mismo-folio.xml', mimeType: 'application/xml', buffer: Buffer.concat([await (await import('node:fs/promises')).readFile(XML), Buffer.from('\n<!-- otra copia -->')]) });
  await pagina.click('[data-prueba="subir"]');
  await pagina.locator('[data-prueba="resultados"] li').first().waitFor({ timeout: 60000 });
  paso('RF-13: el mismo folio no entra dos veces', /folio fiscal ya está/.test(await pagina.locator('[data-prueba="resultados"]').innerText()), await pagina.locator('[data-prueba="resultados"]').innerText());

  const csv = await pagina.evaluate(async (url) => (await fetch(url)).text(), `${APP}/api/buzon/exporta?pyme=${enlace.split('/').pop()}`);
  writeFileSync(join(SALIDA, 'confirmados.csv'), csv);
  paso('TAR-11: el CSV lleva el CFDI confirmado', csv.includes('11111111-2222-3333-4444-555555555555'), `${csv.trim().split('\r\n').length - 1} fila(s)`);

  const otra = pagina.locator('[data-prueba="pyme"]', { hasText: 'Otra pyme' });
  await pagina.goto(`${APP}/buzon`);
  await otra.locator('[data-prueba="consentimiento-archivo"]').setInputFiles({ name: 'c.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 otro') });
  await otra.locator('[data-prueba="consentimiento-fecha"]').fill('2026-10-01');
  await otra.locator('[data-prueba="registrar"]').click();
  await otra.locator('[data-prueba="consentimiento-vigente"]').waitFor();
  await pagina.goto(`${APP}${await otra.getByRole('link').getAttribute('href')}`);
  await pagina.locator('[data-prueba="archivos"]').setInputFiles(XML);
  await pagina.click('[data-prueba="subir"]');
  await pagina.locator('[data-prueba="resultados"] li').first().waitFor({ timeout: 60000 });
  await pagina.reload();
  const ajeno = pagina.locator('[data-prueba="documento"]').first();
  paso('RF-12: el CFDI de otra pyme queda como «receptor ajeno» y sin «Confirmar»',
    (await ajeno.getAttribute('data-estado')) === 'receptor_ajeno' && (await ajeno.locator('[data-prueba="confirmar"]').count()) === 0);
  await foto('05-receptor-ajeno');

  // --- Fase 5: el listado 69-B (RF-18, RF-19) -----------------------------------------------------------------
  const importaListado = async (archivo, fuente) => {
    await pagina.goto(`${APP}/buzon`);
    await pagina.locator('[data-prueba="lista-archivo"]').setInputFiles(archivo);
    if (fuente) await pagina.fill('[data-prueba="lista-fuente"]', fuente);
    await pagina.click('[data-prueba="importar-lista"]');
    await pagina.locator('[data-prueba="lista-aviso"]').waitFor({ timeout: 180000 });
    return pagina.locator('[data-prueba="lista-aviso"]').innerText();
  };
  if (process.env.LISTADO_REAL) {
    const t0 = Date.now();
    const aviso = await importaListado(process.env.LISTADO_REAL);
    paso('escala: el listado REAL completo entra en una sola llamada (todo o nada)', /Importado: \d{5} registros/.test(aviso), `${aviso} · ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  // Sintético y POSTERIOR al real: pasa a ser el vigente. El emisor del fixture aparece como «Presunto».
  const sintetico = Buffer.from(['"Información actualizada al 30 de septiembre de 2026; listado sintético de prueba.",,,',
    'Listado completo de contribuyentes (Artículo 69-B del CFF),,,', 'No,RFC,Nombre del Contribuyente,Situación del contribuyente',
    '1,AAA010101AAA,EMISOR SINTETICO,Presunto', '2,ZZZ020202ZZ2,OTRO SINTETICO,Sentencia Favorable'].join('\r\n'), 'latin1');
  paso('se importa un listado sintético posterior', /Importado: 2 registros, actualizado al 2026-09-30/.test(await importaListado({ name: 'listado-69b-sintetico.csv', mimeType: 'text/csv', buffer: sintetico }, 'Listado SINTÉTICO de prueba (no es del SAT)')));
  // Se espera al refresco de la pantalla: leerla al instante muestra todavía el listado anterior (medido).
  const vigente = await pagina.locator('[data-prueba="lista-vigente"]', { hasText: 'actualizado al 2026-09-30' })
    .waitFor({ timeout: 20000 }).then(() => true, () => false);
  paso('el listado vigente es el de fecha más reciente', vigente);
  await foto('07-listado-69b');
  await pagina.goto(`${APP}${enlace}`);
  const conBandera = pagina.locator('[data-prueba="bandera-69b"]').first();
  const textoBandera = await conBandera.innerText();
  paso('RF-18: el CFDI del emisor en el listado lleva su bandera resaltada, con fuente y fecha',
    (await conBandera.getAttribute('data-alerta')) === 'true' && /«Presunto»/.test(textoBandera) && /2026-09-30/.test(textoBandera));
  paso('RF-19: la bandera dice que no es un veredicto', /No es un veredicto/.test(textoBandera));
  await foto('08-bandera-69b');

  // --- Fase 8b: el estatus ante el SAT y la lista del art. 49 Bis (enmienda del 2026-11-28) -----------------------
  const SIN_VEREDICTO = /válid|deducible|fecha límite|vence el|a más tardar/i;
  const hoy = new Date().toISOString().slice(0, 10);
  paso('RF-37: sin estatus importado, el CFDI dice «estatus no consultado»',
    /^Estatus no consultado/.test(await pagina.locator('[data-prueba="documento"]').first().locator('[data-prueba="estatus"]').innerText()));

  // Un segundo XML de la misma pyme, con otro folio y sin confirmar: el que va a recibir el «cancelado».
  const { readFile } = await import('node:fs/promises');
  const FOLIO_2 = 'AAAAAAAA-2222-3333-4444-555555555555';
  await pagina.locator('[data-prueba="archivos"]').setInputFiles({ name: 'otro-folio.xml', mimeType: 'application/xml',
    buffer: Buffer.from((await readFile(XML, 'utf8')).replace('11111111-2222-3333-4444-555555555555', FOLIO_2)) });
  await pagina.click('[data-prueba="subir"]');
  await pagina.locator('[data-prueba="resultados"] li').first().waitFor({ timeout: 60000 });

  await pagina.goto(`${APP}/buzon`);
  await pagina.fill('[data-prueba="49bis-oficio"]', '500-05-SINTETICO-1');
  await pagina.fill('[data-prueba="49bis-fecha"]', '2026-07-10');
  await pagina.fill('[data-prueba="49bis-fuente"]', 'DOF SINTÉTICO de prueba (no es una publicación real)');
  await pagina.fill('[data-prueba="49bis-rfcs"]', 'AAA010101AAA');
  await pagina.click('[data-prueba="49bis-revisar"]');
  const alcance = await pagina.locator('[data-prueba="49bis-alcance"]').innerText();
  paso('TAR-30: antes de guardar, dice a cuántos CFDI de cuántas pymes alcanza', /marcará 3 CFDI de 2 pyme\(s\)/.test(alcance), alcance.split('.')[0]);
  await foto('08b-49bis-alcance');
  await pagina.click('[data-prueba="49bis-guardar"]');
  await pagina.locator('[data-prueba="49bis-aviso"]').waitFor();
  await pagina.locator('[data-prueba="avisos-49bis"]').waitFor({ timeout: 20000 });
  paso('RF-50: avisa por pyme del CFDI que ya estaba confirmado cuando se capturó la publicación',
    /11111111-2222-3333-4444-555555555555/.test(await pagina.locator('[data-prueba="avisos-49bis"]').innerText()));

  const estatusCsv = ['folio_fiscal,estatus,fecha_consulta', `11111111-2222-3333-4444-555555555555,Cancelado,${hoy}`,
    `${FOLIO_2},Cancelado,${hoy}`, `BBBBBBBB-2222-3333-4444-555555555555,Vigente,${hoy}`].join('\r\n');
  await pagina.locator('[data-prueba="estatus-archivo"]').setInputFiles({ name: 'estatus-sintetico.csv', mimeType: 'text/csv', buffer: Buffer.from(estatusCsv) });
  await pagina.fill('[data-prueba="estatus-fuente"]', 'Verificador del SAT, consulta SINTÉTICA de prueba');
  await pagina.click('[data-prueba="importar-estatus"]');
  await pagina.locator('[data-prueba="estatus-aviso"]').waitFor({ timeout: 30000 });
  const sinAsignar = await pagina.locator('[data-prueba="estatus-sin-asignar"]').innerText();
  // 3 y no 2: el folio del primer XML también está, como receptor ajeno, en el buzón de la otra pyme (RF-33).
  paso('RF-31, RF-33, RF-34: entran los folios del buzón (en cada buzón donde estén) y el que no está se cuenta sin asignarse',
    /3 estatus asignado/.test(await pagina.locator('[data-prueba="estatus-aviso"]').innerText()) && /Fila 4: el folio no está en el buzón/.test(sinAsignar));
  await foto('08c-estatus-importado');
  await pagina.goto(`${APP}/buzon`);
  const avisoEstatus = await pagina.locator('[data-prueba="avisos-estatus"]').waitFor({ timeout: 20000 })
    .then(() => pagina.locator('[data-prueba="avisos-estatus"]').innerText(), () => '');
  paso('RF-42: el «cancelado» que llegó después de confirmar se avisa con su folio y su fecha',
    new RegExp(`11111111-2222-3333-4444-555555555555 salió «cancelado» en la consulta del ${hoy}`).test(avisoEstatus), avisoEstatus || 'sin aviso de estatus');

  await pagina.goto(`${APP}${enlace}`);
  const delConfirmado = await pagina.locator('[data-prueba="documento"]', { hasText: '11111111-2222-3333-4444-555555555555' }).locator('[data-prueba="estatus"]').innerText();
  paso('el CFDI ya confirmado muestra su estatus «cancelado» con fecha y fuente', /cancelado, según/.test(delConfirmado), delConfirmado.slice(0, 120));
  const conEstatus = pagina.locator('[data-prueba="documento"]', { hasText: FOLIO_2 });
  const textoEstatus = await conEstatus.locator('[data-prueba="estatus"]').innerText();
  paso('RF-36, RF-40: el estatus se ve con su fuente y su fecha, y no es un veredicto',
    /cancelado, según Verificador del SAT/.test(textoEstatus) && textoEstatus.includes(hoy) && /No es un veredicto/.test(textoEstatus) && !SIN_VEREDICTO.test(textoEstatus));
  const textoBandera49 = await conEstatus.locator('[data-prueba="bandera-49bis"]').innerText();
  paso('RF-44 a RF-48: la bandera del art. 49 Bis lleva oficio, fecha del DOF, la nota y la regla del plazo',
    /500-05-SINTETICO-1/.test(textoBandera49) && /2026-07-10/.test(textoBandera49) && /puede no abarcar/.test(textoBandera49) && /treinta días naturales/.test(textoBandera49));
  paso('RF-49: ninguna fecha límite calculada', !SIN_VEREDICTO.test(textoBandera49));
  await conEstatus.locator('[data-prueba="guardar-rfc_emisor"]').click();
  await pagina.locator('[data-prueba="documento"]', { hasText: FOLIO_2 }).locator('[data-prueba="estatus-revisado"]').waitFor();
  const bloqueado = pagina.locator('[data-prueba="documento"]', { hasText: FOLIO_2 });
  paso('RF-39: con el estatus «cancelado» sin revisar, «Confirmar» sigue deshabilitado y dice por qué',
    !(await bloqueado.locator('[data-prueba="confirmar"]').isEnabled()) && /revisar el estatus ante el SAT/.test(await bloqueado.locator('[data-prueba="pendientes"]').innerText()));
  await foto('08d-estatus-bloquea');
  const forzado39 = await pagina.evaluate(async (url) => (await fetch(url, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accion: 'confirmar' }) })).json(),
    `${APP}/api/buzon/documentos/${await bloqueado.getAttribute('data-id')}`);
  paso('RF-39: aunque se llame a la API a mano, la base no deja confirmar', /cancelado» o «no encontrado/.test(forzado39.error ?? ''), forzado39.error ?? '');
  await bloqueado.locator('[data-prueba="estatus-revisado"]').click();
  await pagina.locator('[data-prueba="documento"]', { hasText: FOLIO_2 }).locator('[data-prueba="confirmar"]:enabled').waitFor();
  await pagina.locator('[data-prueba="documento"]', { hasText: FOLIO_2 }).locator('[data-prueba="confirmar"]').click();
  await pagina.locator('[data-prueba="documento"][data-estado="confirmado"]', { hasText: FOLIO_2 }).waitFor();
  paso('RF-39: marcado el estatus como revisado, la persona confirma', true);
  await foto('08e-estatus-revisado');

  // --- Fase 6: la medición (RF-5, RF-8, RF-20, RF-21) -------------------------------------------------------------
  await pagina.goto(`${APP}${enlace}`);
  for (const [mes, fase, horas, cfdi, estatus] of [['2026-09', 'previo', '12.5', '40', ''], ['2026-10', 'piloto', '4', '', '0.5']]) {
    await pagina.fill('[data-prueba="horas-mes"]', mes);
    await pagina.selectOption('[data-prueba="horas-fase"]', fase);
    await pagina.fill('[data-prueba="horas-horas"]', horas);
    await pagina.fill('[data-prueba="horas-cfdi"]', cfdi);
    await pagina.fill('[data-prueba="horas-estatus"]', estatus);
    await pagina.click('[data-prueba="horas-registrar"]');
    await pagina.locator('[data-prueba="horas-registradas"] tr', { hasText: mes }).waitFor();
  }
  paso('RF-20, RF-21: horas del mes previo y del mes del piloto, sin preguntar quién', (await pagina.locator('[data-prueba="horas-registradas"] tr').count()) === 2);
  await foto('09-horas');
  await pagina.goto(`${APP}/buzon`);
  paso('una pyme con los dos meses completos', /1 pyme\(s\) con los dos meses completos/.test(await pagina.locator('[data-prueba="cifras-resumen"]').innerText()));
  const cifrasCsv = await pagina.evaluate(async (url) => (await fetch(url)).text(), `${APP}/api/buzon/cifras`);
  writeFileSync(join(SALIDA, 'cifras-piloto.csv'), cifrasCsv);
  paso('RF-8: las cifras llevan el seudónimo y números, sin RFC ni folio',
    /^pyme,mes,fase,horas/.test(cifrasCsv) && /pyme-[0-9a-f]{10},2026-09,previo,12\.5,40,/.test(cifrasCsv)
    && !/[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}|[0-9a-f]{8}-[0-9a-f]{4}-/i.test(cifrasCsv), cifrasCsv.trim().split('\r\n').slice(1).join(' | '));
  paso('RF-51, RF-52: el tiempo de estatus sale aparte, al final, y vacío en el mes previo',
    /,horas_estatus\r\n/.test(cifrasCsv) && /,2026-10,piloto,4,\d+,[\d.]*,0\.5\r\n/.test(cifrasCsv) && /,2026-09,previo,12\.5,40,,\r\n/.test(cifrasCsv));
  await foto('10-cifras');

  await pagina.goto(`${APP}/buzon`);
  pagina.once('dialog', (d) => d.accept());
  await pyme.locator('[data-prueba="revocar"]').click();
  await pyme.locator('[data-prueba="registrar-consentimiento"]').waitFor();
  await pagina.goto(`${APP}${enlace}`);
  paso('RF-3, RF-4: al revocar, sus documentos desaparecen', (await pagina.locator('[data-prueba="documento"]').count()) === 0);
  await pagina.goto(`${APP}/buzon`);
  paso('RF-5: tras revocar, la pyme sale de las cifras', /^0 fila\(s\)/.test(await pagina.locator('[data-prueba="cifras-resumen"]').innerText()));

  // --- Fase 7: parar y cerrar (RF-25 a RF-29) -----------------------------------------------------------------------
  await pagina.goto(`${APP}/buzon/cierre`);
  pagina.once('dialog', (d) => d.accept());
  await pagina.click('[data-prueba="parar"]');
  await pagina.locator('[data-prueba="estado-piloto"][data-estado="parado"]').waitFor();
  paso('RF-25: el piloto se para', true);
  await pagina.goto(`${APP}/buzon`);
  await pagina.goto(`${APP}${await pagina.locator('[data-prueba="pyme"]', { hasText: 'Otra pyme' }).getByRole('link').getAttribute('href')}`);
  paso('parado, ya no hay zona de subida y lo dice', await pagina.locator('[data-prueba="piloto-parado"]').isVisible());
  await pagina.goto(`${APP}/buzon/cierre`);
  const pendientesCsv = await pagina.evaluate(async (url) => (await fetch(url)).text(), `${APP}/api/buzon/pendientes`);
  writeFileSync(join(SALIDA, 'para-captura-manual.csv'), pendientesCsv);
  paso('RF-26: lo no confirmado vuelve a captura manual, ninguno perdido', /receptor ajeno/.test(pendientesCsv)
    && /1 CFDI sin confirmar/.test(await pagina.locator('[data-prueba="pendientes-resumen"]').innerText()), pendientesCsv.trim().split('\r\n').length - 1 + ' fila(s)');
  await foto('11-parado');
  paso('cerrar exige haber descargado antes las cifras', !(await pagina.locator('[data-prueba="cerrar"]').isEnabled()));
  await pagina.check('[data-prueba="ya-descargue"]');
  pagina.once('dialog', (d) => d.accept());
  await pagina.click('[data-prueba="cerrar"]');
  await pagina.locator('[data-prueba="constancia-cierre"]').waitFor();
  paso('RF-27, RF-29: al cerrar queda la constancia, sin datos de las pymes', /pyme\(s\)/.test(await pagina.locator('[data-prueba="constancia-cierre"]').innerText()),
    await pagina.locator('[data-prueba="constancia-cierre"]').innerText());
  await foto('12-cerrado');
  await pagina.goto(`${APP}/buzon`);
  paso('cerrado, en el buzón no queda ninguna pyme', /Aún no hay pymes/.test(await pagina.locator('[data-prueba="pymes"]').innerText()));
  await foto('06-revocado');
} catch (e) {
  paso('el recorrido se cortó', false, String(e?.message ?? e).split('\n')[0]);
  await foto('99-donde-se-corto').catch(() => {});
  await foto('error');
} finally {
  await navegador.close();
  writeFileSync(join(SALIDA, 'pasos.json'), JSON.stringify(pasos, null, 2));
  process.exit(pasos.every((p) => p.ok) ? 0 : 1);
}
