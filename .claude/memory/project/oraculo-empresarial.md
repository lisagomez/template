# Oráculo Empresarial: en qué quedamos

**Al día al:** 2026-11-16

> 16/11: `tools/oraculo-empresarial` va por la 1.4.0 (PRP-017, rama `herramientas/ocr-capturas-dump`): `atender`
> lee también las capturas de un correo DUMP con el Tesseract local **dentro de `bwrap`**, si están las tres variables
> del motor. **El agente no abre `reportes/` ni corre `reporte`** (C1 reducido): llevan los nombres Z del cliente, y lo
> que lee el agente va al proveedor del modelo.

**Qué es.** CLI + servidor MCP por stdio que ingiere la carpeta de una empresa (CFDI, nómina, contratos, políticas) en
SQLite y responde con cifras deterministas. Entró el 15/11 (#311) desde el zip `oraculo-empresarial-turno25.zip`, sin
su `instalar.sh` (reemplazaba `AGENTS.md` y registraba el MCP global). Su skill y su `.mcp.json` viven en `integracion/`
sin cargarse: registrarlo como MCP es **CDC (C1)**.

**Versiones.** 1.0.1 `limpiar` sin rastro en el WAL; 1.1.0 Drive; 1.2.0 Gmail por etiquetas de recepción, agenda de
vencimientos y `configurar` (#314); 1.3.0 acciones por etiqueta y `atender` (PRP-016, #315); 1.4.0 OCR local y
aislado de las capturas, reporte v2 (PRP-017). El zip para empresas es la 1.2.0,
con la guía «Oráculo Empresarial: guía para la empresa» en Claude Docs: con demo o datos ficticios hasta tener su AISIA.

**Gobernanza.** AISIA v2 firmada el 16/11 (`.claude/gobernanza/AISIA-oraculo-empresarial.md`): datos reales del
laboratorio y correos DUMP de sus clientes, en su máquina, modo `local`, 90 días, con la revisión 16 de la de Soporte
SAP. Con PRP-017, propuestas sin firmar de la v3 y de la revisión 17 (`docs/goals/`; guiones
`~/firma-aisia-oraculo-v3.sh` y `~/firma-aisia-soporte-17.sh`): sin esas firmas, el OCR solo con capturas sintéticas
(no exportar las tres variables al correr `atender`). **C1 reducido**: el PRP-016 aprobó C1 (el agente lee los reportes), pero choca con D7 y con dos
infirmables de la AISIA de Soporte SAP, así que el resumen de `atender` enmascara lo del cliente (`Z…`, `Y…`, `/…/…`)
y `reporte <id>` solo sale en una terminal. Abrir el archivo lo frena esta regla, no el código.

**Medido (PRP-017, corpus sintético de 33 capturas):** sale el 78 % de los códigos (63 % con letra monoespaciada;
DejaVu Sans Mono pierde el guion bajo), 16 mal leídos, 2,06 s por correo con una captura.

**Pendientes del laboratorio:** firmar la v3 y la revisión 17; luego la fase 7 del PRP-017 (`atender DUMP --rehacer`
sobre el correo de las tres PNG, solo cifras); el modo `cloudflare` y el paquete con datos reales siguen sin AISIA.
