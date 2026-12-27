# Propuesta de CDC — la puerta y el respaldo del servidor de agentes

> **Propuesta fuera del registro.** La redactó el agente el 2026-12-27 (PRP-028, fases 1 y 2). Al firmarla, el
> laboratorio pega la entrada en `.claude/gobernanza/BITACORA-CDC.md` y borra este archivo. Va con la AISIA del servidor
> de agentes, la revisión 2 de la del grafo y las filas del inventario de respaldo (misma carpeta). Hasta pegarla, el
> `validate` de la rama da un rojo esperado en `verify:gobernanza` (6b-ter: dos gates nuevos sin su CDC firmado).

### 2026-12-27 — servidor de agentes: el respaldo con su ensayo y la puerta de Cloudflare, probados en local; dos gates nuevos y un .env por vertical — radio: el padrón (`.claude/gates.json`, con `revisa:puerta-agentes` activo en `validate` y `prueba:respaldo-agentes` declarado inactivo) y su proyección en `.github/workflows/gates.yml`; el compose (`docker-compose.yml`: el servicio `puerta-agentes` y el `.env` de cada vertical); el validador de la puerta (`infra/cerebro-personal/cloudflared/valida-access.mjs`); y `infra/agentes/` nuevo, rama `prp/grafo-produccion`; sin modelo, skill, prompt ni ruteo

- **Cambio**:
  1. `revisa:puerta-agentes`, activo en `validate`: la configuración de ejemplo del túnel con Access en cada regla, solo
     127.0.0.1 y 404 al final (siete sabotajes en rojo); `cloudflared` fijado la valida sin red; ningún servicio del
     despliegue publica un puerto; la puerta en la red del host, fuera de las redes del grafo, de solo lectura, fijada
     por digest y sin autoactualización; cada red del grafo con los miembros de la revisión 1 de su AISIA; un `.env` por
     vertical.
  2. `prueba:respaldo-agentes`, declarado inactivo con su motivo (necesita Docker y tarda minutos, como
     `prueba:grafo:pg`): el respaldo y el ensayo del GATE 3 en local con datos sintéticos, con cinco sabotajes.
  3. El compose: el servicio `puerta-agentes` (perfil `puerta`, `cloudflared` 2026.10.0 por digest, `--no-autoupdate`,
     red del host, de solo lectura, sin capacidades) y un `.env` por vertical (`HERMES_NEGOCIO_ENV` y
     `HERMES_CLIENTES_ENV`, por defecto `/opt/hermes/<vertical>/.env`); `HERMES_ENV`, si está, los junta, y solo lo usa la
     corrida de medición.
  4. `valida-access.mjs` acepta `ssh://127.0.0.1:<puerto>`, con Access obligatorio igual que las demás reglas: la vía de
     operación que decidió el laboratorio (D-2).
- **Va con** (sin cambio de conducta): `infra/agentes/` (`respaldo/respalda.sh`, `respaldo/restaura.sh`,
  `cloudflared/config.yml` de ejemplo, `revisa-puerta.mjs`, `prueba.mjs` y `prueba/`), el asiento
  `TPL-agentes-produccion` del inventario y el PRP-028 con sus aprendizajes.
- **Por qué**: el PRP-028, aprobado por el laboratorio el 2026-12-27 con D-2 (por la puerta, de entrada, solo SSH) y D-6
  (un volcado por vertical con su rol). La bitácora del grafo es de solo añadir y no tenía ningún respaldo construido; los
  HOME no estaban en el inventario; y las dos verticales compartían el `.env`, aunque FASE0 §2 separa sus credenciales.
- **Evidencia** (2026-12-27, en la máquina del laboratorio):
  - `npm run prueba:respaldo-agentes`: 12/12. El respaldo de un grafo con 3 evaluaciones de negocio y 2 de clientes y dos
    HOME, cifrado (32 KB), subido por `rclone` y con su N0, su estado y su marca; sin el relleno de disco ni las cachés.
    D-6: 3 + 2 = 5, la bitácora entera contada como superusuario (solo en la prueba). El ensayo en un grafo limpio pasa
    las tres aserciones en 15 s (medición de laboratorio, no RTO). En rojo: archivo corrupto, llave equivocada, una fila
    de menos con la huella rehecha, un HOME sin `SOUL.md` y una bitácora que encoge (que además no sube nada);
  - `npm run revisa:puerta-agentes`: 22/22;
  - el primer intento cazó dos fallos, ya en los aprendizajes del PRP: el manifiesto se anotaba su propia huella, y dos
    sabotajes no saboteaban (uno cambiaba un comentario);
  - `verifica:gates` coherente con el CI regenerado; `verifica:inventario` al día;
  - el `validate` completo, tras pegar esta entrada: lo cita el PR.
- **Lo que queda abierto**: las fases 4 a 7 del PRP-028 (provisionar, desplegar, el GATE 3 en producción y el cierre),
  con sus decisiones D-1, D-3, D-4, D-5, D-7, D-8 y D-9; el SSH por Access desde la WSL2 del laboratorio, por medir en la
  fase 4; qué deja cambiar el tablero de Hermes, antes de publicarlo.
- **Gate aplicado**:
  diff visible ☐ (el padrón, el CI, el compose, el validador e `infra/agentes/`)
  regresión ☐ (las dos pruebas, la capa A y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☐
- **Aprobado por**: (la firma del laboratorio, al pegar la entrada)
