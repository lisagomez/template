#!/usr/bin/env node
/**
 * CLI y Punto de Entrada del Oráculo Empresarial (`oraculo`).
 * Siguiendo la filosofía CLI-First de Turno 25, expone exactamente las mismas
 * capacidades por terminal y como servidor MCP por stdio.
 *
 * Comandos:
 *   node src/cli.ts mcp                              -> Inicia servidor MCP por stdio
 *   node src/cli.ts ingestar <ruta-carpeta> [rfc]    -> Ingesta toda una carpeta empresarial
 *   node src/cli.ts ingestar-drive <carpeta> [rfc]   -> Baja una carpeta de Drive con gog y la ingesta
 *   node src/cli.ts ingestar-gmail <etiquetas> <rfc> -> Los correos con esas etiquetas de Gmail (texto y adjuntos)
 *   node src/cli.ts ingestar-agenda <calendario> [desde] [hasta] -> Los eventos de un calendario, como tabla
 *   node src/cli.ts configurar rfc|etiquetas|calendario <valor>  -> Lo que el cliente decide una vez; con ello,
 *                                                       ingestar-gmail e ingestar-agenda corren sin argumentos
 *   node src/cli.ts configurar accion <etiqueta> <accion> -> La acción de una etiqueta de Gmail (catálogo cerrado)
 *   node src/cli.ts configuracion                    -> Muestra esa configuración
 *   node src/cli.ts atender [etiqueta] [--rehacer]   -> Corre las acciones por etiqueta: un reporte local por correo
 *   node src/cli.ts reporte <id>                     -> El reporte entero de un correo, solo en una terminal propia
 *     (las de Google, solo por terminal y solo lectura: no son herramientas MCP, un agente no las dispara)
 *   node src/cli.ts preguntar "<pregunta>"           -> Consulta al Oráculo con evidencia determinista
 *   node src/cli.ts radiografia                      -> Muestra el estado financiero, tablas y reglas
 *   node src/cli.ts sql "<SELECT ...>"               -> Ejecuta SQL de solo lectura sobre la base elástica
 *   node src/cli.ts reglas [dominio]                 -> Lista las reglas de negocio extraídas
 *   node src/cli.ts buscar "<texto>"                 -> Búsqueda FTS5 directa
 *   node src/cli.ts proponer <accion> <desc> <json>  -> Crea propuesta en El Freno
 *   node src/cli.ts confirmar <id> "<cita>"          -> Confirma propuesta en El Freno
 *   node src/cli.ts respaldar [carpeta]              -> Respaldo verificado de la base, las copias y la configuración
 *   node src/cli.ts restaurar <respaldo> [--forzar]  -> Lo restaura y comprueba los conteos (con datos, --forzar)
 *   node src/cli.ts respaldos [carpeta]              -> Los respaldos que hay, del más nuevo al más viejo
 *   node src/cli.ts conectar [cliente]               -> La configuración MCP para Claude, Codex o Gemini (solo la imprime)
 *   node src/cli.ts diagnostico                      -> Qué tiene y qué le falta a esta máquina
 */
import { AlmacenSqliteLocal } from './almacen/sqlite-local.ts';
import { ingestarCarpetaEmpresa } from './ingesta/ingestar-carpeta.ts';
import { ingestarCarpetaDrive } from './ingesta/drive.ts';
import { ingestarGmail } from './ingesta/gmail.ts';
import { ingestarAgenda } from './ingesta/agenda.ts';
import { conAccion, configurarAccion, configurarCalendario, configurarEtiquetas, configurarRfc, leerConfiguracion, rutaConfiguracion, type Configuracion } from './configuracion.ts';
import { consultarOraculo } from './motores/oraculo.ts';
import { atender, borrarReportes, casaDe, leerReporte } from './acciones/atender.ts';
import { CONTRATO_GENERADO, ejecutarHerramientaMcp, iniciarServidorMcpStdio } from './mcp.ts';
import { borrarRespaldos, carpetaDeRespaldos, listarRespaldos, respaldar, restaurar } from './respaldo.ts';
import { CLIENTES, arranqueDelMcp, esCliente, textoParaConectar } from './conectar.ts';
import { diagnostico } from './diagnostico.ts';
import { versionDelOraculo } from './casa.ts';
import { dirname, resolve } from 'node:path';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const comando = (args[0] || 'ayuda').toLowerCase();
  const almacen = new AlmacenSqliteLocal();

  switch (comando) {
    case 'mcp': {
      await iniciarServidorMcpStdio(almacen);
      return;
    }

    case 'ingestar':
    case 'ingesta': {
      const rutaCarpeta = args[1];
      const rfcEmpresa = args[2];
      if (!rutaCarpeta) {
        console.error('Uso: node src/cli.ts ingestar <ruta-carpeta> [rfc-empresa]');
        process.exit(2);
      }
      const reporte = ingestarCarpetaEmpresa(almacen, rutaCarpeta, rfcEmpresa || leerConfiguracion(almacen).rfcEmpresa);
      const radiografia = almacen.obtenerRadiografia();
      console.log(JSON.stringify({ reporteIngesta: reporte, radiografia }, null, 2));
      return;
    }

    case 'ingestar-drive': {
      const carpeta = args[1];
      if (!carpeta) {
        console.error('Uso: node src/cli.ts ingestar-drive <enlace-o-id-de-la-carpeta> [rfc-empresa]   (necesita gog conectado)');
        process.exit(2);
      }
      const reporte = ingestarCarpetaDrive(almacen, carpeta, args[2] || leerConfiguracion(almacen).rfcEmpresa);
      console.log(JSON.stringify({ ...reporte, radiografia: almacen.obtenerRadiografia() }, null, 2));
      return;
    }

    case 'ingestar-gmail': {
      const config = leerConfiguracion(almacen);
      const etiquetas = args[1] ? args[1].split(',').map((e) => e.trim()).filter(Boolean) : (config.gmail?.etiquetas ?? []);
      if (!etiquetas.length) {
        console.error('Sin etiquetas: configúralas una vez (node src/cli.ts configurar etiquetas "<etiqueta>[,<etiqueta>]") o pásalas: ingestar-gmail "<etiquetas>" <rfc>');
        process.exit(2);
      }
      const conUna = conAccion(config, etiquetas);
      if (conUna.length) {
        console.error(`«${conUna.join('», «')}» tiene una acción: su correo no se carga en la base. Córrela con: node src/cli.ts atender`);
        process.exit(2);
      }
      const reporte = ingestarGmail(almacen, etiquetas, args[2] || config.rfcEmpresa);
      console.log(JSON.stringify({ ...reporte, radiografia: almacen.obtenerRadiografia() }, null, 2));
      return;
    }

    case 'ingestar-agenda': {
      // Sin calendario (o empezando por una fecha), el configurado: `ingestar-agenda [calendario] [desde] [hasta]`.
      const conCalendario = !!args[1] && !/^\d{4}-\d{2}-\d{2}$/.test(args[1]);
      const calendario = conCalendario ? args[1]! : leerConfiguracion(almacen).agenda?.calendario;
      const [desde, hasta] = conCalendario ? args.slice(2) : args.slice(1);
      if (!calendario) {
        console.error('Sin calendario: configúralo una vez (node src/cli.ts configurar calendario "<nombre>") o pásalo: ingestar-agenda "<calendario>" [desde] [hasta]');
        process.exit(2);
      }
      const reporte = ingestarAgenda(almacen, calendario, desde || undefined, hasta || undefined);
      console.log(JSON.stringify({ ...reporte, radiografia: almacen.obtenerRadiografia() }, null, 2));
      return;
    }

    case 'configurar':
      console.log(JSON.stringify({ ok: true, configuracion: configurar(almacen, args[1], args.slice(2)) }, null, 2));
      return;

    case 'configuracion':
      console.log(JSON.stringify({ ruta: rutaConfiguracion(almacen), configuracion: leerConfiguracion(almacen) }, null, 2));
      return;

    case 'atender': {
      // `atender [etiqueta] [--rehacer]`: solo por terminal, como las cargas de Google. No es herramienta MCP.
      const etiqueta = args.slice(1).filter((a) => !a.startsWith('--')).join(' ').trim() || undefined;
      const resumen = atender(almacen, { etiqueta, rehacer: args.includes('--rehacer') });
      console.log(JSON.stringify(resumen, null, 2));
      if (resumen.fallidos.length) process.exit(1);
      return;
    }

    case 'reporte': {
      // `reporte <id>`: el reporte entero, con los nombres del cliente que el resumen de `atender` enmascara. Solo en
      // una terminal: con la salida redirigida, que es como lo corre un agente, no se muestra (C1 reducido, PRP-016).
      if (!process.stdout.isTTY) {
        console.error('El reporte entero solo se muestra en una terminal propia: lleva los nombres del cliente, y con la salida redirigida (un agente, una tubería) no sale. El resumen de «atender» los enmascara.');
        process.exit(2);
      }
      console.log(leerReporte(casaDe(almacen), args[1] ?? ''));
      return;
    }

    case 'preguntar':
    case 'pregunta':
    case 'consultar': {
      const pregunta = args.slice(1).join(' ').trim();
      if (!pregunta) {
        console.error('Uso: node src/cli.ts preguntar "<tu pregunta sobre la empresa>"');
        process.exit(2);
      }
      const respuesta = consultarOraculo(almacen, pregunta);
      console.log(JSON.stringify(respuesta, null, 2));
      return;
    }

    case 'radiografia':
    case 'estado':
    case 'resumen': {
      console.log(JSON.stringify(almacen.obtenerRadiografia(), null, 2));
      return;
    }

    case 'sql': {
      const sql = args.slice(1).join(' ').trim();
      if (!sql) {
        console.error('Uso: node src/cli.ts sql "SELECT * FROM entidades LIMIT 10"');
        process.exit(2);
      }
      const filas = almacen.consultarSqlSoloLectura(sql);
      console.log(JSON.stringify({ totalFilas: filas.length, filas }, null, 2));
      return;
    }

    case 'reglas': {
      const dominio = args[1];
      const reglas = almacen.listarReglas(dominio);
      console.log(JSON.stringify({ totalReglas: reglas.length, reglas }, null, 2));
      return;
    }

    case 'buscar': {
      const texto = args.slice(1).join(' ').trim();
      if (!texto) {
        console.error('Uso: node src/cli.ts buscar "<términos>"');
        process.exit(2);
      }
      const impactos = almacen.buscarTexto(texto, 20);
      console.log(JSON.stringify({ totalImpactos: impactos.length, impactos }, null, 2));
      return;
    }

    case 'proponer': {
      const accion = args[1] || 'registrar_evento';
      const descripcion = args[2] || '';
      const jsonDatos = args[3] ? (JSON.parse(args[3]) as Record<string, unknown>) : {};
      const res = await ejecutarHerramientaMcp(almacen, 'oraculo_proponer_cambio', {
        accion,
        descripcion,
        datosPropuestos: jsonDatos,
      });
      console.log(res.content[0].text);
      return;
    }

    case 'confirmar': {
      const idPropuesta = args[1] || '';
      const citaUsuario = args.slice(2).join(' ');
      const res = await ejecutarHerramientaMcp(almacen, 'oraculo_confirmar_freno', {
        idPropuesta,
        citaUsuario,
      });
      console.log(res.content[0].text);
      return;
    }

    case 'limpiar':
    case 'reset': {
      const { tablasBorradas, copiasBorradas } = almacen.vaciarTodo();
      const reportesBorrados = borrarReportes(almacen);
      const respaldosBorrados = borrarRespaldos(almacen);
      const mensaje = 'Base vaciada y compactada, y borradas las copias, los reportes y los respaldos que guardó el Oráculo en su casa. La carpeta original de la empresa no se toca, ni los respaldos copiados a otro sitio.';
      console.log(JSON.stringify({ ok: true, mensaje, tablasBorradas, copiasBorradas, reportesBorrados, respaldosBorrados }, null, 2));
      return;
    }

    case 'respaldar': {
      const r = respaldar(almacen, args[1] ? resolve(args[1]) : undefined);
      console.log(JSON.stringify({ ok: true, ruta: r.ruta, conteos: r.manifiesto.conteos, archivos: r.manifiesto.archivos.length, caducados: r.caducados, fuera: r.manifiesto.fuera }, null, 2));
      return;
    }

    case 'restaurar': {
      const origen = args.slice(1).find((a) => !a.startsWith('--'));
      if (!origen) {
        console.error('Uso: node src/cli.ts restaurar <carpeta-del-respaldo> [--forzar]   (los respaldos: node src/cli.ts respaldos)');
        process.exit(2);
      }
      const r = restaurar(almacen, resolve(origen), { forzar: args.includes('--forzar') });
      console.log(JSON.stringify({ ok: true, verificada: true, ...r }, null, 2));
      return;
    }

    case 'respaldos': {
      const dir = args[1] ? resolve(args[1]) : carpetaDeRespaldos(almacen);
      console.log(JSON.stringify({ carpeta: dir, respaldos: listarRespaldos(dir) }, null, 2));
      return;
    }

    case 'conectar': {
      const pedido = (args[1] ?? '').toLowerCase();
      if (pedido && !esCliente(pedido)) {
        console.error(`Uso: node src/cli.ts conectar [${CLIENTES.join('|')}]   (sin cliente, los cuatro)`);
        process.exit(2);
      }
      process.stdout.write(textoParaConectar(pedido ? [pedido as (typeof CLIENTES)[number]] : CLIENTES, arranqueDelMcp(dirname(almacen.rutaDb))));
      return;
    }

    case 'diagnostico':
      console.log(JSON.stringify(diagnostico(almacen), null, 2));
      return;

    case 'version':
    case '--version':
      console.log(versionDelOraculo());
      return;

    default: {
      console.log(
        JSON.stringify(
          {
            nombre: 'Oráculo Empresarial (Turno 25)',
            comandos: {
              'ingestar <ruta-carpeta> [rfc]': 'Ingesta todos los archivos de la carpeta de la empresa en la base elástica SQLite',
              'ingestar-drive <enlace-o-id> [rfc]': 'Baja una carpeta de Google Drive con gog (solo lectura) y la ingesta; la copia temporal se borra',
              'ingestar-gmail "<etiquetas>" <rfc>': 'Los correos de Gmail con esas etiquetas (texto y adjuntos), como fuente externa: no crean reglas ni listas 69-B',
              'configurar rfc|etiquetas|calendario <valor>': 'Guarda el RFC, las etiquetas de recepción de Gmail o el calendario de vencimientos (se comprueban en Google)',
              'configurar accion "<etiqueta>" <accion>': 'Le da a una etiqueta de Gmail una acción del catálogo (triage-sap); su correo ya no se carga en la base',
              configuracion: 'Muestra la configuración guardada',
              'atender ["<etiqueta>"] [--rehacer]': 'Corre las acciones por etiqueta: un reporte local por correo (para triage-sap, solo la huella técnica); el correo no entra en la base',
              'ingestar-agenda "<calendario>" [desde] [hasta]': 'Los eventos de un calendario (fecha, título y descripción, sin invitados) como tabla, cruzada con las facturas en PPD',
              'preguntar "<pregunta>"': 'Cruza reglas, finanzas, tablas elásticas y documentos para dar una respuesta determinista',
              radiografia: 'Muestra el resumen completo financiero, entidades, tablas SQL y cadena SHA-256',
              'sql "<SELECT ...>"': 'Ejecuta una consulta SQL de solo lectura sobre cualquier tabla base o tabla_<csv>',
              'reglas [dominio]': 'Lista las reglas de negocio extraídas de los documentos de la empresa',
              'buscar "<texto>"': 'Búsqueda Full-Text (FTS5) sin acentos en toda la empresa',
              'proponer <accion> "<descripcion>" [json]': 'Propone un cambio al freno (registrar_evento|registrar_entidad|registrar_regla); no escribe en firme',
              'confirmar <idPropuesta> "<cita>"': 'Confirma una propuesta del freno con la cita exacta del usuario: irreversible',
              'respaldar [carpeta]': 'Respaldo verificado (SHA-256) de la base, las copias y la configuración; sin los reportes; caduca a los 90 días',
              'restaurar <respaldo> [--forzar]': 'Restaura un respaldo verificado y comprueba los conteos; con datos en la casa pide --forzar y respalda antes',
              'respaldos [carpeta]': 'Lista los respaldos, del más nuevo al más viejo',
              'conectar [claude-desktop|claude-code|codex|gemini]': 'Imprime la configuración MCP de ese cliente con las rutas de esta máquina',
              diagnostico: 'Qué tiene y qué le falta a esta máquina para cada parte del Oráculo',
              version: 'La versión del Oráculo',
              mcp: 'Inicia el servidor MCP por stdio (Claude, Codex o Gemini: ver conectar)',
            },
            contrato: {
              producto: CONTRATO_GENERADO.producto,
              version: CONTRATO_GENERADO.version,
              huella: CONTRATO_GENERADO.huella,
              herramientas: CONTRATO_GENERADO.cli,
            },
          },
          null,
          2
        )
      );
    }
  }
}

/** `configurar rfc|etiquetas|calendario <valor>` o `configurar accion <etiqueta> <accion>`: lo que el cliente decide una vez. Etiquetas y calendario se comprueban en Google. */
function configurar(almacen: AlmacenSqliteLocal, que: string | undefined, resto: string[]): Configuracion {
  const valor = resto.join(' ').trim();
  if (que === 'rfc') return configurarRfc(almacen, valor);
  if (que === 'etiquetas') return configurarEtiquetas(almacen, valor.split(',').map((e) => e.trim()).filter(Boolean));
  if (que === 'calendario') return configurarCalendario(almacen, valor);
  if (que === 'accion' && resto.length === 2) return configurarAccion(almacen, resto[0]!, resto[1]!);
  console.error('Uso: node src/cli.ts configurar rfc <RFC> | etiquetas "<etiqueta>[,<etiqueta>]" | calendario "<nombre>" | accion "<etiqueta>" <accion>');
  process.exit(2);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
