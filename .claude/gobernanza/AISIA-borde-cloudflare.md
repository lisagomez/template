# AISIA — el borde de la plataforma en Cloudflare, con datos sintéticos

> Fecha: 2026-11-28 · Estado: **firmada** por lisagomez el 2026-11-28
>
> Revisión: al cargar en Cloudflare cualquier dato que no sea sintético (de un cliente o del laboratorio), al activar R2,
> Containers, Hyperdrive o un plan de pago, al cambiar de jurisdicción, al dar un token de cuenta a un cliente, a un CLI
> o a un MCP, al subir de versión wrangler o Miniflare, o tras un incidente.
>
> Plantilla: `.claude/gobernanza/plantillas/aisia.md`. Al firmarse pasa a `.claude/gobernanza/AISIA-borde-cloudflare.md`
> y este borrador se borra. Cubre la fase 14 del PRP-020 (CDC 4) y lleva dentro el C3 del borde (§2 bis), como la
> AISIA del Oráculo lleva el suyo. Evidencia, en `tools/plataforma/evidencia/`: `borde-8-6.md` (emulación),
> `borde-cuenta-real.md` (cuenta real, 2026-11-28) y `operacion-9-salida-y-baja.md` (salida del borde).

## Alcance

- **Cubre**: el borde de `tools/plataforma` (un Worker, una D1 por tenant, un Durable Object por tenant y R2 con el
  prefijo del tenant), en emulación local y en una cuenta de Cloudflare del laboratorio, **solo con tenants
  sintéticos** derivados de Golfo Norte (ficticia), con jurisdicción `us`.
- **No cubre, y no se autoriza**: datos de un cliente; datos reales del laboratorio; `oraculo_sincronizar_cloudflare`
  del Oráculo, que sube su base por la API REST con un token de cuenta (la AISIA del Oráculo no autoriza el modo
  `cloudflare`, y esta no lo cambia); R2, Containers, Hyperdrive y Postgres elástico en una cuenta real, que no se
  ejercieron; un plan de pago.
- **Residencia** (duda de la spec 019, resuelta por el laboratorio el 2026-11-28): lo que no puede salir de México va
  en el modo en su red (F1, demostrado). Cloudflare no ofrece jurisdicción México.

## 1. Partes afectadas

Con sintéticos, solo el laboratorio: su cuenta, su token y su factura. Ningún dato describe a una persona o negocio real.

Si un día entrara un cliente (fuera de esta firma): la empresa cliente, sus empleados y los clientes cuyos datos
aparecen en sus CFDI y tablas, que **no firman nada**, y Turno 25 frente a la LFPDPPP vigente desde el 21 de marzo de
2025.

## 2. Daños posibles SIN atacante

- **Residencia**: D1, Durable Objects y R2 quedan en `us`. Con sintéticos no se transfiere ningún dato personal. Con
  datos de un cliente sería una transferencia internacional que su aviso de privacidad tendría que cubrir.
- **Borrado no inmediato**: D1 guarda 30 días de Time Travel. Con sintéticos no daña a nadie; con un cliente, la baja
  (RF-54) dejaría 30 días en los que el proveedor aún puede recuperar los datos.
- **Credencial de cuenta**: un token con permiso sobre D1 es de cuenta, y en multitenant equivale a `service_role`
  (C7). El borde no lo usa al atender: el Worker lee por binding, con el tenant del token del IdP. La medición sí usa
  uno desde la máquina del laboratorio para crear, cargar y borrar: una sola cuenta nueva, 7 días, en un archivo 0600
  fuera del repo y nunca impreso.
- **Telemetría del proveedor**: Miniflare 5 trae su telemetría encendida por defecto. Está apagada en
  `src/borde/index.ts`, y en la cuenta real el Worker sube con `observability` y `logpush` apagados
  (`src/laboratorio/cli-borde-real.ts`). Una versión nueva de wrangler o Miniflare puede volver a encenderla.
- **Un recurso que se queda**: una corrida cortada deja el Worker o una D1 en la cuenta, con su URL pública.
- **Factura**: el plan gratuito no cobra y corta a 10 ms de CPU por petición (medido: p99 3,5 ms). Un plan de pago
  cobra por filas leídas y CPU (medido: 11 filas por pregunta); su coste en dinero no está calculado.

## 2 bis. Con atacante: el C3 del borde

**Activos que toca**: el token de cuenta, las bases de cada tenant, la llave del IdP sintético que firma los tokens.
**Fronteras que cruza**: internet → la URL pública `workers.dev` → Worker → D1 y Durable Object por binding.
**Atacante relevante**: O4 (externos contra la URL pública), O6 (un token con privilegio), O1 (un tenant curioso).

| Amenaza | Qué la frena | Estado |
|---|---|---|
| Un tenant lee la base de otro, también con `"tenant"` ajeno en el cuerpo | el Worker elige la D1 por el tenant del token firmado, nunca por el cuerpo | demostrado en emulación y en la cuenta real (0 · 0) |
| Token falsificado o alterado | ES256 contra el JWKS del IdP, con emisor y audiencia | demostrado en las dos (401) |
| Petición sin token a la URL pública | 401 antes de tocar D1 o el Durable Object | demostrado en la cuenta real |
| Estado cruzado en el Durable Object | uno por tenant, nombrado por el tenant del token | demostrado en las dos (en la real, contadores 102 · 106) |
| Un tenant lee los artefactos de otro en R2 | prefijo del tenant del token | solo en emulación: R2 no se activó en la cuenta real |
| El guion crea o borra en la cuenta equivocada (la de la mesa del experto) | se niega si el token alcanza más de una cuenta o si hay recursos sin el prefijo `t25-medida-`; borra solo lo anotado con el prefijo | probado sin red, con contraprueba (`pruebas/borde-real.ts`) |
| Token de cuenta filtrado | no vive en el repo ni en el Worker; 0600, 7 días, una cuenta; todo lo que sale pasa por `enmascara`; se revoca al terminar | el enmascarado, probado; la revocación la hace el laboratorio |
| Denial-of-wallet | el plan gratuito corta CPU y peticiones diarias | con un plan de pago, sin medir: exige un límite de gasto antes |

**Brecha que queda**: el IdP es sintético y su llave vive en el disco del laboratorio. Quien la tenga emite tokens
válidos para el borde. Con sintéticos solo ve sintéticos; con un cliente, el borde exige el IdP real.

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad | ¿Reversible? |
|---|---|---|---|
| Datos de un cliente en `us` sin cobertura en su aviso | alta | nula con esta firma (no se autoriza); alta si se activa sin revisar esta AISIA | no: ya se transfirió |
| Baja no inmediata (Time Travel) | media con un cliente; nula con sintéticos | segura si hay cliente | sí, a los 30 días |
| Token de cuenta filtrado | baja con sintéticos (cuenta sin nada ajeno, 7 días); crítica con datos reales | baja | sí: se revoca |
| Recurso olvidado en la cuenta | baja | media (corrida cortada) | sí: `--borra` |
| Factura de un plan de pago | media | nula en el plan gratuito | sí, con límite de gasto |

## 4. Mitigaciones

- **Solo sintéticos**: los tenants de la medición salen de Golfo Norte (ficticia), como toda la plataforma.
- **Cuenta aparte**: el guion exige que el token alcance una sola cuenta y que esa cuenta no tenga recursos sin el
  prefijo; la «Default account» de la mesa del experto no pasa (`exigeCuentaVacia`, probada con contraprueba).
- **Borrar lo que se crea**: cada recurso se anota antes de crearse, se borra al terminar y, si la corrida se corta,
  `--borra` lo limpia; un nombre sin el prefijo no se borra aunque esté anotado (probado). La corrida del 2026-11-28
  dejó la cuenta vacía según Cloudflare, y la URL pública respondía 404.
- **Por binding**: ni un cliente, ni un CLI, ni un MCP reciben el token de cuenta; el Worker atiende por binding.
- **Telemetría apagada** en Miniflare y en el Worker; se revisa en cada versión nueva de wrangler o Miniflare.
- **Salida probada**: las mismas respuestas en D1 y en SQLite desde el mismo `release.json` (emulación,
  `operacion-9-salida-y-baja.md`), así que dejar Cloudflare no cambia ninguna cifra. En la cuenta real está sin medir:
  `cli-borde-real` ya la compara (RF-49), y entra en la próxima medición.
- **El token se revoca al terminar** cada medición; si no, caduca a los 7 días.

## 5. Decisión

**Mitigar, con datos sintéticos.** Cloudflare queda como modo del borde de `tools/plataforma` para tenants sintéticos,
en una cuenta del laboratorio sin recursos ajenos, por binding y con la telemetría apagada. Cada medición borra lo que
crea, y su token se revoca al terminar.

**No se autoriza**: ningún dato que no sea sintético; `oraculo_sincronizar_cloudflare`; un token de cuenta en manos de
un cliente, un CLI o un MCP; R2 o un plan de pago sin medirlos antes.

**Para un cliente** hace falta otra revisión de esta AISIA, antes de cargar nada. Como mínimo: que el cliente, que
responde por los datos de sus empleados y clientes, acepte por contrato la jurisdicción `us` y los 30 días de Time
Travel; que su aviso de privacidad cubra la transferencia; la revisión legal de la LFPDPPP (fuera de la spec 019); un
IdP real; R2, el coste y el plan medidos, y un límite de gasto. Una transferencia sin eso daña a terceros que no
firman, y ninguna firma del laboratorio la cubre (límite de C5). Lo que no puede salir de México va en el modo en su red.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-28
