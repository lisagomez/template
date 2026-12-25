# Tareas 034 — Turno 25 como marca única y un banco de motores con la idea de Gradio

> Una casilla marcada apunta a evidencia que existe y se vio: un archivo, un commit, una firma o una corrida. Spec
> retroactiva: lo cerrado se cerró en el goal del 2026-11-02 y entró a `main` por el #294 (`741abd9c`, 2026-11-03);
> lo abierto es lo que la spec deja en sus dudas. Las corridas marcadas «2026-12-25» se repitieron para esta spec en el
> worktree `clientes-mcp`.

## Cerradas

- [x] **TAR-1 · Fuente única de la marca.** → `.claude/design-systems/turno-25/tokens.json`, transcrita de la guía
      v1.0 (copia en `docs/goals/gradio-marca-turno25-fuente/`). (RF-1)
      Hecho cuando: el design system existe con su fila en `.claude/design-systems/README.md`. Visto el 2026-12-25.
- [x] **TAR-2 · Generador y salidas con banner.** → `scripts/marca/genera.mjs`, `src/app/marca.generada.css`,
      `src/shared/marca/tokens.generado.ts`. (RF-2 a RF-5)
      Hecho cuando: `npm run marca:comprueba` sale con 0 y una siembra en un color generado lo pone en 1. El 0 se
      repitió el 2026-12-25; la siembra en 1 está en el reporte del goal y en la firma del CDC.
- [x] **TAR-3 · Tabla de contraste.** → `npm run marca:contraste`. (RF-6, RF-14)
      Hecho cuando: imprime cada par en claro y en oscuro y solo fallan blanco sobre naranja y `fg-3` en claro.
      Corrido el 2026-12-25: así.
- [x] **TAR-4 · La app habla Turno 25.** → `src/app/layout.tsx`, `src/app/fuentes/` (con OFL), `globals.css`,
      `tailwind.config.ts`, acceso y capa del laboratorio migrados. (RF-7, RF-8, RF-12, RF-15, RF-16)
      Hecho cuando: el título del acceso se lee en oscuro y cero peticiones salen de `localhost` en las capturas.
      Evidencia: tabla «Evidencia medida» del reporte y `docs/goals/gradio-marca-turno25-capturas/*/medicion.json`.
- [x] **TAR-5 · Bloque etiquetado y cifra.** → `src/shared/components/bloque-etiquetado.tsx`. (RF-9 a RF-11)
      Hecho cuando: las capturas con datos de peor caso no desbordan. Evidencia: el recorrido del reporte mide 0
      desbordes y su siembra (quitar `overflow-wrap`) cae en 2 pasos.
- [x] **TAR-6 · Regla del 10 %, medida.** → `scripts/marca/capturas.mjs`. (RF-13)
      Hecho cuando: todas las capturas quedan bajo 10 %. Evidencia: 0,79 % a 1,73 % en ocho capturas (reporte).
- [x] **TAR-7 · Auditoría de colores literales.** → `.claude/design-systems/turno-25/inventario-interfaz.json`.
      Hecho cuando: hay conteo antes y después y cada módulo que se queda dice su motivo. Evidencia: 4368 en 236
      archivos antes, 4276 en 230 después (reporte); el revisor dice «color 4276» heredado el 2026-12-25.
- [x] **TAR-8 · Núcleo del banco.** → `tools/banco-motores/src/` (0.1.0, sin empaquetar). (RF-17 a RF-27, RF-29,
      RF-34)
      Hecho cuando: sus pruebas pasan con las dos siembras (basura del motor y núcleo sin React, Next ni Node).
      Corrido el 2026-12-25: 12 de 12.
- [x] **TAR-9 · Pantalla, rutas y cierre del banco.** → `src/features/banco/`, `/laboratorio-banco`, `/api/banco`.
      (RF-28, RF-31, RF-33, RF-37 a RF-41)
      Hecho cuando: localhost da 200 y otra máquina, un `X-Forwarded-For` ajeno o producción dan 404. Evidencia: lo
      de las máquinas, medido con curl en la nota C3 de la firma del CDC; lo de producción, por código
      (`bancoHabilitado`, leído el 2026-12-25), sin una corrida propia.
- [x] **TAR-10 · Dos motores de punta a punta por el adaptador de producción.** → `funciones.ts`: `ocr-tesseract`
      y `codigo-gs1`, más `peor-caso`. (RF-32, RF-35, RF-36, RF-42)
      Hecho cuando: el recorrido corre los dos con datos sintéticos y apunta cero peticiones fuera de `localhost`.
      Evidencia: 37 o 38 peticiones por corrida, todas locales (`462d9be8`, README de `src/features/banco`).
- [x] **TAR-11 · Cancelar mata a Tesseract.** → `src/features/banco/services/servidor/proceso.ts`. (RF-30)
      Hecho cuando: tras cancelar no queda Python, ni Tesseract, ni temporal. Evidencia: medido en vivo el 2026-11-02,
      cortando a los 223 y a los 445 ms (reporte).
- [x] **TAR-12 · Datos de peor caso.** → `tools/banco-motores/src/peor-caso.ts` y su CLI. (RF-43 a RF-45)
      Hecho cuando: la misma semilla da lo mismo y todo sale rotulado sintético. Evidencia: prueba «peor caso:
      determinista por semilla…», en verde el 2026-12-25.
- [x] **TAR-13 · Una sola tarjeta de caso.** → `src/features/banco/components/tarjeta-caso.tsx`, importada por
      `laboratorio-etiquetas` y `laboratorio-pymes`. (RF-46)
      Hecho cuando: no queda ninguna copia en esos dos laboratorios. Visto el 2026-12-25 con `grep`.
- [x] **TAR-14 · Revisor de interfaz en `validate`.** → `scripts/marca/revisa-interfaz.mjs`. (RF-47 a RF-50, RF-54)
      Hecho cuando: `--prueba` caza 11 de 11 reglas y sin siembra sale conforme. Corrido el 2026-12-25: así.
- [x] **TAR-15 · Revisor de voz en `validate`.** → `scripts/marca/revisa-voz.mjs`. (RF-51 a RF-54)
      Hecho cuando: `--prueba` caza sus ocho familias y las diez superficies salen conformes. Corrido el 2026-12-25:
      así.
- [x] **TAR-16 · Skills de terceros vendorizados.** → `.claude/skills/humanizer/`, `.claude/skills/emil-design-eng/`,
      `.claude/estante/emil-kowalski/`. (RF-55 a RF-59)
      Hecho cuando: la huella de cada archivo coincide con su `ORIGEN.md`. Comprobado el 2026-12-25: los cuatro
      archivos de los dos skills y 17 de 17 del estante. La igualdad con el upstream la dio la firma del CDC.
- [x] **TAR-17 · CDC firmado.** → entrada del 2026-11-03 en `.claude/gobernanza/BITACORA-CDC.md`.
      Hecho cuando: el laboratorio la firma con `validate` en verde. Evidencia: «capa A basta», 36 de 36 gates activos
      sobre `0b83fc6`.

## Abiertas

- [ ] **TAR-18 · Aprobar esta spec.** Hecho cuando: el laboratorio la aprueba y su cabecera dice la fecha.
- [ ] **TAR-19 · Decidir la auth del banco.** El goal pedía la auth de la app y el banco no pide sesión. Hecho
      cuando: el laboratorio elige entre enmendar el goal o exigir sesión, y la spec lo registra.
- [ ] **TAR-20 · Composición libre (la idea de `Blocks`).** Hecho cuando: el laboratorio la baja a fuera de alcance
      o existe una forma de componer bloques a mano con su prueba.
- [ ] **TAR-21 · Bloques de salida de imagen, audio y archivo.** Hecho cuando: una función que devuelve una imagen
      la muestra como imagen y no como texto, con su prueba; o la duda se cierra sin hacerlo.
- [ ] **TAR-22 · Llevar la señal de cancelar al extractor documental.** Hecho cuando: `motorPorProceso` acepta la
      señal y el banco deja de inyectar su propio `ejecuta`. Toca una herramienta empaquetada: va con su versión.
- [ ] **TAR-23 · La v1.1 de la marca.** Hecho cuando: el laboratorio decide `fg-3`, los estados oscuros y las curvas
      de Emil Kowalski con una captura comparativa, y `tokens.json` sube de versión.
- [ ] **TAR-24 · Poner al día los textos viejos.** La cifra de presupuesto de `turno-25.md` y las tres `_nota` de
      `.claude/gates.json` que dicen «pendiente del CDC». Hecho cuando: dicen lo que hay hoy; tocar `gates.json` es
      CDC del padrón.
