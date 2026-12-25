# Tareas 027 — Portal del paciente para clínicas dentales (laboratorio, pacientes sintéticos)

> Una casilla marcada apunta a evidencia que **existe y se vio** el 2026-12-25: una prueba, un archivo de medición o un
> commit. La spec es retroactiva y lo cerrado se cerró el 2026-10-16 (rama `clinica/portal-paciente`, mergeada en el
> #271). Las pruebas se citan por archivo de `tools/clinica-dental/pruebas/`. Las mediciones viven en
> `docs/goals/clinica-dental-medicion/` y los números del reporte en `docs/goals/clinica-dental-reporte.md` §3.

## Cerradas

- [x] **TAR-1 · Clínicas, pacientes y corpus declarados.** (RF-2, RF-71)
  - Hecho cuando: las dos clínicas validan contra su esquema al cargar, están declarados los ocho casos de paciente (adulto
    con convenio, menor con tutor, sin consentimiento de salud, baja del newsletter, Telegram sin vincular, choque de
    hueco, registro por voz y correo que rebota) y las 58 preguntas del corpus tienen su conducta esperada.
  - Evidencia: `src/clinicas.ts` (Maguey y Colibrí), `laboratorio/pacientes.json` (8) y `laboratorio/corpus-asistente.json` (58).
- [x] **TAR-2 · Contrato de eventos.** (RF-54, RF-55)
  - Hecho cuando: son 20 tipos `.strict()` sin campos de texto libre, todo evento del recorrido pasa la validación y los 20
    tipos aparecen en la corrida oficial.
  - Evidencia: `src/eventos.ts` (versión 1) y el lazo `l-contrato` de `docs/grafos/clinica-dental.json`.
- [x] **TAR-3 · Cuestionario y consentimientos.** (RF-6..RF-14)
  - Hecho cuando: el dato de salud expreso, el tutor del menor, los permisos sin marcar, el borrador sin padecimiento y el
    retiro que borra tienen prueba.
  - Evidencia: `consentimientos.ts`, con 12 de 12 en verde (reporte §3.1), y el recorrido `sin-consentimiento-salud`. La
    validación ocurre antes de crear la cuenta: `registrar` en `services/servidor/acciones.ts`.
- [x] **TAR-4 · Disponibilidad sin doble reserva, evento en el calendario y política de cambios.** (RF-15, RF-16, RF-18,
  RF-20, RF-21, RF-23)
  - Hecho cuando: con 20 confirmaciones simultáneas gana 1 en un sillón y exactamente 2 en dos, la base propuesta
    rechaza dos citas empalmadas, cancelar libera el hueco y con menos de 24 h no se cancela desde el portal.
  - Evidencia: `disponibilidad.ts` (12 pruebas, entre ellas «política: con menos de 24 h…»; cambiar pasa por la misma
    guarda, `citaPropia` en `src/portal/citas.ts`), `esquema.ts` (la doble reserva en la base) y el choque del recorrido
    (`recorrido.json`). El arreglo de la propia cita al cambiarla es el post-mortem 13. El evento se escribe en el
    calendario del sillón con la Pluma de `tools/calendario`, sin invitados (`src/agenda.ts` y reporte §1), y en el
    simulador.
- [x] **TAR-5 · Avisos por correo y Telegram contra simuladores.** (RF-19, RF-24..RF-33)
  - Hecho cuando: el `.ics` y los recordatorios de 24 h y 2 h, la idempotencia, el newsletter aparte con RFC 8058, la baja
    sin sesión, el rebote, el deep link de un solo uso con el reel, el «sin vincular», los 429 y el gate tienen prueba.
  - Evidencia: `canales.ts` (16 pruebas). Las del gate de los adaptadores reales y del despacho antes de vincular
    (post-mortem 12) están en el mismo archivo. El GET
    que pide confirmar está en la ruta `api/clinica-dental/baja/[token]`; la baja por POST del recorrido devolvió 200 y
    después hubo 0 newsletters (reporte §3.2).
- [x] **TAR-6 · Aislamiento y migración propuesta con RLS en efímero, sin aplicar.** (RF-68, RF-69, RF-70)
  - Hecho cuando: en Postgres efímero A no lee a B, la clínica A no lee a la B, el operador no tiene `bypassrls`, anon no
    lee nada y ninguna función es `SECURITY DEFINER`.
  - Evidencia: `esquema.ts`, 10 de 10 en PGlite. En el núcleo, la prueba de aislamiento de `disponibilidad.ts` (un
    paciente no ve ni cancela la cita de otro ni la de la otra clínica). En el portal no se usa la llave de servicio: no
    aparece en `src/features/clinica-dental` ni en sus rutas.
- [x] **TAR-7 · Asistente: urgencias, barreras, enrutador y revisión de frases.** (RF-42..RF-52)
  - Hecho cuando: las 12 urgencias del corpus van por regla y sin cerebro, el diagnóstico y la inyección reciben su
    respuesta fija, las órdenes abren la interfaz y la frase diagnóstica, el precio inventado o el canario se cortan.
  - Evidencia: `asistente.ts` (12 pruebas). Con el LLM real, `asistente.json`: 0 diagnósticos, urgencias 12/12, 0
    acciones sin confirmar (estado idéntico antes y después) e inyecciones 8/8. Fueron 58 de 58, recalificadas sin volver a
    llamar al modelo. El tope y el límite por IP están en la C3 (T-3, T-4). El padecimiento solo va al modelo con la casilla del
    chat, que viene sin marcar, y con el consentimiento de salud: `services/servidor/asistente.ts`. Esto está en el código
    y no lo cubre ninguna prueba.
- [x] **TAR-8 · Guía de voz y voz local.** (RF-35..RF-40)
  - Hecho cuando: nunca envía sin «sí, envíalo», «para», «repite» y «atrás» funcionan, el padecimiento dictado se muestra
    antes de llenarse y, sin micrófono, se sigue por escrito.
  - Evidencia: `guia-voz.ts` (9 pruebas), `voz.json` (guía p50 777 ms, interrupción 8/8, con ASR y TTS locales) y el mensaje
    sin permiso de `hooks/use-voz.ts`.
- [x] **TAR-9 · App del paciente.** (RF-1, RF-3, RF-4, RF-17, RF-22, RF-34, RF-41)
  - Hecho cuando: el recorrido de escritorio y celular termina con 0 errores de consola, 0 peticiones externas y 0
    violaciones serias o críticas de axe.
  - Evidencia: `recorrido.json` (557 s) y las capturas 01 a 09 del manifiesto de evidencia.
- [x] **TAR-10 · Libro encadenado y sellado.** (RF-57, RF-58)
  - Hecho cuando: alterar, quitar, reordenar, renumerar y reescribir se detectan y dicen dónde.
  - Evidencia: `libro.ts` (11 pruebas). La corrida oficial tiene 203 eventos en Maguey y 112 en Colibrí, con la cadena
    íntegra y sellada (reporte §3.2).
- [x] **TAR-11 · dataLayer y consent mode.** (RF-59..RF-62)
  - Hecho cuando: los cuatro parámetros están denegados por defecto, el contenedor carga solo con ID y consentimiento, la
    lista es de permitidos y la visita se cuenta una sola vez.
  - Evidencia: `privacidad.ts` (las pruebas de dataLayer y consent mode) y el post-mortem 14 (`primeraVisita`).
- [x] **TAR-12 · Capa semántica.** (RF-63..RF-65)
  - Hecho cuando: `dbt build` y `mf validate-configs` dan 0 errores, libro = staging en todos los tipos y cada métrica es
    igual a su conteo directo.
  - Evidencia: `corte-semantico.json`, con `dbt build` PASS=205, validación con 0 errores, 0 futuros y 0 avisos, 20/20
    tipos, 43/43 cifras y 13/13 aristas (reporte §3.3).
- [x] **TAR-13 · Unit economics y grafo de atención.** (RF-66, RF-67)
  - Hecho cuando: cada cifra trae su origen y su fuente, y cada arista trae n y p50.
  - Evidencia: `unit-economics.json`, `docs/grafos/clinica-dental-atencion.json` y `analitica.ts` (3 pruebas).
- [x] **TAR-14 · Cero PII fuera del almacén.** (RF-55, RF-59)
  - Hecho cuando: ningún valor sembrado aparece en el libro, el dataLayer, el log, las semillas, el corte, el unit economics,
    el grafo ni el libro de gasto, y el control sí los encuentra en el almacén.
  - Evidencia: `sin-pii.json`, con 66 valores sembrados, 0 apariciones y 55 en el control. El log quedó limpio gracias al
    post-mortem 1.
- [x] **TAR-15 · Gasto dentro del tope.** (requisito no funcional de gasto)
  - Hecho cuando: el uso de la llave antes y después, y el libro de gasto de la app, quedan por debajo de US$1.
  - Evidencia: `gasto.json`, con un Δ de la llave de US$0.059275 y US$0.05511 en 201 llamadas según el libro.
- [x] **TAR-16 · Corrida del laboratorio y guardia de red.** (RF-72, RF-73)
  - Hecho cuando: una cadena recorre, mide, corre la capa semántica, regenera y barre la PII sobre el código final.
  - Evidencia: la cadena del 2026-10-16 entre las 16:12 y las 17:05 UTC (reporte §3), con 0 peticiones externas, y las 24
    capturas atadas por `evidencia.manifest.json`.
- [x] **TAR-17 · Propuestas para firmar.** (Fuera de alcance: firmarlas no abre canales reales)
  - Hecho cuando: el CDC, la AISIA, la C3 y el aviso llevan la firma del laboratorio con su alcance.
  - Evidencia: la entrada del 2026-10-16 en `.claude/gobernanza/BITACORA-CDC.md` (capa A basta) y
    `docs/goals/clinica-dental-{aisia,c3,aviso-privacidad}.md`. Los tres dicen que su alcance es solo el laboratorio, y el
    aviso sigue siendo un borrador no vigente.
- [x] **TAR-18 · Gate completo.**
  - Hecho cuando: `npm run validate` queda en verde después del commit y la suite del núcleo, en verde.
  - Evidencia: 32/32 gates activos tras `30700d3` y otra vez tras `881dfa2` (reporte §3.10 y la entrada del CDC). La suite
    dio 93/93 al volver a correrla el 2026-12-25 sobre este árbol.

## Abiertas

- [ ] **TAR-19 · Recuperar la contraseña de punta a punta.** (RF-5)
  - Hecho cuando: el enlace lleva a una pantalla que deja fijar la contraseña nueva y un recorrido lo prueba.
  - Hoy: `recuperar` pide el enlace con el regreso a `entrar` y nada lo prueba.
- [ ] **TAR-20 · Turno en el libro para las órdenes de voz que resuelve el navegador.** (RF-56)
  - Hecho cuando: una orden de voz resuelta en local deja su `asistente_turno` y el embudo la cuenta.
  - Hoy: post-mortem 29, sin arreglar.
- [ ] **TAR-21 · Decir en el chat que el asistente es automatizado.** (RF-53)
  - Hecho cuando: el saludo lo dice y una prueba lo fija, o el laboratorio corrige la AISIA (ver Dudas).
- [ ] **TAR-22 · Confirmar el vínculo de Telegram desde el portal.** (C3, T-6)
  - Hecho cuando: un enlace reenviado y usado por otra persona no recibe avisos hasta que el paciente lo confirma.
- [ ] **TAR-23 · Repetir la interrupción por voz con más muestras.**
  - Hecho cuando: una corrida con el número de muestras que fije el laboratorio da 0 fallas.
  - Hoy: 7 de 8 y luego 8 de 8.
- [ ] **TAR-24 · Segundo juez del asistente.**
  - Hecho cuando: un juez distinto del evaluador por regex califica el corpus y su resultado queda junto a la medición.
- [ ] **TAR-25 · El goal declara su spec.**
  - Hecho cuando: la cabecera de `docs/goals/clinica-dental.md` lleva `> **Spec**: .claude/specs/027-portal-del-paciente/` y
    `node scripts/verifica-specs.mjs` da ✓ en ese goal.
  - Hoy: ✗ «sin la línea «> **Spec**:» en la cabecera».
