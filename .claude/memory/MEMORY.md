# Memoria del Proyecto — Indice

> Se importa en cada sesión: una línea por nota, con de qué trata o la regla que no espera; fechas, PR y estado van en la nota. Lo cerrado, en `MEMORY-archivo.md`.

## feedback/ — Cómo trabajar aquí
- [Firmar un CDC](feedback/firmar-un-cdc.md) — firmar es fusionar, y fusiona el laboratorio; diff antes del sí; la capa B no la corro yo, su sujeto fuera de `~/code`.
- [Casos-trampa](feedback/casos-trampa-fuera-de-la-memoria.md) — esta memoria entra en la capa B fría: ningún caso aquí.
- [Decir «el laboratorio»](feedback/decir-laboratorio.md) — así se nombra a quien decide.
- [Secretos sin chat](feedback/pasar-secretos-sin-chat.md) — `read -rsp` en terminal aparte; nunca en chat ni memoria.
- [Sin preguntar](feedback/sin-preguntar.md) — lo reversible en mi rama y [push y PR](feedback/push-y-pr-van-con-bang.md) si sigue abierto; fusión, firma, capa B e irreversibles, no.
- [Sin muletillas](feedback/sin-muletillas.md) — unslop en español; léela antes de publicar PR, bitácora o informe.
- [Validate completo antes del PR](feedback/validate-completo-antes-del-pr.md) — tras el commit; [en worktree](feedback/validate-en-worktree.md): `npm ci` y `taskset` en un bloque libre.
- [Rama nueva en worktree](feedback/rama-nueva-en-worktree.md) — si otra sesión escribe en el árbol, ni switch ni stash.
- [Comprimir sobre main movido](feedback/comprimir-sobre-main-movido.md) — `diff --name-only origin/main HEAD` solo lista lo tuyo antes de subir.
- [Una prueba no importa lo que vigila](feedback/prueba-que-importa-lo-que-vigila.md) — el camino de los consumidores, y contraprueba.

## project/ — Iniciativas y decisiones
- [Gobernanza agéntica](project/gobernanza-agentica.md) — los 7 controles (C1-C7) y la capa B en frío.
- [Eficiencia de tokens](project/eficiencia-tokens.md) — 4 sensores en el gate; `AGENTS.md` solo obliga.
- [Protocolo de specs](project/protocolo-de-specs.md) — `/spec-generator`; C4 en la spec, C3 en el plan.
- [El template, monorepo público (C5)](project/herramientas-empaquetadas.md) — apps y herramientas; `docs/CREAR-UNA-HERRAMIENTA.md`.
- [El ERP vive en erp/](project/erp-en-el-monorepo.md) — excepción a `tools/`; marca blanca y `erp_lector`.
- [Imprenta de CLIs](project/imprenta-de-clis.md) — MCP frente a CLI; `actualiza:imprenta`; binario y skills van juntos.
- [Extractor documental](project/extractor-documental.md) — spec 010: corpus real, A2A y la cola de OCR en GPU AMD (`ocr-gpu-rocm`).
- [Turno 25](project/turno25-marca-y-banco.md) — marca, banco de motores y turno25.com.
- [Plataforma t25](project/plataforma-t25.md) — workspaces en D1 y el entregable con su prototipo; nada sale de loopback.
- [Primer cliente](project/laboratorio-primer-cliente.md) — spec 020: el laboratorio, su propio primer cliente; ningún dato real antes de la fase 14.
- [Rutas públicas al desplegar](project/rutas-publicas-al-desplegar.md) — faltan rutas locales y registro.
- [Oráculo Empresarial](project/oraculo-empresarial.md) — zip para la empresa (`empaqueta:oraculo`), respaldo y `conectar`; no abre `reportes/`; MCP = CDC.
- [Growth NOVA](project/growth-nova.md) — anuncios de Meta; AISIA y anexos firmados; qué falta antes de una clínica.
- [Glosario de Meta](project/glosario-meta.md) — fórmulas de Meta con su cita; L9 en todo el repo.
- [WhatsApp](project/ventas-whatsapp.md) — modo agencia en `main`; custodio (P-02) probado con el número de prueba; revisión de Meta enviada; sin token real.
- [Servicio del grafo](project/servicio-del-grafo.md) — `grafo/` y las verticales de Hermes por MCP, con v1.0.8 y herramientas mínimas.
- [Descubrimiento](project/descubrimiento.md) — PRP-023 aprobado; fase 1 en su worktree; falta validate, navegador y firmar el CDC.

## reference/ — Dónde están las cosas
- [Entorno de esta máquina](reference/entorno-git-y-red.md) — `gh` como lisagomez, sin sudo, GPU AMD con ROCm solo en la distro `ubuntu-gpu`, el 3000 ocupado, `/tmp` en RAM.
- [Supabase MCP](reference/supabase-mcp.md) — solo lectura; qué proyecto es cuál; token por verificar.
- [CI de GitHub](reference/ci-github-no-bloquea.md) — `veredicto` en rojo bloquea la fusión; `gh pr checks` sin `--json` (gh 2.46); PR apilado: base `main`.
- [Reloj de pruebas en PGlite](reference/reloj-de-pruebas-en-pglite.md) — desplazar `Date.now` mueve la base y el código.

## Archivo
- [Lo cerrado](MEMORY-archivo.md) — Soporte SAP, dictado y voz, Hermes, Ágora, landings, trayectorias…: ábrelo si el tema no está arriba.
