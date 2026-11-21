# AISIA — modo `cloudflare` del Oráculo y borde elástico (borrador, sin firma)

Formato de `.claude/gobernanza/plantillas/aisia.md`. Solo datos sintéticos hasta que esto se firme.

## 1. Partes afectadas
Las empresas cliente (sus datos fiscales y comerciales), sus empleados y clientes cuyos datos aparezcan en CFDI o
tablas, y Turno 25 como responsable del tratamiento frente a la LFPDPPP vigente desde el 21 de marzo de 2025.

## 2. Daños posibles SIN atacante
- **Residencia**: D1, Durable Objects, R2 y Containers no tienen jurisdicción México; los datos quedarían en `eu`,
  `fedramp` o `us`. Transferencia internacional que el aviso de privacidad del cliente debe cubrir.
- **Borrado no inmediato**: D1 guarda 30 días de Time Travel. El «limpiar sin rastro» del Oráculo y la caducidad de 90
  días dejan de ser inmediatos: una baja de tenant (ver la constancia del simulacro) tendría una ventana de 30 días en
  la que los datos siguen recuperables por el proveedor.
- **Credencial de cuenta**: un token con permiso D1 es de cuenta; en multitenant equivale a `service_role` (C7). El
  laboratorio NO lo usa: el borde lee por binding desde un Worker, con el tenant del token.
- **Telemetría del proveedor**: Miniflare 5 trae su telemetría encendida por defecto; en producción, Workers Logs y
  la observabilidad de Cloudflare guardan peticiones si no se apagan (`persist: false`).

## 3. Severidad × probabilidad × reversibilidad
| Daño | Severidad | Probabilidad | Reversible |
|---|---|---|---|
| Datos fuera de México sin cobertura en el aviso | alta | alta si se activa sin AISIA | no (ya se transfirió) |
| Baja no inmediata (Time Travel) | media | segura | sí, a los 30 días |
| Token de cuenta en un CLI o MCP del cliente | crítica | baja con el diseño por binding | no si se filtra |

## 4. Mitigaciones
Modo en su red para datos con residencia (F1, demostrado); en pool, solo datos que el aviso cubra; binding por tenant
y nunca la API REST desde un cliente; borrado en dos tiempos documentado en la constancia de baja; telemetría apagada.

## 5. Decisión
Pendiente del laboratorio. Lo demostrado vale para datos sintéticos en emulación local, no para una cuenta real.
