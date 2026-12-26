# Tareas 025 — Calendario: el motor de agenda «un espejo, una pluma», con disponibilidad y reserva

> Spec retroactiva: lo cerrado se cerró en el goal `docs/goals/calendario.md` (2026-10-15), antes de escribirla.
> Una casilla marcada apunta a evidencia que se vio al redactar: un archivo, una prueba de la corrida del
> 2026-12-25 (79/79 contra el `dist` construido) o un commit. Las que solo constan en la nota de memoria
> `.claude/memory/project/calendario.md` lo dicen. Lo abierto son las fases aparte del goal y las dudas de la spec.

## Cerradas

- [x] **TAR-1 · Tiempo y recurrencias.** Hecho cuando: las series se expanden en hora local, cruzan el cambio de
      horario y lo no soportado se rechaza tipado. → `src/tiempo.ts`, `src/recurrencia.ts`, `src/instancias.ts`;
      `pruebas/recurrencias.ts`, 12 en verde. (RF-22 a RF-24, RF-27)
- [x] **TAR-2 · La pluma.** Hecho cuando: idempotencia por clave, 409 sin duplicar, intención previa, reparación
      del espejo, conflicto por versión, 429, credencial, gate de notificación, tres alcances y compensación tienen
      prueba en verde. → `src/pluma.ts`; `pruebas/pluma.ts`, 15 en verde. (RF-9 a RF-21, RF-25, RF-26, RF-28 a RF-31)
- [x] **TAR-3 · Sincronización, salud y lector.** Hecho cuando: incremental, paginada, 410, listado incompleto,
      credencial caducada, cierre de pendientes y salud fresca o rancia pasan. → `src/sincroniza.ts`,
      `src/salud.ts`, `src/espejo.ts`; `pruebas/sincronizacion.ts`, 8 en verde. (RF-1 a RF-8, RF-32 a RF-37)
- [x] **TAR-4 · Disponibilidad y reservas.** Hecho cuando: huecos con márgenes, aviso, horizonte, tope y
      bloqueos; `sin-hueco` tipado; 25 simultáneas → 1; caducidad; confirmación sin datos personales y que
      vuelve a mirar el espejo; zona de quien reserva. → `src/disponibilidad.ts`, `src/reserva.ts`;
      `pruebas/reservas.ts`, 13 en verde; `762ce4c`. (RF-38 a RF-52)
- [x] **TAR-5 · Actividad programada y vistas.** Hecho cuando: cron con pasos, rangos, nombres, alias y cambio de
      horario; pausados ocultos; un cron inválido no tumba a los demás; vistas y columnas. → `src/actividad.ts`,
      `src/vista.ts`; `pruebas/actividad-y-vista.ts`, 7 en verde. (RF-55 a RF-59)
- [x] **TAR-6 · Simulador de Google.** Hecho cuando: las pruebas de pluma y sincronización corren contra él con
      versiones, 409, 410, páginas, 429, red, `invalid_grant` y registro de notificaciones. →
      `src/simulador/index.ts`. (RF-72)
- [x] **TAR-7 · Adaptador `gog`, no medido.** Hecho cuando: con un `gog` falso, traduce eventos completos, manda
      `--send-updates none` por defecto, mapea errores (ENOENT incluido), marca incompleto el listado en el tope y
      exige `GOG_KEYRING_PASSWORD` sin imprimirla. → `src/gog/index.ts`, `src/gog/proceso.ts`; las 6 pruebas `gog`
      de `pruebas/gog-y-cli.ts`. (RF-53, RF-54, RF-71, RF-73 a RF-75)
- [x] **TAR-8 · Almacén Supabase y migración, sin aplicar.** Hecho cuando: en PGlite con roles reales, la
      migración es idempotente, sin `USING (true)`, el caso malo de RLS falla, `anon` no ejecuta nada y 12 reservas
      simultáneas dan 1. → `src/almacenes/supabase.ts`, `migraciones/0001_calendario.sql`; `pruebas/supabase.ts`,
      6 en verde. (RF-76 a RF-80)
- [x] **TAR-9 · Núcleo puro y subpaths.** Hecho cuando: una prueba lee los imports y el núcleo solo depende de
      `zod`, con los adaptadores fuera. → `pruebas/nucleo-puro.ts`, 2 en verde; `package.json` (`exports`). (RF-81)
- [x] **TAR-10 · Interfaz React.** Hecho cuando: el recorrido del laboratorio pasa por la semana con la salud,
      el editor con alcance, el selector de huecos, la capa de actividad con la lente «solo actividad» y la
      credencial caducada, y las vistas tienen prueba pura. → `src/react/*`; `scripts/calendario/recorrido.ts`,
      5/5 (mensaje de `969554b`); `b8b67f7`; `pruebas/actividad-y-vista.ts`. El arrastre queda en TAR-27.
      (RF-59, RF-61 a RF-64)
- [x] **TAR-11 · CLI para agentes.** Hecho cuando: dry-run por defecto, gate de notificación con salida 2,
      validación de opciones y planes por el camino de la escritura tienen prueba. → `src/cli/index.ts`; las 8
      pruebas `CLI` de `pruebas/gog-y-cli.ts`; `b8ca0e8`, `2774503`, `6d0c76b`, `70fc1c5`. (RF-65 a RF-70)
- [x] **TAR-12 · Laboratorio y consumidor que agenda.** Hecho cuando: `/laboratorio-calendario` corre sobre el
      simulador y el recorrido de cinco pasos sale 5/5 con sus capturas. → `src/features/laboratorio-calendario/`,
      `scripts/calendario/recorrido.ts`; nueve capturas en `evidencia.manifest.json` (fuera del árbol desde
      `7a93836`).
- [x] **TAR-13 · README product first y licencia.** Hecho cuando: el README dice qué hace y qué no, casos de uso e
      infraestructura, y `LICENSE-FUENTE` viaja en el paquete. → `tools/calendario/README.md`,
      `tools/calendario/LICENSE-FUENTE`, `files` de `package.json`. (RF-82)
- [x] **TAR-14 · Inventario.** Hecho cuando: los dos activos están en el inventario y la herramienta tiene su fila
      en el índice. → `TPL-calendario` y `TPL-feature-laboratorio-calendario` en `inventario/activos.json`;
      fila en el §2 de `BUSINESS_LOGIC.md`.
- [x] **TAR-15 · Empaquetado y gate completo.** Hecho cuando: `npm run empaqueta calendario` y `npm run validate`
      salen en verde tras el último commit. → Solo en la nota de memoria: empaqueta verde (también con React 19) y
      validate 32/32 tras `70fc1c5`. No se re-corrieron al redactar esta spec.
- [x] **TAR-16 · Merge.** Hecho cuando: la rama está en `main`. → `26d944d`, merge del #267 (2026-10-15).

## Abiertas

- [ ] **TAR-17 · Aprobar esta spec.** Hecho cuando: el laboratorio la aprueba y la cabecera cambia de estado.
- [ ] **TAR-18 · Prueba en vivo con Google.** Hecho cuando: con `gog` instalado y una cuenta de **prueba** que
      autentica el laboratorio, se crea, mueve y borra un evento real sin invitados, y `ProveedorGog` pasa a
      `medido = true` con la fecha en el README.
- [ ] **TAR-19 · Aplicar la migración.** Hecho cuando: quien opera el proyecto Supabase la aplica (gate humano) y
      los casos de `pruebas/supabase.ts` se repiten contra ese proyecto.
- [ ] **TAR-20 · Conectar WhatsApp y voz.** Hecho cuando: cada canal tiene su C3 y su AISIA firmados antes de
      escribir en la agenda.
- [ ] **TAR-21 · Reemplazar el módulo en business-os.** Hecho cuando: business-os consume el paquete con la
      versión exacta.
- [ ] **TAR-22 · Publicar el paquete.** Hecho cuando: el laboratorio lo publica (gate humano).
- [ ] **TAR-23 · Registro del goal.** Hecho cuando: el reporte de decisiones, el «cómo podría estar mal» y el
      post-mortem que pedía el goal están en el repo, o el laboratorio da por bueno el README y la nota de memoria.
- [ ] **TAR-24 · Dudas de la interfaz y del simulador.** Hecho cuando: el laboratorio decide si el selector de
      calendarios y el filtro de actividad entran al paquete y si hace falta un 403 propio en el simulador y en
      `gog`.
- [ ] **TAR-25 · Dudas de la base y del consumo.** Hecho cuando: el laboratorio decide si la migración necesita
      política por tenant antes de aplicarse y si el pin exacto rige para los consumidores dentro del monorepo.
- [ ] **TAR-26 · Medir lo que falta.** Hecho cuando: el límite de 50 líneas por función está medido y la
      excepción de identificadores en español está aceptada o registrada como deuda.
- [ ] **TAR-27 · Probar el arrastre.** Hecho cuando: una prueba o un paso del recorrido mueve un evento
      arrastrándolo y lo estira, y comprueba que la interfaz avisa al consumidor sin escribir. Hoy solo existe el
      código (`src/react/rejilla.tsx`, modos `mover` y `estirar`). (RF-60)
