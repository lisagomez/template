# El ERP vive en `erp/`, no en `tools/`

**Al día al:** 2026-09-25

**Añadido:** 2026-09-25 (PRP-004, fase 3B) · **Estado:** vigente. La rama del ERP en el decision tree de
`AGENTS.md` espera el CDC de la Fase 7 (`.claude/PRPs/PRP-004-fase7-cdc-propuesta.md`)

La regla del template es que lo reutilizable nace en `tools/` y se empaqueta con
`npm run empaqueta`. **El ERP es la excepción**: es un sistema que opera la casa, no una
librería que otro proyecto importa. Meterlo en `tools/` le exigiría el contrato de empaquetado
y una versión npm que nadie consume (decisión del PRP-004).

| | Dónde |
|---|---|
| Esquema (fuente de verdad) | `erp/migrations/` — idéntico a producción (medido 2026-09-25) |
| Instalar en la base de un tenant | `erp/instalacion/` (`instalar.sh`, `pruebas.sh`, `npm run erp:prueba`) |
| Qué sale al cliente | `erp/entrega.json` + `erp/FRONTERA-DE-ENTREGA.md`, vigilado por `verifica:marca-blanca` |
| Lo de la casa (no sale) | `erp/casa/`, `erp/bin/` |
| Lo defendible (no sale) | `erp/ERP-MAESTRO.md`, `erp/reglas/`, `erp/integracion-arkham.md` |

Modelo de entrega **ratificado** el 2026-09-25 (D-44, lisagomez): **B**, licencia instalada en la base
del cliente + SLA de soporte (sin disponibilidad ni respaldos del cliente); anexo en
`erp/contrato/ANEXO-TECNICO.md`. Se revisa con el primer cliente que pague por disponibilidad.

La base de la casa es producción compartida: se lee con un login de solo lectura
(`rol_swm`); toda escritura es gate humano y entra por `set local role` + tenant, nunca con
`service_role`.

Fase 4 del PRP-004 aplicada el 2026-09-25: ACT-0012 dice `template/erp/` en el catálogo de la casa.
Pendientes con gate humano: Fase 5 (corte de jobs, `erp/casa/RUNBOOK-FASE5.md`), Fase 6 bloqueada
por la duda 2, Fase 7 (CDC sin firmar).

## ERP marca blanca y erp_lector

> Venía de la memoria automática (al día al 2026-09-25). Su línea del índice decía: Fase 3B mergeada 25/09 (#150, #151); frontera ratificada modelo B (#152); fase 4 aplicada (#153); `ERP_LECTOR_DB_URL` solo lectura; fases 5/7 esperan el sí, 6 bloqueada

El 2026-09-25 se mergearon en `main` el PR #150 (inventario + PRP-004 fases 0-3) y el #151
(Fase 3B: ERP instalable en marca blanca, ≡ producción) → `main` en `4f9b48f`.

- Existe el login `erp_lector` (miembro de `rol_swm`) en el Supabase compartido; su cadena está en
  `.env.local` como `ERP_LECTOR_DB_URL`. Es la credencial de solo lectura para mirar producción.
  El pooler ignora `PGOPTIONS`: forzar `set default_transaction_read_only = on` en la sesión.
- El esquema `erp` de producción es idéntico a `erp/migrations/` (medido); instalar en un tenant:
  `erp/instalacion/`, `npm run erp:prueba`; frontera en `erp/entrega.json`.
- Frontera de entrega **ratificada** el 2026-09-25 (PR #152): modelo **B** (licencia instalada en la
  base del cliente + SLA de soporte, sin disponibilidad ni respaldos), D-44 DECIDIDO; anexo del
  contrato en `erp/contrato/ANEXO-TECNICO.md` con `[COMPLETAR]`/`[ABOGADO]` pendientes.
- Fase 4 APLICADA el 2026-09-25 (PR #153): ACT-0012 → `template/erp/` en producción; la corrió el
  laboratorio en el SQL Editor (yo no tengo credencial de escritura) y la verifiqué con `erp_lector`.
- Fase 5 EN PAUSA (2026-09-25) en el paso 1 del runbook: la llave de despliegue se creó por error en
  ESTA máquina (`/home/gsore/.ssh/template_deploy{,.pub}`, huella SHA256:tZ8F4m…), no en el servidor;
  no está registrada en GitHub. Sobra: borrarla solo con el sí del laboratorio. Falta saber cómo entra
  al servidor (SSH o consola web de Hetzner) para crearla allá como `hermes`.
- Pendientes con gate humano: Fase 5 (`erp/casa/RUNBOOK-FASE5.md`), Fase 7 (CDC de `AGENTS.md`/`GEMINI.md`/`GOBERNANZA.md` en
  `.claude/PRPs/PRP-004-fase7-cdc*`, sin firmar; la memoria del proyecto ya se aplicó aparte).
  La Fase 6 sigue bloqueada por la duda 2 (lo ya público en hermes-os-a2a).
- Otras sesiones trabajan en el mismo repo (worktrees en `.claude/worktrees/`): no cambiar de rama
  en el directorio principal si eso mueve archivos; mergear por la API de GitHub.

**Why:** el laboratorio decide cada gate por separado (fatiga de aprobación, C3/O3).
**How to apply:** antes de tocar el ERP de producción, lee con `erp_lector`; no escribir sin el sí.
Relacionado: [template-es-para-herramientas-reusables](../project/herramientas-empaquetadas.md), [diff-antes-de-aprobar-un-cdc](../feedback/firmar-un-cdc.md).
