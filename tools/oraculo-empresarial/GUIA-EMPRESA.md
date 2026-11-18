# Oráculo Empresarial {{VERSION}}

Un servidor MCP que le da a tu asistente de IA (Claude, OpenAI Codex o Gemini) acceso a los documentos de tu empresa:
facturas CFDI, gastos, proveedores, inventario, contratos y políticas. El asistente pregunta y el Oráculo responde con
cifras calculadas y la regla citada, sin inventar un número. Todo corre en tu computadora.

Esta carpeta es todo lo que necesitas: no hace falta instalar paquetes ni tener acceso a ningún repositorio.

## Qué hace

- **Carga la carpeta de la empresa**: CFDI 3.3 y 4.0 en XML, CSV, JSON, Markdown, TXT y PDF con texto.
- **Responde preguntas** sobre facturación, balance, proveedores en la lista 69-B del SAT, facturas en PPD, lotes en
  cuarentena y más, siempre con la cifra calculada y el documento de origen.
- **Frena las escrituras**: una regla o un cambio que proponga el asistente queda pendiente hasta que una persona lo
  confirma.
- **Lee Google Drive, Gmail y Calendar en solo lectura** (opcional, con `gog`), y atiende los correos con un dump de
  SAP etiquetados «DUMP» con el triage de Soporte SAP que ya viene dentro.
- **Respalda sus datos** con una copia verificada que se puede restaurar.

## Qué necesitas

- **Node.js 22.18 o más nuevo** (<https://nodejs.org>). Es lo único obligatorio.
- Opcional: `pdftotext` (poppler) para leer PDF; `gog` v0.48.0 para Google; en Linux, Tesseract 5.5 y `bwrap` para leer
  las capturas de un dump.

Para ver qué tiene tu computadora y qué le falta: `npm run diagnostico`.

## Empezar

```bash
npm run diagnostico     # qué hay y qué falta
npm run demo            # carga la empresa de ejemplo y enseña su radiografía
```

Los datos se guardan en `~/.oraculo-empresarial` (fuera de esta carpeta). Para usar otra, define `ORACULO_HOME`.

## Conectarlo a tu asistente

```bash
npm run --silent conectar -- claude-desktop   # Claude, app de escritorio
npm run --silent conectar -- claude-code      # Claude Code
npm run --silent conectar -- codex            # OpenAI Codex (CLI y extensión del IDE)
npm run --silent conectar -- gemini           # Gemini CLI
```

Cada uno imprime el bloque que se pega en la configuración de ese asistente, con las rutas de tu computadora, y dice en
qué archivo va. El Oráculo no escribe en la configuración de nadie: tú decides dónde lo pegas. Reinicia el asistente y
pídele, por ejemplo, «¿cuánto facturamos este año y cuál es el balance?».

El asistente arranca el Oráculo con `node`, no con `npm run`: npm escribe su cabecera en la salida, que en un servidor
MCP es el canal del protocolo.

## Usarlo desde la terminal

```bash
npm run ingestar -- /ruta/a/la/carpeta/de/la/empresa
npm run preguntar -- "¿Qué proveedores están en la lista 69-B?"
npm run radiografia
npm run sql -- "SELECT * FROM entidades LIMIT 10"
```

Las rutas van completas, o relativas a esta carpeta. La lista entera de comandos: `node oraculo.mjs ayuda`.

## Respaldos

```bash
npm run respaldar                       # copia verificada en ~/.oraculo-empresarial/respaldos
npm run respaldar -- /media/usb/oraculo # o en otro disco (mejor: protege si falla este)
npm run respaldos                       # los que hay
npm run restaurar -- <carpeta-del-respaldo>
```

- Cada respaldo lleva la base, las copias de los documentos y la configuración, con la huella SHA-256 de cada archivo.
  Restaurar comprueba todas las huellas antes de tocar nada, y al terminar compara los conteos con los del respaldo.
- Si ya hay datos, restaurar pide `--forzar` y antes respalda lo que hay.
- Los respaldos caducan a los 90 días, como los datos. `npm run limpiar` borra la base, las copias, los reportes y los
  respaldos de `~/.oraculo-empresarial`; los que copiaste a otro disco son tuyos.
- Van sin cifrar, igual que la base: guárdalos en un disco al que solo entre quien debe.
- No llevan los reportes de los dumps de SAP: se borran a los 90 días y no se respaldan.

## Actualizar a otra versión

1. `npm run respaldar`.
2. Borra esta carpeta y descomprime la nueva en su lugar. Tus datos siguen en `~/.oraculo-empresarial`.
3. `npm run diagnostico` y `npm run version`.
4. Si la carpeta cambió de lugar, vuelve a correr `conectar` y pega el bloque nuevo.

Qué cambió en cada versión: `CAMBIOS.md`. Qué trae esta carpeta, pieza por pieza y con la huella de cada archivo:
`oraculo-distribucion.json`.

## Tus datos

- En modo local, **nada sale de tu computadora hacia el Oráculo**: la base y las copias viven en `~/.oraculo-empresarial`.
- **Lo que el asistente lee del Oráculo sí va al proveedor del modelo** (Anthropic, OpenAI o Google), porque así funciona
  un asistente. Con datos reales de la empresa (nómina, RFC de terceros, contratos), eso requiere la evaluación de
  impacto (AISIA) firmada con Turno 25. **Hasta tenerla, úsalo con la demo o con datos ficticios.**
- Lo que llega por correo se trata como fuente externa: no crea reglas ni cambia lo que el Oráculo responde.

## Qué no hace

- No escribe en Google Drive, Gmail ni Calendar, ni envía nada.
- No da un veredicto sin datos: con la base vacía lo dice.
- No hace OCR de un PDF escaneado, ni lee las capturas en Windows o macOS (el aislamiento con `bwrap` es de Linux).
- No aplica nada en un SAP: el triage es orientativo.
