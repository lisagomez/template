# Soporte SAP: goal compilado, VPS sin Hetzner

**Al día al:** 2026-10-04

> Goal de Soporte SAP compilado el 2026-10-04 (worktree soporteSAP, rama soporte/sap); el VPS ya no es Hetzner
>
> Su línea del índice decía: 04/10: worktree soporteSAP, spec + grafo de 17 fases (corridas A y B hechas), en dos corridas (A producto, B concepto); primero el producto, después el concepto «producto»; cliente = consultora N2; el VPS ya no es Hetzner (proveedor libre, D12)

El 2026-10-04 se compiló con `/goal-compiler` el goal de **Soporte SAP**: spec en `docs/goals/soporte-sap.md` y grafo en `docs/grafos/soporte-sap.json`, en el worktree `.claude/worktrees/soporteSAP` (rama `soporte/sap`). Al compilarlo quedaron sin commit; ese mismo día se lanzó y terminó la corrida A (ver [soporte-sap-corrida-a](../project/soporte-sap-y-concepto-producto.md)): spec y grafo ya están commiteados en la rama. Forma: GRAFO, 17 fases, en dos corridas: A = producto (fases 1–13, deja `docs/goals/soporte-sap-informe-a.md`) y B = concepto y plantilla (14–17, arranca de ese informe). El brief original del laboratorio está en `C:\Users\gsore\Downloads\SoporteSAP.md` y quedó copiado tal cual en la spec.

Decisiones del laboratorio de ese día:
- **Primero el producto, después el concepto**: se construye Soporte SAP y de él se extraen el concepto «producto» (un modelo de negocio que compone apps y herramientas y se vende a un cliente) y su plantilla.
- El cliente que paga es la **consultora de soporte SAP (nivel 2)**. El laboratorio es el nivel 1 y la empresa atendida, el nivel 3 (B2B2C).
- El extractor documental entra como etapa propia (subida de documentos); también el análisis por capas, el almacenamiento, el respaldo y restauración, y el consumo por tamaño S/M/L; el A2A como FDE, el chat del HIL junto a la sala, los SLA N1–N2, la capa semántica dbt (MetricFlow local, Apache 2.0) y los impactos en MXN.
- **El VPS no será Hetzner; el proveedor queda libre** (D12). Lo que el repo tiene escrito para Hetzner (`docs/DEPLOY-HETZNER.md`, la Storage Box de FASE0 §9) vale como regla, no como proveedor.

**Why:** el concepto «producto» choca con dos usos que ya existen (la clase `PRODUCTO` del inventario y el índice de `BUSINESS_LOGIC.md`), y el extractor pasa de producto a componente. Eso lo resuelve el goal; no hay que rediscutirlo antes.

**How to apply:** si el laboratorio pregunta en qué quedó Soporte SAP, empieza por la spec y el estado del grafo. Al terminar el goal toca el post-mortem al grafo. Cualquier deploy nuevo se piensa sin Hetzner. Relacionado: [business-logic-por-producto](../project/business-logic-por-producto.md), [erp-marca-blanca-y-lector](../project/erp-en-el-monorepo.md), [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md).
