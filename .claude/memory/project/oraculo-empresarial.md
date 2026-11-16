# Oráculo Empresarial: en qué quedamos

**Al día al:** 2026-11-16

> 15/11: el paquete `oraculo-empresarial-turno25.zip` entró como herramienta en `tools/oraculo-empresarial` (#311,
> `cdbbbb2`), sin tocar las instrucciones de la fábrica; registrar su MCP es CDC y usarlo con datos reales pide AISIA.

El laboratorio lo trajo como «la actualización del proyecto con modelo MCP». No lo era: es otro producto (CLI + servidor
MCP por stdio que ingiere la carpeta de una empresa —CFDI, nómina, contratos, políticas— en SQLite y responde con cifras
deterministas). Su `instalar.sh` reemplazaba `AGENTS.md`, `CLAUDE.md` y `GEMINI.md` y registraba el MCP en la
configuración global de Antigravity: **no se trajo**. El laboratorio eligió «como herramienta».

**Qué se cambió al integrarlo:** rutas de la máquina de origen (llevaban el usuario de quien lo hizo) por rutas del
repo; 30 errores de tipos en `mcp.ts` (`type: 'text'` se ensanchaba a `string`); horas ISO del generador con una
constante para la regla anti-fuga, sin cambiar lo que genera. El corpus sintético (1 000 documentos, semilla fija) **no
se versiona**: se regeneró idéntico byte a byte. Su instrucción de agente, su skill y un `.mcp.json` de ejemplo viven en
`integracion/` como referencia, sin cargarse.

**Pendientes, los tres del laboratorio:**
- Registrarlo como MCP o activar su skill: **CDC (C1)**. Un MCP se paga en cada sesión, se use o no.
- Datos reales, y sobre todo el modo `cloudflare` (D1/R2): nómina, contratos y RFC de terceros salen del perímetro.
  **Sin decisión C4 ni AISIA**; hasta tenerlas, solo datos sintéticos (lo dice su README).
- `PLAN-FUTURO-SAAS-Y-ENCRIPTACION.md` es una propuesta sin construir.
