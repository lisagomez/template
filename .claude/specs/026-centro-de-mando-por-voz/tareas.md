# Tareas 026 — Centro de mando por voz local

> Spec retroactiva. Una casilla marcada apunta a evidencia que **existe y se vio** al redactar (2026-12-25): un
> archivo, un commit, una entrada firmada de la bitácora o una prueba de la suite de `tools/bucle-voz`, que esa
> mañana corrió con 95 pruebas en verde (`npm run prueba`). Lo abierto es lo que la spec deja como duda o lo que no
> tiene evidencia.

## Cerradas (goal del 2026-10-16 y sus CDC)

- [x] **TAR-1 · Spec del goal con las decisiones del laboratorio.**
      Hecho cuando: existen el QUÉ y las tres decisiones del 15/10 por escrito, en la rama del goal.
      → `docs/goals/centro-de-mando-voz.md`, que entró en `df864ad4`.
- [x] **TAR-2 · Turnos con identificador y cancelación.** (RF-6..RF-8)
      Hecho cuando: están en verde «turno viejo… NUNCA suenan en el turno nuevo», «una transcripción vieja… se tira»,
      «desactivar (ESC) durante la transcripción…» y «activar dos veces no abre dos escuchas».
      → `tools/bucle-voz/src/turnos.ts`, `bucle.ts` · `pruebas/bucle.ts`.
- [x] **TAR-3 · Oído, especulación y cierre por sentido.** (RF-11..RF-15)
      Hecho cuando: están en verde las dos pruebas de especulación, las dos de cierre por sentido, la de «Para.» que no
      se repite cuando cierra el VAD y la de alimentación lineal durante 2 minutos.
      → `src/oido.ts`, `cierre.ts` · `pruebas/bucle.ts`, `pruebas/oido.ts`.
- [x] **TAR-4 · Enrutador sin LLM con catálogo en español y escrituras en borrador.** (RF-16..RF-23)
      Hecho cuando: están en verde las seis pruebas de `pruebas/enrutador.ts`, más «escritura en dry-run: ni cerebro ni
      lector» y «una interrupción corta que no se entiende… se toma como para»; y la medición da 0 órdenes
      equivocadas en los tres corpus de texto.
      → `src/enrutador.ts`, `catalogo.ts` · `docs/goals/centro-de-mando-voz-medicion/resumen.md`.
- [x] **TAR-5 · Separador de frases y canal de voz.** (RF-24..RF-29)
      Hecho cuando: están en verde las diez pruebas de `pruebas/separador.ts`, más «frases en paralelo que suenan en
      orden» y «una frase cuya voz falla dos veces se avisa».
      → `src/separador.ts`, `canal-voz.ts`.
- [x] **TAR-6 · Interrupción con puerta de eco.** (RF-37..RF-42)
      Hecho cuando: está en verde `pruebas/interrupcion.ts` y la medición da «Para.» 16 de 16, 0 frases del turno viejo
      y 0 de 6 auto-interrupciones con eco a −20 dB.
      → `src/interrupcion.ts` · `resumen.md`.
- [x] **TAR-7 · Palabra de activación por texto local.** (RF-2..RF-5)
      Hecho cuando: está en verde `pruebas/activacion.ts`, con acentos, ñ e inicio de frase, y hay cifras de detecciones
      y de falsas sobre un corpus en español.
      → `src/activacion.ts` · `medicion/corpus-activacion.json` · `resumen.md` (26/30 y 3/45, con el barrido).
- [x] **TAR-8 · Telemetría desde el fin real del habla.** (RF-43..RF-45)
      Hecho cuando: están en verde las cuatro pruebas de `pruebas/telemetria.ts` y la de latencia de `pruebas/bucle.ts`,
      y se ha medido el desvío del HUD contra la verdad de terreno.
      → `src/telemetria.ts` · `resumen.md` (−24 ms p50).
- [x] **TAR-9 · Cerebro en flujo con modelo fijado y coste por llamada.** (RF-24, RF-51, RF-52)
      Hecho cuando: está en verde `pruebas/openrouter.ts` (coste `null` sin precio, alias rechazado, errores que no muestran la llave).
      → `src/openrouter.ts`.
- [x] **TAR-10 · HUD `/centro-de-mando` con cinco rutas protegidas.** (RF-1, RF-9, RF-10, RF-46, RF-53, RF-56)
      Hecho cuando: las cinco rutas exigen el Bearer y validan con Zod, están declaradas en el inventario de superficies y
      hay capturas de cada estado.
      → `src/app/api/centro-de-mando/*/route.ts` · `scripts/prueba-a2a.ts` · las 12 capturas de
      `evidencia.manifest.json`.
- [x] **TAR-11 · Tope de gasto y libro sin texto.** (RF-49..RF-51)
      Hecho cuando: el servidor corta al 100 % del tope, el libro guarda tokens y coste sin texto, y el gasto del goal
      queda bajo US$1.
      → `src/features/centro-de-mando/services/servidor/gasto.ts`, `datos.ts` · `resumen.md` (US$0.0266, 1 llamada con
      `null`).
- [x] **TAR-12 · Agenda de solo lectura por el lector del calendario.** (RF-54)
      Hecho cuando: la agenda se lee de un espejo local con datos sintéticos, por una lista cerrada de lecturas.
      → `services/servidor/agenda.ts` · `scripts/centro-de-mando/siembra-agenda.ts` · `api/centro-de-mando/lee`.
- [x] **TAR-13 · Medición de punta a punta reproducible.**
      Hecho cuando: un script con micrófono falso da p50 y p95 de las órdenes y de la conversación, la reacción de la
      interrupción, el acierto del enrutador y el gasto.
      → `scripts/centro-de-mando/mide.ts` · `docs/goals/centro-de-mando-voz-medicion/`.
- [x] **TAR-14 · Propuesta para business-os.**
      Hecho cuando: los defectos van priorizados con `archivo:línea`, los de seguridad primero, con el plan de migración
      y la versión que consumir.
      → `docs/goals/propuesta-business-os.md`.
- [x] **TAR-15 · CDC de routing y prompt firmado.**
      Hecho cuando: la entrada del 2026-10-16 lleva «Aprobado por» con firma y el cambio está en `main`.
      → `BITACORA-CDC.md`, «centro de mando por voz: clase `cerebro-de-voz`…» · #268 (`c4aa5d01`).
- [x] **TAR-16 · Puntos 3, 5 y 6 de la propuesta firmados.**
      Hecho cuando: hay tres entradas firmadas el 2026-10-16 (skill global de dictado, spec `012-voz` y rama de
      `AGENTS.md`) y están en `main`.
      → `BITACORA-CDC.md` · #269 (`8de562f3`).
- [x] **TAR-17 · Silero en el navegador (punto 4), medido con ruido de sala.** (RF-55)
      Hecho cuando: la entrada del 2026-10-17 está firmada, la medición con ruido está publicada y la prueba nueva de la
      pérdida de eco está en verde.
      → `BITACORA-CDC.md` · `detector.md` · #270 (`9275e88d`) · `pruebas/interrupcion.ts` («…Silero no infla la
      pérdida»).
- [x] **TAR-18 · Cabos sueltos de `voz` y `dictado`.**
      Hecho cuando: los pesos se bajan de referencias inmutables con `sha256` comprobada y el PCM16 de `dictado/remoto`
      sale byte a byte igual que el de `voz`.
      → `df864ad4` · post-mortem, hallazgos 3 y 4.
- [x] **TAR-19 · `validate` completo tras el commit.**
      Hecho cuando: hay una cifra de gates en verde citada después del commit del goal.
      → `BITACORA-CDC.md`, entrada del 2026-10-16: 32/32 gates activos tras `7d72e9b`.
- [x] **TAR-20 · Reporte de decisiones y post-mortem.**
      Hecho cuando: existen el reporte (stack, por qué, qué se tomó de la fuente, qué podría estar mal) y el post-mortem,
      con cada hallazgo mapeado.
      → `docs/goals/centro-de-mando-voz-reporte.md`, `centro-de-mando-voz-post-mortem.md`.

## Abiertas

- [ ] **TAR-21 · Aprobación de esta spec por el laboratorio.**
      Hecho cuando: la cabecera de `spec.md` pasa a «aprobada por el laboratorio el <fecha>» y cada duda abierta queda
      resuelta o movida.
- [ ] **TAR-22 · Empaquetado de `bucle-voz` con evidencia.**
      Hecho cuando: `npm run empaqueta bucle-voz` sale en verde (contrato, build, tarball y proyecto limpio) y su salida
      queda citada.
- [ ] **TAR-23 · Prueba de que una lectura local no entra al historial del cerebro.** (RF-34)
      Hecho cuando: una prueba de `pruebas/bucle.ts` hace una lectura y después una conversación, y comprueba que el
      historial que recibe el cerebro no lleva la lectura. Hoy solo lo asegura el código (`bucle.ts`), sin prueba.
- [ ] **TAR-24 · Pruebas de las rutas del HUD.** (RF-50, RF-53)
      Hecho cuando: una suite llama a las rutas sin token (503), con un token malo (401) y con el tope agotado (402), y
      sale en verde.
- [ ] **TAR-25 · Versión y tamaño del núcleo tras el goal capa-arbrain.**
      Hecho cuando: el laboratorio decide si la 0.1.0 sube por los exports nuevos (con su línea en «Cambios») y si se
      parte `src/bucle.ts`, que tiene 535 líneas cuando el máximo es 500.
- [ ] **TAR-26 · Documentación al día con lo firmado.**
      Hecho cuando: la ruta del cerebro ya no dice «CDC pendiente de firma» y el README de la app lista sus cinco rutas.
- [ ] **TAR-27 · Medición en una sala real con la voz del laboratorio** (fase 2 de Fuera de alcance).
      Hecho cuando: el laboratorio la abre, y hay p50 y p95 de órdenes e interrupción con micrófono y altavoz reales,
      con la fecha.
