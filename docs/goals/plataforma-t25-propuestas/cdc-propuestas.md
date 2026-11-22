# Propuestas de CDC (C1) — borradores, sin firma

Cada una con su radio, lo demostrado y lo que falta. Ninguna se aplica a `gates.json`, `AGENTS.md`, `.claude/rules/`,
skills, `routing-modelos.json`, `settings.json` ni `.mcp.json`: este goal no los tocó.

## 1. El Oráculo 1.6.0 lee su contrato generado — FIRMADO

Lo firmó el laboratorio el 2026-11-22 (capa A basta): la entrada está en `.claude/gobernanza/BITACORA-CDC.md`
(«2026-11-21 — el Oráculo 1.6.0 anuncia sus herramientas desde el contrato único de la plataforma»). Su borrador ya no
vive aquí.

## 2. `tools/plataforma` entra al `validate` — radio: el `validate` (por `prueba:tools`, sin tocar `gates.json`)

- **Cambio**: una herramienta nueva con script `prueba`; `prueba:tools` la descubre sola. Suites: contrato, control,
  release, sync, núcleo (L9). Las que necesitan dbt o Docker NO están en `prueba` (tardan minutos): son evidencia
  aparte en `tools/plataforma/evidencia/`.
- **Riesgo**: `pruebas/release.ts` llama a `ssh-keygen` y escribe llaves en un temporal (`_entorno.ts`), nunca en el
  home. Si una máquina del CI no tiene `ssh-keygen`, esa suite da rojo y lo dice.

## 3. Gate nuevo `verifica:contratos` — radio: `gates.json` (CDC por definición)

- **Propuesta**: `node tools/plataforma/dist/cli.js genera-contratos` (sin `--aplicar`) en el perfil `validate`: falla
  si un archivo de contrato generado no coincide con su fuente zod. Hoy lo cubre `pruebas/contrato.ts`; un gate propio
  lo haría visible en `npm run gates`. No se aplicó: tocar `gates.json` es un CDC.

## 4. Cloudflare como borde elástico — radio: el golden path (Supabase) y el flujo de datos (C4)

- **Propuesta**: D1 una base por tenant, Durable Objects por tenant, R2 con prefijo de tenant y Containers para
  MetricFlow, con el plano de control en Postgres.
- **Demostrado en emulación** (`evidencia/borde-8-6.md`): Oráculo en D1 POR BINDING (no por la API REST), p95 de
  `preguntar` 6–12 ms en local, FTS5 sin acentos, fuga entre dos bases D1 = 0 (también con `"tenant"` en el cuerpo), R2
  aislado por prefijo, DO por tenant, token alterado 401, y la salida: las mismas respuestas en D1 y en SQLite desde
  el mismo `release.json`. El núcleo no importa nada de Cloudflare (L9).
- **No demostrado**: coste real, latencia real desde México, límites de cuenta. Sin token ni cuenta (restricción del
  goal). La telemetría de Miniflare 5 viene ENCENDIDA por defecto: se apagó en `src/borde/index.ts`; adoptar la
  herramienta exige revisar eso en cada versión.
- **Bloquea antes de datos reales**: la AISIA (`aisia-modo-cloudflare.md`) y la residencia (no hay jurisdicción México).

## 5. La llave real que firma los releases — radio: la cadena de suministro de todos los tenants

- **Hoy (laboratorio)**: una llave ed25519 en `~/.config/t25-plataforma/llaves/` y un ancla con `namespaces=
  "t25-release,t25-canal"`. El estado de celda (congelamiento) se firma bajo `t25-canal` para no editar el ancla.
- **Decide el laboratorio**: quién custodia la llave (HSM, llave por persona, firma 2-de-3), su rotación (el ancla
  fijada por sha256 en cada tenant hace que rotarla sea una operación con fecha), y si se suma Sigstore. Keyless
  publica en un log de transparencia público: por eso quedó fuera.

## 6. Publicar el MCP remoto y el frente A2A — radio: superficie de entrada desde fuera (gate humano C3 + C4)

- Todo escucha en `127.0.0.1`. Exponerlo a un cliente o a un partner real necesita el modelo de amenazas
  (`c3-modelo-amenazas.md`), la AISIA y un IdP real (OIDC/SAML). Registrar el MCP en el `.mcp.json` de un agente también
  es CDC.

## 7. El runtime y los modelos dentro del release — radio: conducta en producción de cada tenant

- `release.json` fija `runtime.metricflow.procesos`, el SLO y los modelos pineados por nivel (de `routing-modelos.json`).
  El release 1.3.0 demostró que un cambio de runtime **pasa el preflight y quema el SLO** (2246 MB > 1536 MB): el
  rollback automático lo regresó. Cambiar `procesos` o un modelo en un release es, por eso, un cambio de conducta: CDC.
