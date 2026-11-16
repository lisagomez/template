# Oráculo Empresarial: en qué quedamos

**Al día al:** 2026-11-16

> 16/11: `tools/oraculo-empresarial` va por la 1.3.0 (PRP-016, rama `herramientas/oraculo-acciones-etiqueta`):
> `atender` triagea los correos DUMP con `ss-triage --correo`. **El agente no abre `reportes/` ni corre `reporte`**
> (C1 reducido): llevan los nombres Z del cliente, y lo que lee el agente va al proveedor del modelo.

**Qué es.** CLI + servidor MCP por stdio que ingiere la carpeta de una empresa (CFDI, nómina, contratos, políticas) en
SQLite y responde con cifras deterministas. Entró el 15/11 (#311) desde el zip `oraculo-empresarial-turno25.zip`, sin
su `instalar.sh` (reemplazaba `AGENTS.md` y registraba el MCP global). Su skill y su `.mcp.json` viven en `integracion/`
sin cargarse: registrarlo como MCP es **CDC (C1)**.

**Versiones.** 1.0.1 `limpiar` sin rastro en el WAL; 1.1.0 Drive; 1.2.0 Gmail por etiquetas de recepción, agenda de
vencimientos y `configurar` (#314); 1.3.0 acciones por etiqueta y `atender` (PRP-016). El zip para empresas es la 1.2.0,
con la guía «Oráculo Empresarial: guía para la empresa» en Claude Docs: con demo o datos ficticios hasta tener su AISIA.

**Gobernanza.** AISIA v1 firmada el 16/11 (`.claude/gobernanza/AISIA-oraculo-empresarial.md`): datos reales del
laboratorio, en su máquina, modo `local`, 90 días. Con PRP-016, propuestas sin firmar de la v2 y de la revisión 16 de
la de Soporte SAP (guiones `~/firma-aisia-oraculo-v2.sh` y `~/firma-aisia-soporte-16.sh`); sin esas firmas, `atender`
solo con datos sintéticos. **C1 reducido**: el PRP aprobó C1 (el agente lee los reportes), pero choca con D7 y con dos
infirmables de la AISIA de Soporte SAP, así que el resumen de `atender` enmascara lo del cliente (`Z…`, `Y…`, `/…/…`)
y `reporte <id>` solo sale en una terminal. Abrir el archivo lo frena esta regla, no el código.

**Pendientes del laboratorio:** firmar las dos propuestas; la fase 6 (primera corrida con correos DUMP reales, solo
cifras) con su RFC configurado; el modo `cloudflare` y el paquete con datos reales siguen sin AISIA.
