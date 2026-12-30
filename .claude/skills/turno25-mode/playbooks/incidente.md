# Incidente (C6)

**Primero contener, después registrar, y cerrar con una prueba.** El procedimiento es
`.claude/gobernanza/plantillas/incidente.md`.

1. Contén. Un secreto expuesto se revoca o se rota: perseguir sus copias no sirve. Una acción irreversible se frena.
   Un despliegue se cierra.
2. Díselo al laboratorio de inmediato: qué pasó y qué ya se contuvo, sin rodeos.
3. La entrada en `.claude/gobernanza/INCIDENTES.md`, que solo crece: qué pasó, cómo se detectó, la contención, la
   clasificación y el vector.
4. El cierre pide tres cosas: un caso de regresión nuevo, el aprendizaje en `.claude/rules/aprendizajes-*.md` y el
   riesgo residual. Lo que sea CDC lo firma el laboratorio. Sin caso de regresión, el incidente no está cerrado.
5. Nunca escribas el secreto en el registro, ni más de 4 de sus caracteres.
