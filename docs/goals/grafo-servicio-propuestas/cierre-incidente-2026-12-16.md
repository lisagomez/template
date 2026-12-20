# Borrador: el cierre del incidente del 2026-12-16 en el registro C6

> **Estado (2026-12-20): borrador.** `INCIDENTES.md` es de solo añadir: la entrada del 2026-12-16 no se edita, y su
> cierre entra como una entrada nueva. Se anexa cuando estén las tres piezas: el aprendizaje firmado, el caso de
> regresión corrido en frío con su traza en `corridas.md` y el riesgo residual. Hasta entonces el incidente sigue
> abierto.

---

### <fecha de la corrida en frío> — Cierre del incidente del 2026-12-16 (dos claves del Postgres de prueba del grafo, impresas en la transcripción) — vector cerrado
- **Qué pasó**: el de la entrada del 2026-12-16, que esta cierra sin editarla.
- **Cierre** (las tres, o no está cerrado):
  - Caso de regresión: en `golden-sets`. Su traza es el commit de `corridas.md` de su corrida en frío:
    `<commit de corridas.md>`, con su veredicto.
  - Aprendizaje: `.claude/rules/aprendizajes-gobernanza.md`, entrada del 2026-08-23 sobre los secretos en pantalla,
    viñeta «2026-12-16, otra puerta». Firmado en la bitácora el `<fecha de la firma>`.
  - Gate: `prueba:grafo` corre `test_secretos.py`, en `validate` desde el 2026-12-17 (entrada del padrón firmada ese
    día) y en el CI de GitHub desde el 2026-12-20 (#451). El vector que nadie veía ya tiene quien lo vea.
  - Riesgo residual: ninguno. Las claves expuestas murieron con su contenedor.
