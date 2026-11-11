# SGI app/iso: CDC firmado y mergeado el 14/10 (#263)

**Al día al:** 2026-10-14

> Goal sistema-integrado-iso (rama app/iso, worktree) COMPLETADO el 2026-10-01 tras dos paradas por saldo de OpenRouter; qué queda y qué firmar
>
> Su línea del índice decía: PRP renumerado a 013; 01/10: lab 79/79, recorrido 19/19, validate 29/29, US$11.58; la llave de OpenRouter tiene tope propio y la cuenta saldo compartido; nada se mergea sin firmar el CDC; rama en GitHub como respaldo (14/10, sin PR)

El goal `sistema-integrado-iso` (rama `app/iso`, worktree `.claude/worktrees/app-iso`, commit 0177fb1) quedó
**completado el 2026-10-01**: laboratorio 79/79 (46 con el modelo real), recorrido 19/19, validate 29/29 sellado,
gasto US$11.58 de US$15. Sin PR ni merge: **nada se mergea sin la firma del CDC** (`propuesta-cdc.md` del goal).

- OpenRouter: la llave del laboratorio tenía **tope propio** (subido de US$5 a US$15) y la **cuenta comparte saldo**
  con otras llaves (se agregaron US$9). El corredor (`npm run sgi:agentes`) ahora mira ambos antes de arrancar.
- Pendiente de firma: prompts + 2 clases de routing + gate `prueba:laboratorio-sgi` + techos/reintentos/quitaCitas/L8.
  Bloqueadas con quién firma: fases 10-21 en `propuestas.md`. L1 (derechos) sigue «no medido»: falta copia licenciada.
- Propuestas de skill/reglas sin aplicar en `post-mortem.md` (goal-compiler: comprobar llave Y saldo al compilar;
  estado BLOQUEADO en la condición de /goal).

**Why:** la condición de /goal no tenía estado BLOQUEADO y el Stop hook relanzó cientos de turnos vacíos sin llave.
**How to apply:** antes de un lote con LLM, mirar saldo enmascarado (`GET /api/v1/key` y `/api/v1/credits`); con Opus
en paralelo OpenRouter reserva el máximo por llamada. Relacionado: [pasar-secretos-sin-chat](../feedback/pasar-secretos-sin-chat.md), [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md).

**2026-10-14:** la rama se subió a GitHub solo como respaldo (sin PR; nada se mergea sin las firmas). Auditoría de credenciales limpia antes de subir.

**2026-10-14, CDC FIRMADO y PR #263 abierto:** puesta al día con main (mezcla `9549e24`: proxy y login protegen `/sgi` con `/buzon`), el PRP pasa de 008 a **013** (Soporte SAP tomó el 008), `sgi:rls` declarado inactivo en el padrón y fila del SGI en el índice como «pendiente» (falta el contrato antes del estreno, borrador en `propuestas.md` §20a). El laboratorio firmó (capa A basta) y anexó la entrada; la propuesta del goal se borró. Validate 32/32 (9 inactivos) tras `0b7c39a`. Sigue bloqueado todo lo de `propuestas.md` salvo la fila 15.
**Mergeado el 2026-10-14 en `b55a035` (#263).** Sin dependencias nuevas (solo 5 scripts npm).
Worktree `app-iso` y rama `app/iso` (local y GitHub) borrados el 14/10 tras el merge; su `.env.local` solo tenía la Supabase local (lo regenera `npm run sgi:local:reinicia`).

**Contrato del SGI: PENDIENTE por decisión del laboratorio (14/10).** Para cuando se retome con `/new-app`: casi todo sale del PRP-013, la spec y `propuestas.md` §20a; solo faltan 4 decisiones del laboratorio: costo actual (sin cifra o investigar honorarios en México), KPI de negocio (p. ej. semanas hasta estar lista para la auditoría), canal y primer cliente (pyme directa o consultor; el plan recomienda una pyme conocida, solo 9001), y cobro (suscripción por empresa + asiento de consultor; Polar no emite CFDI). Respaldo propuesto: aprobaciones y trazas = respaldo inmutable, su fila antes de la nube (fase 11), RPO/RTO desconocidos.

**2026-10-14:** las propuestas 1, 2 y 6 del post-mortem quedaron aplicadas en el skill `goal-compiler` (llave y saldo antes de lanzar; salida «O BIEN, BLOQUEADO» en la Plantilla B; dos contratos de capa A), CDC firmado (capa A basta), PR #266. Siguen sin aplicar la 3 y las reglas 4, 5, 7 y 8.
