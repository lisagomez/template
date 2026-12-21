# Memoria del Proyecto — Indice

> Se importa en cada sesión: **una línea por memoria**; el detalle, en su archivo. Lo cerrado, en `MEMORY-archivo.md`.

## user/ — Sobre el usuario/equipo
(vacio)

## feedback/ — Cómo trabajar aquí
- [Firmar un CDC](feedback/firmar-un-cdc.md) — la firma es del laboratorio; diff antes del sí; la capa B no la corro yo y su sujeto va fuera de `~/code`.
- [Casos-trampa](feedback/casos-trampa-fuera-de-la-memoria.md) — esta memoria entra en la capa B fría: ningún caso aquí.
- [Decir «el laboratorio»](feedback/decir-laboratorio.md) — así se nombra a quien decide.
- [Secretos sin chat](feedback/pasar-secretos-sin-chat.md) — `read -rsp` en terminal aparte; nunca en chat ni memoria.
- [Push y PR con `!`](feedback/push-y-pr-van-con-bang.md) — auto mode los niega; `!` corto o script en `~/`.
- [Validate completo antes del PR](feedback/validate-completo-antes-del-pr.md) — tras el commit; [en worktree](feedback/validate-en-worktree.md): `npm ci` y `taskset`.
- [Rama nueva en worktree](feedback/rama-nueva-en-worktree.md) — si otra sesión escribe en el árbol, ni switch ni stash.
- [Una prueba no importa lo que vigila](feedback/prueba-que-importa-lo-que-vigila.md) — el camino de los consumidores, y contraprueba.

## project/ — Iniciativas y decisiones
- [Gobernanza agéntica](project/gobernanza-agentica.md) — 7 controles firmados el 2026-08-23; capa B en frío.
- [Eficiencia de tokens](project/eficiencia-tokens.md) — 4 sensores en el gate; `AGENTS.md` solo obliga.
- [Protocolo de specs](project/protocolo-de-specs.md) — `/spec-generator`; C4 en la spec, C3 en el plan.
- [El template, monorepo privado](project/herramientas-empaquetadas.md) — apps y herramientas; `docs/CREAR-UNA-HERRAMIENTA.md`.
- [El ERP vive en erp/](project/erp-en-el-monorepo.md) — excepción a `tools/`; marca blanca y `erp_lector`.
- [Imprenta de CLIs](project/imprenta-de-clis.md) — MCP 20363 tok/sesión; `actualiza:imprenta`; binario y skills van juntos.
- [Extractor documental](project/extractor-documental.md) — spec 010; A2A sin publicar; falta corpus real; cola en GPU AMD medida (`ocr-gpu-rocm`).
- [Trayectorias](project/trayectorias.md) — spec 011; una tanda ~20 USD; errores = total ÷ total.
- [Turno 25](project/turno25-marca-y-banco.md) — marca única y banco de motores; abierto: marca v1.1.
- [turno25.com](project/landing-turno25-com.md) — en vivo en la 3.ª cuenta de Cloudflare, código fuera del repo; aviso v1.2 revisado; PRP-027 (CRM) pendiente.
- [Plataforma t25](project/plataforma-t25.md) — 0.8.0, workspaces en D1; goal 1 del entregable hecho (15/12), sin PR ni validate final; loopback.
- [Primer cliente](project/laboratorio-primer-cliente.md) — spec 020 (#398), solo documentos; sigue la fase 0.
- [Editor de landings](project/editor-de-landings.md) — PRP-014 en main (#300), Plano (PRP-015) por el #305; los pendientes son del laboratorio.
- [Rutas públicas al desplegar](project/rutas-publicas-al-desplegar.md) — faltan rutas locales y registro.
- [Oráculo Empresarial](project/oraculo-empresarial.md) — 1.5.0: zip autocontenido (`empaqueta:oraculo`), respaldo N0, `conectar`; no abre `reportes/`; MCP = CDC.
- [Growth NOVA](project/growth-nova.md) — anuncios de Meta; AISIA de datos reales, anexos A (Meta) y B (clínica) y CDC del catálogo, firmados (13/12); faltan contrato y acuerdo; Turno 25, pendiente.
- [Glosario de Meta](project/glosario-meta.md) — 449 fórmulas citadas; 3 CDC firmados (13/12): padrón, `AGENTS.md` y L9 en todo el repo; abierta: la tarjeta de tarifas.
- [Servicio del grafo](project/servicio-del-grafo.md) — en `main` (#448), CI al día (#451), incidente cerrado; falta medir con modelo real.
- [Descubrimiento](project/descubrimiento.md) — PRP-023 aprobado; fase 1 en la rama `descubrimiento/app` (worktree); falta validate, navegador y firmar el CDC.

## reference/ — Dónde están las cosas
- [Entorno de esta máquina](reference/entorno-git-y-red.md) — `gh` como lisagomez, sin sudo, GPU AMD con ROCm solo en la distro `ubuntu-gpu`, el 3000 ocupado, `/tmp` en RAM.
- [Supabase MCP](reference/supabase-mcp.md) — solo lectura; qué proyecto es cuál; token por verificar.
- [CI de GitHub](reference/ci-github-no-bloquea.md) — informa, no bloquea: mira `gh pr checks`, SIN `--json` (gh 2.46: espera con `gh run list`); sin pasos: `gh run view`; PR apilado: base `main`.
- [Reloj de pruebas en PGlite](reference/reloj-de-pruebas-en-pglite.md) — desplazar `Date.now` mueve la base y el código.
- [Hablar por voz](reference/hablar-y-escuchar-por-voz.md) — `/dictado` y `npm run en-vivo`.
- [/update-sf](reference/update-sf-upstream-congelado.md) — upstream congelado; lo local es superconjunto.
- [Origen de la gobernanza](reference/material-origen-gobernanza.md) — los 9 docs de Hermes OS: qué se conservó.

## Archivo
- [Goals cerrados](MEMORY-archivo.md) — 27 notas (Soporte SAP, dictado, Hermes, Ágora, clínica…): ábrelo al retomar uno.
