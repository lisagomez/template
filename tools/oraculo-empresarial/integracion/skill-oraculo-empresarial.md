> **Referencia, no una skill activa.** Es la skill `oraculo-empresarial` que traía el paquete original (`.agents/skills/oraculo-empresarial/SKILL.md`). Darla de alta en `.claude/skills/` es un CDC (C1). El `instalar.sh` del paquete original no se trajo: reemplaza `AGENTS.md`, `CLAUDE.md` y `GEMINI.md` del proyecto donde se corre y registra el MCP en `.mcp.json` y en la configuración global de Antigravity.

---
name: oraculo-empresarial
description: >-
  Oráculo Empresarial determinista (Turno 25). Úsalo siempre que el usuario
  pida instalar el oráculo, ingestar una carpeta con archivos de la empresa
  (CFDI XML, CSV, JSON, Markdown, PDF) o haga cualquier pregunta sobre las
  finanzas, ventas, gastos, clientes, proveedores, inventario, reglas, políticas
  o datos de la empresa.
---

# Skill: Oráculo Empresarial (`oraculo-empresarial`)

Este skill conecta el chat con el motor determinista y la base de datos elástica SQLite/Cloudflare D1 ubicada en `tools/oraculo-empresarial`.

## 1. Instalación en un proyecto nuevo

Si el usuario pide ejecutar la instalación del Oráculo:
```bash
bash tools/oraculo-empresarial/instalar.sh
```
Si además proporciona la ruta de la carpeta de la empresa en el mismo paso:
```bash
bash tools/oraculo-empresarial/instalar.sh "<ruta-carpeta-empresa>"
```

## 2. Ingestar una carpeta de la empresa

Cuando el usuario entregue una ruta de carpeta con documentos de la empresa:
```bash
node tools/oraculo-empresarial/src/cli.ts ingestar "<ruta-carpeta>"
```
(O invoca la herramienta MCP `oraculo_ingestar_carpeta`).

El ingestor procesa recursivamente:
- **CFDI XML (v3.3 y v4.0)**: extrae RFC emisor/receptor, UUID, conceptos, impuestos, detecta método `PPD` y cruza con lista `69-B`.
- **Tablas CSV / TSV / JSON**: crea tablas SQL elásticas (`tabla_<nombre>`) con tipado numérico/texto automático, registra entidades y asienta eventos financieros.
- **Documentos Markdown / TXT / PDF**: indexa cada sección en `FTS5` (sin acentos) y extrae reglas de negocio (`PERMITIDO`, `PROHIBIDO`, `REQUIERE_APROBACION`, `OBLIGATORIO`) al Grafo de Reglas.

## 3. Consultar al Oráculo

Para responder cualquier pregunta sobre la empresa:

1. **Consulta integral (Finanzas + Reglas + Entidades + FTS5)**:
   ```bash
   node tools/oraculo-empresarial/src/cli.ts preguntar "<pregunta>"
   ```
2. **Radiografía completa de la empresa y catálogo de tablas elásticas**:
   ```bash
   node tools/oraculo-empresarial/src/cli.ts radiografia
   ```
3. **Consulta SQL determinista sobre cualquier tabla (`entidades`, `eventos`, `documentos`, `reglas`, `tabla_*`)**:
   ```bash
   node tools/oraculo-empresarial/src/cli.ts sql "SELECT ..."
   ```
4. **Consultar el Grafo de Reglas**:
   ```bash
   node tools/oraculo-empresarial/src/cli.ts reglas
   ```
