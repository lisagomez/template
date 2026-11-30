# Banco de motores de video (spec 018) y la estrategia de video para YouTube — en qué quedamos

**Al día al:** 2026-11-30

**Dónde**: rama `prod_video_a2a` (worktree), subida completa el 2026-11-30. La spec 018 al día y el PRP-019 van a
`main` en un PR aparte, solo documentos (como el #375); el código del banco entra después, en el PR de la rama. La evidencia completa está en
`.claude/specs/018-motores-de-video/tareas.md` (TAR-11 a TAR-15); los datos, en `~/.banco-video/corrida/`.

## La corrida (2026-11-28 23:39Z → 2026-11-29 01:02Z)

- H100 PCIe en Secure, a 2.89 USD/h. Se detuvo por el corte temprano (RF-35) al cerrar e01-h: a 2.27 USD y 45 min
  por escena, las 9 horizontales que faltaban no cabían en 25 USD ni en 8 h. **Prueba incompleta, sin veredicto.**
- Clip de 5 s: Wan 2.2 costó 1.94 USD y tardó 46 min (2338 s de generación, 2.2 veces lo publicado para H100);
  LTX-2.5, 0.18 USD; Seedance, 0.10 USD en 39 s.
- **Gasto para el tope: 4.9643 de 25 USD.** Inventario 0/0. El paquete ciego tiene 3 clips; el laboratorio los vio
  y dijo que están bien, pero no los calificó.
- Error corregido: la facturación de RunPod llega atrasada, y la conciliación bajaba el libro. Ahora, si lo cobrado
  queda más de un 5 % por debajo de la tarifa, se queda en tarifa (`src/conciliacion.ts`, comando `concilia --gasto`).

## Lo que dijo el laboratorio (2026-11-29)

- «los videos están bien, pero no creo que sea la estrategia para hacer videos para youtube, sería muy costoso».
- Pidió una estrategia rentable para automatizar videos a bajo costo. Se propuso:
  - imágenes fijas con movimiento (0.03 USD cada una, medido);
  - voz local Piper y montaje local, reusando `tools/plano-video`;
  - Seedance solo en 3 a 6 tomas clave.
  - Unos 4 USD por un video de 10 min. El siguiente paso propuesto es un piloto medido de un video de 8 a 10 min,
    como spec. Sin respuesta todavía.

## Abierto (lo decide el laboratorio)

- Cerrar la spec 018 como incompleta (opción 1; el laboratorio lo insinuó, no lo confirmó), o volver a firmar el
  tope (~32 USD) o abaratar Wan.
- Si quiere la spec del piloto de YouTube.
- Pendiente técnico:
  - la comprobación del inventario a las 24 h (desde 2026-11-30 01:02Z);
  - `concilia --gasto` cuando RunPod se ponga al día;
  - recomendar borrar el token de Hugging Face;
  - antes del PR, merge de main y `validate` completo.
