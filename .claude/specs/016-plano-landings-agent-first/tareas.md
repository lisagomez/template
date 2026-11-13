# Tareas 016 — Plano: landings y su video, agent-first

> Orden por fases del PRP-015. Cada tarea cierra con evidencia pegada en la sesión, no con una promesa, y cada fase con
> `npm run validate` completo. Todo se construye y se prueba con clientes **sintéticos** y Turno 25 en el laboratorio.
> Ninguna persona real de un cliente entra antes del gate humano de apertura.

## Fase 0 — Spec, plan y tareas

- [x] **TAR-1 · Spec aprobada** por el laboratorio el 2026-11-11, con ocho dudas abiertas. Licencia de HyperFrames
      verificada el mismo día (Apache-2.0).
- [x] **TAR-2 · PRP-015, plan y tareas aprobados** por el laboratorio el 2026-11-12.

## Fase 1 — Sesión, roles con efecto y revisión guardada

- [x] **TAR-3 · Contrato del producto**: las filas de respaldo de `lp_permiso`, `lp_laboratorio` y `lp_revision` en el
      §4 de `BUSINESS_LOGIC.md`, antes de la migración.
- [x] **TAR-4 · Migración** con RLS, permisos `aprueba`, `publica` y `ve_contactos`, y la columna `agente` de
      `lp_version`. Prueba: dos clientes en PGlite actuando como cada rol, con siembras en rojo.
- [x] **TAR-5 · Sesión en `/landing-pages`** (proxy y `conSesion`) y el almacén de Supabase en la app. Lo ajeno da 404.
- [x] **TAR-6 · Revisión guardada**: el veredicto con su versión y su huella; la galería reiniciada lo conserva.

> Fase 1 cerrada el 2026-11-12: `npm run validate` 37/37 en verde (2 894 pruebas). En vivo, sin sesión: las pantallas de
> landings mandan a iniciar sesión (307) y su API responde 401. Lo que falta ver con una cuenta real (entrar, quedarse
> como laboratorio, dar permisos) lo prueba el laboratorio.

## Fase 2 — Historial, comparación y comentarios

- [x] **TAR-7 · Historial y comparar** con `compara`; volver sin borrar intermedias; conflicto de autores (LP409) que
      pide revisar los cambios del primero.
- [x] **TAR-8 · Comentarios por sección** (`lp_comentario`): los ven el laboratorio y el cliente; solo una persona cierra.

> Fase 2 cerrada el 2026-11-12: `npm run validate` 37/37 en verde (2 901 pruebas). Dos personas y un agente probados en la
> galería con un servidor HTTP de verdad; el recorrido con dos cuentas reales en el navegador lo hace el laboratorio.

## Fase 3 — Marca completa y lo prohibido (CDC)

- [x] **TAR-9 · Escala de espacios en la marca** y colores para texto filtrados por contraste 4,5:1.
- [x] **TAR-10 · Chequeo `lo_prohibido`** con sus siembras, y su propuesta de CDC con el diff y la capa A.
- [x] **TAR-11 · Firma del CDC** por el laboratorio el 2026-11-12 (lisagomez, capa A basta).

## Fase 4 — Agent-first, del brief al borrador revisado

- [x] **TAR-12 · Brief estructurado** (Zod) → pedido y contexto del trío; sin marca no se genera y se dice qué falta.
- [x] **TAR-13 · Corrección, autoría y topes por cliente**: escala tras el máximo de intentos; persona o agente en cada
      versión; tope cortado a mitad deja un borrador incompleto.
- [x] **TAR-14 · Siembra de datos de visitantes**: un marcador en `lp_contacto` no aparece en ninguna llamada al modelo.
- [x] **TAR-15 · AISIA** del flujo agent-first sobre el formulario, redactada y firmada por el laboratorio el
      2026-11-12 (`docs/goals/plano-aisia-agent-first.md`, decisión «Mitigar»).

## Fase 5 — Imágenes propias

- [x] **TAR-16 · Subida por cliente**: firma del archivo, sin metadatos de ubicación ni de cámara, variantes por peso.
      Con la declaración de quien sale en la foto (RF-70, decidida el 2026-11-12).
- [x] **TAR-17 · Texto alternativo propuesto** desde la sección, POR CONFIRMAR hasta que una persona lo acepte.
- [x] **TAR-18 · Render con imágenes del cliente** y el Supervisor real en Chromium (20 de 20 páginas, 2026-11-12).
- [x] **TAR-19 · C3 de la subida**, redactado y firmado por el laboratorio el 2026-11-12 (`docs/goals/plano-c3-subida.md`),
      con tres decisiones a construir antes de que suba fotos una persona de un cliente real.

## Fase 6 — Render local con HyperFrames

- [x] **TAR-20 · `tools/plano-video`** con `hyperframes` exacto (procedencia verificada), navegador por huella,
      telemetría apagada y render sin red. Prueba: un intento de salir falla a la vista.
- [x] **TAR-21 · 9:16 y 16:9, marca de borrador, hoja de cuadros y logo como archivo.** A lo más 30 s y sin sonido
      (RF-71, RF-72, decididos el 2026-11-13): la revisión rechaza audio y un video que sale con sonido no se entrega.
- [x] **TAR-22 · Determinismo**: dos renders de la misma composición, misma huella por cuadro. Falla con motivo.
- [x] **TAR-23 · C3 del render local**, redactado el 2026-11-12 y firmado por el laboratorio el 2026-11-13
      (`docs/goals/plano-c3-render.md`): solo `render` de HyperFrames y 180 s por video, ya en el código; un espacio de
      archivos propio para el render, antes de composiciones de un cliente real.

## Fase 7 — Agente de video y su Supervisor (CDC)

- [ ] **TAR-24 · Contrato de la composición** y su validador antes de rendir. El contrato y su compilación entraron
      adelantados en la fase 6 (`tools/plano-video/src/composicion.ts`, `compila.ts`); falta el validador de las reglas de video.
- [ ] **TAR-25 · Agente de video**: tratamiento (idea, motivo, ideas descartadas) y composición; «otra idea» conserva
      la anterior.
- [ ] **TAR-26 · Supervisor de video**: destellos, texto quieto, lo prohibido, logo, solo textos de la versión, zona
      segura. Detector calibrado con clips sintéticos. Sin sonido (RF-72): la sincronía de RF-56 no entra en esta versión.
- [ ] **TAR-27 · Aprobar el borrador** rinde el final sin marca y lo compara cuadro por cuadro; POR CONFIRMAR bloquea;
      cambio de versión deja el video desactualizado.
- [ ] **TAR-28 · Propuesta de CDC** del agente, su clase de ruteo y las reglas de video, y su firma.

## Fase 8 — Agentes por MCP y por CLI

- [ ] **TAR-29 · Credenciales de agente** por cliente, revocables, guardadas como huella; rol `lp_agente` sin contactos.
- [ ] **TAR-30 · Servidor MCP y CLI `plano`** sobre las mismas rutas; lo prohibido se rechaza y queda en la bitácora.
- [ ] **TAR-31 · C3 de la entrada de agentes y CDC de la superficie MCP**, firmados.

## Fase 9 — Publicación probada en el laboratorio

- [ ] **TAR-32 · Prueba del laboratorio por huella** y publicar exigiéndola, con el permiso `publica`.

## Fase 10 — Validación final

- [ ] **TAR-33 · Recorrido de punta a punta** en Playwright, por pantalla y por MCP y CLI; `npm run validate` en verde.
- [ ] **TAR-34 · Los 10 minutos**, medidos por el laboratorio con una persona sin conocimientos técnicos.
