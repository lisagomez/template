# Cambios del Oráculo Empresarial

Una entrada por versión, la más nueva arriba, escrita para quien usa el Oráculo en una empresa. La versión vive en
`package.json`; la distribución (`npm run empaqueta:oraculo` en la raíz del repo) copia este archivo y anota en su
`oraculo-distribucion.json` la versión de cada pieza que lleva. El detalle técnico de cada versión sigue en la sección
«Cambios» del README de la herramienta, que no viaja a la empresa.

## 2.0.0 — 2026-11-25

- **Versión mayor sin cambios de uso frente a 1.6.1**: el número dice ahora lo que el contrato ya era. Frente al primer
  contrato de 1.6.0 (`70e367ae5bb7`), el corregido (`f5914226f5aa`) rompe a quien mandaba campos de más: las entradas son
  estrictas y esos clientes reciben un error. También cambia el efecto que anuncia `oraculo_sincronizar_cloudflare`. Eso
  es un cambio mayor y no un parche. La 1.6.1 se publicó en el laboratorio de la plataforma y su preflight la rechazó
  por eso. El CDC del 2026-11-22 lo había llamado «menor».
- Si tu cliente de LLM mandaba argumentos que la herramienta no declara, quítalos: el esquema de cada herramienta es el
  que responde `tools/list`.

## 1.6.1 — 2026-11-24

- **Sin cambios de uso.** Es la 1.6.0 con su contrato corregido (entradas estrictas y efecto de cada herramienta, huella
  `f5914226f5aa`). Lo que se repartió como 1.6.0 antes del 2026-11-22, como los releases 1.0.0 a 1.8.0 del laboratorio
  de la plataforma, llevaba el contrato anterior (`70e367ae5bb7`) con el mismo número. Desde esta versión, cada número
  tiene un solo contrato.

## 1.6.0 — 2026-11-21 (goal plataforma-t25)

- **Las herramientas salen del contrato único de la plataforma.** El servidor MCP ya no las escribe a mano: lee
  `src/contrato.generado.json`, que genera `tools/plataforma` desde un esquema zod. El mismo esquema da el `--help` y
  la Agent Card de A2A. La prueba de contrato de la plataforma da rojo si alguien edita una superficie a mano.
- Cada herramienta anuncia su efecto (`readOnlyHint`, `destructiveHint`): confirmar el freno y sincronizar hacia
  Cloudflare son destructivas. Las entradas son estrictas (`additionalProperties: false`): un cliente que mandaba
  campos de más ahora recibe el esquema exacto. La ayuda del CLI lleva el bloque `contrato` con su huella.

## 1.5.0 — 2026-11-18

- **Distribución autocontenida para la empresa** (`npm run empaqueta:oraculo`): un zip con el Oráculo y lo que
  `atender` necesita de Soporte SAP, el grafo de conocimiento y el extractor documental, ya construido en un solo
  archivo, sin nada más del monorepo. Se descomprime y corre con `npm run`; no necesita `npm install`.
- **La casa sale del paquete en la distribución**: sin `ORACULO_HOME`, los datos van a `~/.oraculo-empresarial`, así
  que cambiar de versión no los toca. En el repo sigue siendo `.oraculo/`.
- **`respaldar`, `restaurar` y `respaldos`**: copia verificada (SHA-256 por archivo e integridad de SQLite) de la base,
  las copias de los documentos y la configuración; restaurar comprueba los conteos. Sin los reportes de `atender`;
  caducan a los 90 días como la base, y `limpiar` los borra.
- **`conectar`**: imprime la configuración MCP para Claude (escritorio y Code), OpenAI Codex y Gemini CLI con las rutas
  de la máquina. No escribe en la configuración de nadie.
- **`diagnostico`** y **`version`**. El servidor MCP informa su versión real (decía 1.0.0 en todas).

## 1.4.0 — 2026-11-16 (PRP-017, #316)

- `atender` lee las capturas de un DUMP con el Tesseract local dentro de `bwrap` si están las tres variables del
  motor; reporte v2 con el motor y las transacciones sin confirmar.
- Con el PRP-018 (#318), la huella lleva lo estándar de SAP de una pila de llamadas; el cambio es de `tools/soporte-sap`
  y la AISIA v4, no del código del Oráculo.

## 1.3.0 — 2026-11-16 (PRP-016, #315)

- Acciones por etiqueta de Gmail de un catálogo cerrado (`configurar accion "DUMP" triage-sap`) y `atender`: un
  reporte local por correo con la huella técnica y el triage de Soporte SAP. El resumen enmascara los nombres del
  cliente y `reporte <id>` solo sale en una terminal (C1 reducido).

## 1.2.0 — 2026-11-16 (#314)

- Correos de Gmail con las etiquetas de recepción (`ingestar-gmail`), calendario de vencimientos (`ingestar-agenda`)
  cruzado con las facturas en PPD, y `configurar`. **Es la versión que se entregó en zip a las empresas.**

## 1.1.0 — 2026-11-16 (#313)

- Carga una carpeta de Google Drive con `gog` v0.48.0, solo lectura (`ingestar-drive`).

## 1.0.1 — 2026-11-16 (#312)

- `limpiar` borra también las copias de los documentos y compacta la base: lo borrado no queda en el archivo ni en
  el WAL.

## 1.0.0 — 2026-11-15 (#311)

- Entra como `tools/oraculo-empresarial` desde el paquete `oraculo-empresarial-turno25.zip`, sin su `instalar.sh`
  (reemplazaba las instrucciones del proyecto y registraba el MCP global): CLI y servidor MCP por stdio, ingesta de la
  carpeta de una empresa en SQLite, motor determinista con cita, SQL de solo lectura y el freno de escrituras.
