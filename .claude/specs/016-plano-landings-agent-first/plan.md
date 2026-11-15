# Plan 016 — Plano: landings y su video, agent-first

> **El plan es el PRP-015** (`.claude/PRPs/PRP-015-plano-landings-agent-first.md`): contexto medido, decisiones,
> modelo de datos, gobernanza (C1, C3 y C4) y las diez fases. Aquí queda solo el mapa de módulos y requisitos, para que
> `verifica:specs` y quien revise vean de un vistazo qué cubre cada pieza.
>
> Diagnóstico de forma: **LOOP por fases**, un solo ejecutor con el bucle agéntico. El grafo no aporta: cada fase usa lo
> que deja la anterior (sesión → historial → marca → agente → imágenes → render → agente de video → MCP → publicación).
>
> **Estado: aprobado** por el laboratorio el 2026-11-12, junto con el PRP-015 y las tareas.

## Módulos y requisitos que cubren

| Módulo | Dónde | RF | Fase |
|---|---|---|---|
| Sesión, permisos con efecto, aislamiento y revisión guardada | `src/proxy.ts`, `src/features/landing-pages/services/servidor/`, almacén Supabase, migración `lp_permiso`, `lp_laboratorio`, `lp_revision` | RF-1 a RF-6, RF-24, RF-67 | 1 |
| Historial, comparar, volver, conflicto de autores y comentarios | `components/plano/`, `editor/versiones.ts` (`compara`, `vuelveA`), migración `lp_comentario` | RF-21, RF-22, RF-25 a RF-28 | 2 |
| Marca: espacios, contraste que filtra lo ofrecido, lo prohibido (CDC) | `src/contratos.ts`, `src/marca.ts`, chequeo `lo_prohibido` | RF-29 a RF-33 | 3 |
| Brief → borrador revisado, corrección, autoría, topes por cliente, reescritura como borrador | `src/plano/brief.ts`, trío, `LibroDeGasto`, migración `lp_brief` | RF-7 a RF-15, RF-17 a RF-20, RF-23, RF-34 a RF-36, RF-66 | 4 |
| Imágenes propias por cliente | `src/imagenes/`, render con imágenes, migración `lp_imagen` | RF-19, RF-37 a RF-41, RF-70 | 5 |
| Render local con HyperFrames, aislado | `tools/plano-video/src/render.ts`, `composicion.ts` | RF-43, RF-44, RF-46, RF-49, RF-52, RF-53, RF-55, RF-71, RF-72 | 6 |
| De un encargo a un video: las estaciones locales y su Supervisor (CDC) | `tools/plano-video/src/estaciones/`, `revision/`, `reglas/video.json`, voz local y su verificación, agente en la galería, migración `lp_video` | RF-14, RF-16, RF-33, RF-42, RF-45, RF-47, RF-48, RF-50, RF-51, RF-54, RF-56, RF-57, RF-72 a RF-78, RF-84, RF-85 | 7 |
| Servicios externos por cliente: voz de ElevenLabs, avatar de HeyGen, láminas generadas (C4 y AISIA) | `tools/plano-video/src/externos/` y el proceso de medios, permiso por cliente y servicio, recursos por huella | RF-79 a RF-83, RF-86 a RF-89 | 7b |
| MCP y CLI con credencial por cliente, revocación y bitácora | `tools/plano-mcp/`, rol `lp_agente`, `lp_agente_api`, migraciones `lp_credencial_agente`, `lp_bitacora_agente` | RF-14 a RF-16, RF-58 a RF-63, RF-65 | 8 |
| Publicación probada en el laboratorio | `src/publicacion/reglas.ts`, migración `lp_prueba_laboratorio` | RF-5, RF-23, RF-64, RF-68, RF-69 | 9 |

## Lo que firma el laboratorio, y cuándo

| Fase | Firma |
|---|---|
| 3 | CDC del chequeo `lo_prohibido` |
| 4 | AISIA del flujo agent-first sobre el formulario |
| 5 | C3 de la subida de imágenes |
| 6 | C3 del render local |
| 7 | CDC del agente de video y de las estaciones (quien reparte, hechos, guion, crítico fresco), sus clases de ruteo y las reglas de video (y del modo «libertad total», si se pide); revisión del C3 del render con la voz |
| 7b | Salida del perímetro (C4) de ElevenLabs, HeyGen y el generador de imágenes de OpenAI, AISIA de los medios sintéticos y CDC de lo que se les manda, antes de encender cada uno |
| 8 | C3 de la entrada de agentes y CDC de la superficie MCP |
| — | Abrir Plano a personas reales de un cliente: gate humano aparte (servidor, base con las migraciones, firmas en su lugar) |
