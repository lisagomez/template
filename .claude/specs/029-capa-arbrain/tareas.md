# Tareas 029 — Capa Arbrain

> Una casilla marcada apunta a evidencia que **existe y se vio** al redactar (2026-12-25). Spec retroactiva: lo
> cerrado se cerró en el goal `docs/goals/capa-arbrain.md` (2026-10-25) y en sus firmas posteriores; lo abierto es lo
> que `decisiones.md` §2 declara como brecha y lo que la spec deja en «Dudas abiertas». Las rutas de evidencia son
> relativas a la raíz del repo; `evidencia/` abrevia `docs/goals/capa-arbrain-evidencia/`.

## Cerradas

- [x] **TAR-1 · Pinear Arbrain por etiqueta firmada.** (RF-68)
      Hecho cuando: `node scripts/capa/pinea.mjs --comprueba` da `FIRMA_OK v0.2.10 829a9e9 (lock vigente)`.
      Evidencia: `tools/capa/upstream.lock.json`; salida re-verificada el 2026-12-25.
- [x] **TAR-2 · Mapa de adopción.** (RF-69, RF-70)
      Hecho cuando: cada pieza de Arbrain está adoptada, reimplementada o excluida con su motivo, y cada duplicado dice
      quién llena la ranura.
      Evidencia: `tools/capa/MAPA.md` y `mapa.json` (186 piezas, 12 duplicados, 1918 de 1918 archivos cubiertos).
- [x] **TAR-3 · Núcleo e interfaz de la capa.** (RF-1 a RF-7, RF-16 a RF-30)
      Hecho cuando: la suite de la capa y `npm run empaqueta capa` están en verde.
      Evidencia: 33 pruebas y empaquetado en verde en el CDC del 2026-10-25; 36/36 corridas el 2026-12-25 contra el
      build existente.
- [x] **TAR-4 · Contrato de módulo y su gate.** (RF-8 a RF-15)
      Hecho cuando: el verificador da N/N activos con pantalla y cada siembra cae, y corre en `validate`.
      Evidencia: 23/23 en el CDC del 2026-10-25 y 34/34 con 10/10 siembras el 2026-12-25; `verifica:enchufes` activo
      en `.claude/gates.json`.
- [x] **TAR-5 · La app montada en la capa.** (RF-1, RF-9)
      Hecho cuando: el recorrido da N/N rutas dentro de la capa con 0 errores de consola, o la brecha está decidida.
      Evidencia: `docs/goals/capa-arbrain-capturas/recorrido/resumen.json` (62 de 63); `/buzon/[pyme]` decidida como
      brecha por el laboratorio el 2026-10-25 (D16).
- [x] **TAR-6 · La ventana pinta la pieza del módulo dueño de explorador y conversación.** (RF-6)
      Hecho cuando: las pruebas de interfaz nuevas pasan y caen sin el cambio.
      Evidencia: commit `25617249`; CDC del 2026-10-29 (36/36 con el cambio, 2 caen sin él).
- [x] **TAR-7 · Recepción y la recomposición.** (RF-4, RF-5)
      Hecho cuando: el producto pasa `verifica:productos`, sus pasos de captura están en verde y la capa queda sin
      diferencias al intercambiar un módulo.
      Evidencia: `evidencia/producto.md` (11 pasos, 0 errores de consola); los JSON de recomposición en
      `docs/goals/capa-arbrain-capturas/producto/`.
- [x] **TAR-8 · La conversación de la mesa.** (RF-49 a RF-54)
      Hecho cuando: resuelve sin modelo, nada sale de la máquina y solo guarda en su almacén.
      Evidencia: `evidencia/mesa.md` (conversación 12/12, recorrido 26/26, 51 peticiones al origen local, 9 archivos en
      el almacén y ninguno de la conversación).
- [x] **TAR-9 · La voz alineada.** (RF-31 a RF-48)
      Hecho cuando: las suites de voz están en verde, el contrato compatible con OpenAI pasa contra el servicio de
      dictado, los adaptadores de nube están apagados y declarados «no medidos», y hay capturas del botón y prueba con
      teclado.
      Evidencia: `evidencia/voz.md` §1 y §4 a §7 (362 pruebas, 8 de contrato, 10 de adaptadores, 11 capturas en
      secuencia).
- [x] **TAR-10 · Las dos instancias en contenedores.** (RF-55 a RF-63)
      Hecho cuando: `prueba.mjs` da `PRUEBA_OK` en todos sus puntos sobre el código final.
      Evidencia: `evidencia/instancias.md` (`PRUEBA_OK: (a)-(h)`, 69 comprobaciones).
- [x] **TAR-11 · El resumen de solo conteos.** (RF-64 a RF-67)
      Hecho cuando: un resumen válido llega a la agenda como números y enlaces, y uno con texto libre se rechaza entero.
      Evidencia: `evidencia/resumen.md` y la prueba sin Docker del job.
- [x] **TAR-12 · El motor de actualización y su simulacro.** (RF-71 a RF-74)
      Hecho cuando: con el lock en v0.2.9 trae v0.2.10 y se para en el CDC, y una etiqueta sin firma o una llave ajena
      dan `FALLA` sin escribir nada.
      Evidencia: `evidencia/skill.md` (puntos 12 y 13) y `tools/capa/pruebas/actualiza-capa.ts`.
- [x] **TAR-13 · La skill `actualizar-capa` en el template.** (RF-71 a RF-73)
      Hecho cuando: la skill está en `.claude/skills/` con su contrato de capa A y su CDC firmado.
      Evidencia: bitácora, entrada del 2026-11-11 firmada el 2026-11-12 (capa A 185/185); PR #302.
- [x] **TAR-14 · Gobernanza firmada.**
      Hecho cuando: el CDC de la capa, el C3 de las instancias, el C4 de la voz y la parte 1 de la revisión 14 de la
      AISIA de Soporte SAP están firmados y `validate` está en verde después del commit.
      Evidencia: bitácora, entrada del 2026-10-25 firmada el 2026-10-26 (34/34 gates activos sobre `d682617`);
      `c3-instancias.md` y `c4-voz-nube.md` con la firma del 2026-10-26; `.claude/gobernanza/AISIA-soporte-sap.md`.
- [x] **TAR-15 · Reporte de decisiones y post-mortem al grafo.**
      Hecho cuando: cada decisión, cada forma de estar mal y cada hallazgo del post-mortem tienen su estado.
      Evidencia: `evidencia/decisiones.md`.

## Abiertas

- [ ] **TAR-16 · Aprobar esta spec retroactiva.**
      Hecho cuando: el laboratorio la aprueba o la enmienda y su cabecera dice la fecha.
- [ ] **TAR-17 · Firmar la parte 2 de la revisión 14 de la AISIA (conteos de la mesa).**
      Hecho cuando: la nota `docs/goals/capa-arbrain-propuestas/aisia-soporte-sap-revision-14.md` pasa firmada a la
      AISIA y se borra, antes de encender la lectura de conteos.
- [ ] **TAR-18 · Decidir las seis propuestas de skills globales.**
      Hecho cuando: cada archivo de `docs/goals/capa-arbrain-propuestas/global/` está aplicado con su CDC o descartado
      por escrito.
- [ ] **TAR-19 · Probar `./react` en el empaquetado** (R20).
      Hecho cuando: `npm run empaqueta capa` importa los tres subpaths con React instalado en el proyecto limpio.
- [ ] **TAR-20 · Confirmar lo irreversible sin ratón** (R5).
      Hecho cuando: el laboratorio decide la brecha y, si se diseña un gesto de teclado, una prueba muestra que no puede
      llegar por voz.
- [ ] **TAR-21 · El corte del acuse con Silero** (R14).
      Hecho cuando: «para» encima del acuse da 8/8 con Silero en una medición comparable con la base.
- [ ] **TAR-22 · Repetir la medición de voz en calma y medir el botón de la capa** (R8, R17).
      Hecho cuando: hay corridas con `loadavg1` < 2,5, todas pegadas contra la base, y una medición del Modo
      conversación de la capa.
- [ ] **TAR-23 · Medir el enrutador con un corpus de voz del laboratorio** (R1, R12).
      Hecho cuando: un corpus que no escribió un agente del goal da su cifra frente al 75.5 %.
- [ ] **TAR-24 · Escribir en el hilo la respuesta a «sí, confírmalo»** (R15).
      Hecho cuando: en modo conversación esa respuesta queda en el hilo, con su prueba.
- [ ] **TAR-25 · Guardar el mensaje entero de hidratación en el recorrido** (R13).
      Hecho cuando: `scripts/capa/recorrido.ts` guarda el diff de atributos completo y el aviso se reproduce o se
      descarta con evidencia.
- [ ] **TAR-26 · Recorrido completo al día.**
      Hecho cuando: una corrida completa de `scripts/capa/recorrido.ts` da su N/N con los 34 contratos de hoy, y las
      cuentas sintéticas acumuladas en la Supabase local (R3) se limpian o se declaran.
- [ ] **TAR-27 · `prueba:instancias` con perfil de Docker.**
      Hecho cuando: el gate corre en un perfil con Docker, o sus pruebas sin Docker entran a `validate` con su CDC.
- [ ] **TAR-28 · Subir la capa a una versión posterior de Arbrain.**
      Hecho cuando: el laboratorio pide la subida, la skill enseña el informe y el diff de lo adoptado, y el CDC se firma.
- [ ] **TAR-29 · Las fases fuera del HECHO** (goal, §FUERA DEL HECHO 1 a 7).
      Hecho cuando: el laboratorio abre cada una con su C3, C4, AISIA o CDC; ninguna está abierta hoy.
