# Oráculo Empresarial: en qué quedamos

**Al día al:** 2026-11-18

> 18/11: **1.5.0** (rama `herramientas/oraculo-distribucion-y-respaldo`): `npm run empaqueta:oraculo` arma el zip
> autocontenido para la empresa (el Oráculo + `ss-triage` en un archivo por esbuild + catálogos recortados; lista cerrada;
> se prueba fuera del repo) porque `atender` fallaba fuera del monorepo y la empresa no debe ver el repo. Casa en
> `~/.oraculo-empresarial` en la distribución; `respaldar`/`restaurar` (N0, sin reportes, caducan a 90 días, `limpiar`
> los borra); `conectar` para Claude, Codex y Gemini (solo imprime). La empresa con datos reales necesita su AISIA.
>
> 16/11: `tools/oraculo-empresarial` va por la 1.4.0 (PRP-017, en `main`; el PRP-018 no cambia su código): `atender`
> lee también las capturas de un correo DUMP con el Tesseract local **dentro de `bwrap`**, si están las tres variables
> del motor. **El agente no abre `reportes/` ni corre `reporte`** (C1 reducido): llevan los nombres Z del cliente, y lo
> que lee el agente va al proveedor del modelo.

**Qué es.** CLI + servidor MCP por stdio que ingiere la carpeta de una empresa (CFDI, nómina, contratos, políticas) en
SQLite y responde con cifras deterministas. Entró el 15/11 (#311) desde el zip `oraculo-empresarial-turno25.zip`, sin
su `instalar.sh` (reemplazaba `AGENTS.md` y registraba el MCP global). Su skill y su `.mcp.json` viven en `integracion/`
sin cargarse: registrarlo como MCP es **CDC (C1)**.

**Versiones.** 1.0.1 `limpiar` sin rastro en el WAL; 1.1.0 Drive; 1.2.0 Gmail por etiquetas de recepción, agenda de
vencimientos y `configurar` (#314); 1.3.0 acciones por etiqueta y `atender` (PRP-016, #315); 1.4.0 OCR local y
aislado de las capturas, reporte v2 (PRP-017). El zip para empresas era la 1.2.0 (desde la 1.5.0 lo arma `empaqueta:oraculo`),
con la guía «Oráculo Empresarial: guía para la empresa» en Claude Docs: con demo o datos ficticios hasta tener su AISIA.

**Gobernanza.** AISIA v4 firmada el 16/11 (`.claude/gobernanza/AISIA-oraculo-empresarial.md`; la v3, la misma mañana, en git): datos reales del
laboratorio y correos DUMP de sus clientes, con sus capturas leídas por OCR local dentro de `bwrap`, en su máquina,
modo `local`, 90 días, con la revisión 18 de la de Soporte SAP (firmada el mismo día): la huella lleva lo estándar de una pila. **C1 reducido**: el PRP-016 aprobó C1 (el agente lee los reportes), pero choca con D7 y con dos
infirmables de la AISIA de Soporte SAP, así que el resumen de `atender` enmascara lo del cliente (`Z…`, `Y…`, `/…/…`)
y `reporte <id>` solo sale en una terminal. Abrir el archivo lo frena esta regla, no el código.

**Medido (PRP-017, corpus sintético de 33 capturas):** sale el 78 % de los códigos (63 % con letra monoespaciada;
DejaVu Sans Mono pierde el guion bajo), 16 mal leídos, 2,06 s por correo con una captura.

**Fase 7 del PRP-017 (16/11, correo real, solo cifras):** 3 de 3 imágenes leídas, 0 sin leer, 7 transacciones sin
confirmar, nada para el triage («sin caso»), 13 s; el perfil 1 leyó el 60 % de la pila de una captura; 3 mensajes falsos
de sufijos de include (arreglado en b10527a).

**PRP-018 (16/11, rama `herramientas/ocr-pantallas-reales`):** lo estándar de SAP de una pila entra en la huella por su
forma (HUELLA-1 = 1a; `ZCL_…`/`SAPLZ…` no, 2b). El perfil se re-midió con un corpus de 28 ventanas de SAP GUI contrastado
por conteos con la captura real: con la regla del PRP **no hubo perfil 2** (los mejores del corpus, a 2x, leen 61-75 %
de la pila real); sigue `pantalla-1`. Perfil 1: 81 % en el corpus nuevo, 61 % de las palabras de la pila real y 13 de
sus 14 códigos (todos estándar, 4 mal leídos).

**Fase 6 del PRP-018 (16/11, correo real tras #318):** 3 de 3 imágenes, 2 transacciones sin confirmar (antes 7),
sigue «sin caso»: la pila es toda estándar y lo estándar no elige el triage; la matriz es sintética. Captura real
borrada (OCR-4); PRP-018 cerrado. **Pendiente:** el modo `cloudflare` y el paquete con datos reales siguen sin AISIA.

**Primera regla real (17/11, rama `conocimiento/sap-soporte-primera-regla`):** el laboratorio generalizó el dump (sin
nombres del cliente; se escaneó por conteos antes de leerlo) y de ahí sale la 0.3.0 de `@tu-scope/conocimiento`: nace
`sap-soporte` con `SAP-DUMP-MESSAGE-TYPE-UNKNOWN`, al experto, fuente su experiencia en CAMBIOS.md. **Firmada el 17/11**
(`b765015`). El triage de los DUMP sigue en la matriz sintética: leer `sap-soporte` es la F4 (PRP +
AISIA) y además pide una entrada de matriz por regla (sin ella, `regla_sin_caso`). CLI: no, por ahora (un caso, y el
diagnóstico corre en los sistemas del cliente: D6).
