# Editor de landings (PRP-014): en qué quedamos

**Añadido:** 2026-11-10 · **Estado:** las 10 fases cerradas en el laboratorio, en la rama `landing/editor-visual`
(sobre `landing/trio-nicho`). **Ninguna de las dos está en `main`** ni tiene PR. El plan es
`.claude/PRPs/PRP-014-editor-visual-landings.md` y el contrato, `src/features/landing-pages/BUSINESS_LOGIC.md`; aquí
vive lo que el código no dice.

## Lo que decidió el laboratorio

- **Una sola base con el generador** de landings del goal `landing-nicho` (2026-11-08): el editor abre lo que hace el
  trío y lo que se crea desde plantilla, y lo juzga el mismo Supervisor.
- **Firmados por lisagomez el 2026-11-10:** el C3 (con su revisión 2, la publicación), la AISIA del formulario, la de la
  publicación y el CDC de dos chequeos del Supervisor (capa A basta). El aviso de privacidad se aprobó **solo como
  borrador**: aprobar el texto no lo hace vigente.
- **Tres reglas de publicación (2026-11-10):** se prueba primero en el laboratorio; una página con formulario no se
  publica mientras el aviso no esté vigente; nada se publica con algo POR CONFIRMAR.
- Editar, aprobar o publicar una landing es **este editor**. El ruteo de `AGENTS.md` («necesito una landing» →
  `website-3d`) no lo menciona, y cambiarlo es un CDC.

## Abierto (lo decide o lo da el laboratorio)

- Medir con una persona sin conocimientos técnicos el criterio de los 10 minutos: el único de los 8 sin cumplir.
- El aviso revisado por un abogado, con la razón social, el domicilio y el correo de privacidad de Turno 25. Después, una
  persona declara `LANDINGS_CAPTURA_REAL=1`.
- Internet: servidor contratado, el dominio de Turno 25 apuntado, la firma de las filas de rutas públicas
  (`docs/REVISION-rutas-publicas.md`) y `LANDINGS_PUBLICACION_REAL=1`. Ninguna migración `lp_*` está aplicada a una base real.
- El veredicto sobre la parada de la corrida 1 del goal (`docs/goals/landing-nicho-parada.md`): con «sigue», la
  corrida 2 mide conversión.
- Integrar las dos ramas a `main` con PR.
