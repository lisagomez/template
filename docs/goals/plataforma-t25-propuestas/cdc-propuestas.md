# Propuestas de CDC (C1) — borradores, sin firma

Cada una con su radio, lo demostrado y lo que falta. Ninguna se aplica a `gates.json`, `AGENTS.md`, `.claude/rules/`,
skills, `routing-modelos.json`, `settings.json` ni `.mcp.json`: este goal no los tocó.

## 1. El Oráculo 1.6.0 lee su contrato generado — FIRMADO

Lo firmó el laboratorio el 2026-11-22 (capa A basta): la entrada está en `.claude/gobernanza/BITACORA-CDC.md`
(«2026-11-21 — el Oráculo 1.6.0 anuncia sus herramientas desde el contrato único de la plataforma»). Su borrador ya no
vive aquí.

## 2. `tools/plataforma` entra al `validate` — CERRADO sin entrada (no es CDC)

- **Lo que hay**: `prueba:tools` corre `tools/*/pruebas/*.ts` por patrón, así que la plataforma entró sola, como cada
  herramienta nueva: el `validate` de `0c66d409` corrió sus 36 pruebas. No toca `gates.json` ni nada de la lista de C1
  en `AGENTS.md` (modelo, skill, prompt, plantilla, `settings.json`, `model`, `.mcp.json`, padrón, imagen).
- **Lo que cuesta**: 18 s por `validate` (medido dos veces con `taskset -c 0-3`), frente al tope de 1 800 s de
  `prueba:tools`. `pruebas/release.ts` necesita `ssh-keygen`; si falta, esa suite da rojo y lo dice.
- **Decisión del laboratorio (2026-11-22)**: se cierra sin entrada en la bitácora.

## 3. El contrato generado en el registro `generados` — FIRMADO (reescrito)

El borrador pedía un gate nuevo `verifica:contratos`. El padrón ya tiene ese mecanismo (`verifica:generados`, D-SS-9) y
el contrato estaba fuera, con un banner que el registro no veía. Reescrito así, lo firmó el laboratorio el 2026-11-22
(capa A basta): la entrada está en `.claude/gobernanza/BITACORA-CDC.md` («2026-11-22 — el contrato generado del Oráculo
entra al registro `generados` del padrón…»).

## 4. Cloudflare como borde elástico — DECIDIDO con sintéticos (2026-11-28); para un cliente, sin firmar

- **Propuesta**: D1 una base por tenant, Durable Objects por tenant, R2 con prefijo de tenant y Containers para
  MetricFlow, con el plano de control en Postgres.
- **Demostrado en emulación** (`evidencia/borde-8-6.md`): Oráculo en D1 POR BINDING (no por la API REST), p95 de
  `preguntar` 6–12 ms en local, FTS5 sin acentos, fuga entre dos bases D1 = 0 (también con `"tenant"` en el cuerpo), R2
  aislado por prefijo, DO por tenant, token alterado 401, y la salida: las mismas respuestas en D1 y en SQLite desde
  el mismo `release.json`. El núcleo no importa nada de Cloudflare (L9).
- **Medido en una cuenta real** (2026-11-28, `evidencia/borde-cuenta-real.md`; cuenta nueva en plan gratuito, solo
  sintéticos, jurisdicción `us`, todo borrado al terminar): `preguntar` p50 158–172 ms y p95 164–178 ms desde la
  máquina del laboratorio (atendida en DFW; el SQL en D1 tarda 0,6–1,9 ms y el resto es red), fuga entre bases 0·0,
  token alterado 401, DO por tenant, CPU p99 3,5 ms frente al corte de 10 ms del plan gratuito.
- **No demostrado**: R2 en la cuenta real (activarlo pide tarjeta), el coste en dinero (las unidades que se facturan sí
  están medidas: filas leídas y CPU por petición) y los límites de un plan de pago. La telemetría de Miniflare 5 viene ENCENDIDA por defecto: se apagó en `src/borde/index.ts`; adoptar la
  herramienta exige revisar eso en cada versión.
- **Bloquea antes de datos reales**: otra revisión de la AISIA del borde (`.claude/gobernanza/AISIA-borde-cloudflare.md`)
  y la residencia (no hay jurisdicción México).
- **Decisión del laboratorio (2026-11-22)**: queda sin firmar hasta que estén firmadas la AISIA del modo Cloudflare
  y el C3, y haya medidas de una cuenta real (fuera del goal: Cloudflare solo emulado). Las medidas están desde el
  2026-11-28 (menos R2).
- **Decisión del laboratorio (2026-11-28)**: Cloudflare queda como modo del borde **solo con datos sintéticos**. La
  AISIA del borde, con su C3 dentro (§2 bis), está firmada en `.claude/gobernanza/AISIA-borde-cloudflare.md`, y la
  spec 019 se enmendó (RF-48, RF-57 a RF-59). Lo que no puede salir de México va en el modo en su red. En este alcance
  no toca nada de la lista de C1 (ni `AGENTS.md` ni su golden path), así que se cierra sin entrada en la bitácora, como
  el 2. Llevar Cloudflare al golden path de `AGENTS.md`, o a datos de un cliente, sí sería CDC, y antes va otra
  revisión de la AISIA (contrato y aviso del cliente, revisión legal de la LFPDPPP, IdP real, R2, coste y límite de
  gasto medidos).

## 5. La llave real que firma los releases — radio: la cadena de suministro de todos los tenants

- **Hoy (laboratorio)**: una llave ed25519 en `~/.config/t25-plataforma/llaves/` y un ancla con `namespaces=
  "t25-release,t25-canal"`. El estado de celda (congelamiento) se firma bajo `t25-canal` para no editar el ancla.
- **Decide el laboratorio**: quién custodia la llave (HSM, llave por persona, firma 2-de-3), su rotación (el ancla
  fijada por sha256 en cada tenant hace que rotarla sea una operación con fecha), y si se suma Sigstore. Keyless
  publica en un log de transparencia público: por eso quedó fuera.
- **Decisión del laboratorio (2026-11-22)**: se aplaza hasta el primer cliente real; en el laboratorio sigue la llave
  de `~/.config/t25-plataforma/`.

## 6. Publicar el MCP remoto y el frente A2A — radio: superficie de entrada desde fuera (gate humano C3 + C4)

- Todo escucha en `127.0.0.1`. Exponerlo a un cliente o a un partner real necesita el modelo de amenazas
  (`c3-modelo-amenazas.md`), la AISIA y un IdP real (OIDC/SAML). Registrar el MCP en el `.mcp.json` de un agente también
  es CDC.
- **Decisión del laboratorio (2026-11-22)**: queda sin firmar hasta que estén firmados el C3 y la AISIA de los
  agentes, y haya un IdP real. Hasta entonces, todo en `127.0.0.1`.

## 7. El runtime y los modelos dentro del release — radio: conducta en producción de cada tenant

- `release.json` fija `runtime.metricflow.procesos`, el SLO y los modelos pineados por nivel (de `routing-modelos.json`).
  El release 1.3.0 demostró que un cambio de runtime **pasa el preflight y quema el SLO** (2246 MB > 1536 MB): el
  rollback automático lo regresó. Cambiar `procesos` o un modelo en un release es, por eso, un cambio de conducta: CDC.
- **Decisión del laboratorio (2026-11-22)**: cuando haya un cliente real, una guarda en el constructor de releases que
  exija nombrar un CDC firmado si el runtime o los modelos cambian frente al release anterior del canal. Hasta
  entonces, como está: preflight, SLO y rollback automático, y el admin del cliente aprueba cada release.
