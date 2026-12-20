# Propuesta de CDC: el incidente del 2026-12-16 deja su aprendizaje en la lección de los secretos en pantalla

> **Estado (2026-12-20): sin firmar.** La redactó el agente; la firma la escribe el laboratorio. Al firmar, la entrada
> de abajo se anexa a `.claude/gobernanza/BITACORA-CDC.md` y este archivo se borra en el mismo commit.

---

### 2026-12-20 — aprendizajes de gobernanza: el incidente del 2026-12-16 entra a la lección de los secretos en pantalla — radio: `.claude/rules/aprendizajes-gobernanza.md` (carga por `paths:` al tocar `.claude/`, `scripts/`, `docs/` y otros; en opencode, siempre), rama `grafo/cierre-incidente`; sin modelo, prompt de sistema, skill, ruteo ni `gates.json`

- **Cambio** (commit `90a9ff31`): la entrada del 2026-08-23 «un agente imprimio credenciales vivas al depurar» suma
  la viñeta «2026-12-16, otra puerta»: una aserción de pytest que cae imprime el `repr` de cada subexpresión. La regla
  vale también para lo que imprime una herramienta: la salida se revisa antes de pegarla, y el secreto vive en un tipo
  sin `repr`. «Aplicar en» suma «toda salida que se pegue como evidencia». Para que quepa, la entrada se condensa sin
  quitar ningún hecho: se juntan «Error» y «Causa», «Y se midió» pasa a una frase dentro de «Fix», y se caen dos
  incisos que repetían lo dicho («una pregunta legítima» y «la conducta ya no depende del criterio de quien toque»).
- **Por qué**: es la pieza «aprendizaje» del cierre del incidente del 2026-12-16 (`INCIDENTES.md`, C6). Va en la
  lección que ya existía y no en una entrada nueva: es la misma regla, que reincidió por otra puerta. El gate ya está
  (`prueba:grafo` corre `test_secretos.py` en `validate` desde el 2026-12-17 y en el CI desde el 2026-12-20).
- **Evidencia** (2026-12-20):
  - `mide:contexto`: la suma de las rules queda en 6500 de 6500 tokens. En `main` estaba en 6490; una entrada aparte
    la llevaba a 6772;
  - `verify:gobernanza` 181/181;
  - `npm run validate` completo sobre `093eb61d`: 44/44 gates activos en verde, 13 inactivos declarados.
- **Lo que cuesta o queda abierto**:
  - la suma de las rules queda en su tope exacto: el próximo aprendizaje obliga a condensar otro o a subir el tope, y
    subirlo es un CDC del presupuesto;
  - el archivo no carga al tocar `grafo/`, donde pasó. Ahí obligan el gate y la regla inline de `AGENTS.md` («Secretos
    en pantalla»), que no cambia.
- **Gate aplicado**:
  diff visible ☐ (1 archivo, una sola entrada: 10 líneas nuevas por 12)
  regresión ☐ (capa A en el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☐
- **Aprobado por**: pendiente
