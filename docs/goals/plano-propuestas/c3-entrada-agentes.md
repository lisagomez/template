# Propuesta de modelo de amenazas (C3) — La entrada de agentes por MCP y por CLI

> Redactada por el agente el 2026-11-14, en la fase 8 del PRP-015 (Plano), rama `landing/plano-spec`. **Sin firmar.** Al
> firmar, el laboratorio la pasa a `docs/goals/plano-c3-entrada-agentes.md` con su firma y este archivo se borra.
> Revisión: antes de dar una credencial para un cliente real, al abrir a los agentes una acción nueva, al conectar Plano
> a un agente con otras herramientas, o tras un incidente.
>
> Control **C3**, sobre la plantilla `.claude/gobernanza/plantillas/modelo-amenazas.md`. Hermanos: el C3 de la subida,
> el del render y el del proceso de medios. La AISIA del flujo agent-first sobre el formulario
> (`docs/goals/plano-aisia-agent-first.md`) ya decidió que ningún agente ve los datos de los visitantes (RF-65).
>
> **Qué abre la firma**: dar credenciales en el laboratorio, a agentes que opera el laboratorio, para los clientes
> sintéticos y Turno 25.

**Decisión del laboratorio que esto supone** (2026-11-14): la credencial la da solo el laboratorio, para un solo
negocio; la revoca, al instante, el laboratorio o alguien del negocio con permiso de aprobar; el negocio ve la bitácora.

**Activos que toca** (por daño): lo que un negocio dice en sus páginas (y lo que se publicaría con ellas); su dinero y el
del laboratorio (cada borrador, reescritura o video gasta); los datos de los visitantes, que no deben llegar a ningún
agente; la credencial misma.

**Fronteras que cruza** (entrada NO confiable): cada petición que llega a la app con `Authorization: Bearer plano_ag_…`
(de un agente, o de quien le robó la credencial); lo que Plano le devuelve al agente (textos de la página, comentarios de
personas, hallazgos del Supervisor), que entra al contexto de un modelo ajeno.

**Cómo está hecho** (construido y probado en la fase 8):
- **Una credencial, un negocio.** 256 bits al azar con el prefijo `plano_ag_`; se muestra una vez (respuesta con
  `no-store`) y se guarda su huella SHA-256 (`lp_credencial_agente` en la base, `.agentes.json` 0600 en el laboratorio).
  A lo más diez vivas por negocio.
- **Un solo camino.** El agente llama a las mismas rutas de la app que la pantalla. La app no guarda ni reenvía la
  credencial: firma su huella para la galería (`x-plano-agente`, HMAC con la llave de la galería, un minuto, para ese
  método y esa ruta, con otra clase de sello que la de una persona).
- **La galería decide.** Busca la credencial por la huella; revocada o inexistente, 401. La limita a su negocio (lo de
  otro, 404) y a una **lista cerrada** (`servicios/entrada-agente.ts`): ver, generar, abrir, ajustar, pedir reescritura,
  comparar, comentar, pedir revisión, pedir video, y leer la marca y las fotos para eso. Lo demás, 403 con su nombre.
  Los servicios vuelven a comprobar lo suyo (aprobar, publicar, cerrar comentarios, subir fotos, encender servicios,
  contactos: 403 a un agente aunque la lista fallara).
- **Todo queda.** Cada petición, también la rechazada y la de una credencial revocada, entra a la bitácora del negocio
  con su acción, su objeto, su resultado y su hora, antes de que termine la respuesta. Nadie la escribe a mano ni la
  cambia (en la base, sin privilegios; en el laboratorio, 0600).
- **En la base**, el rol `lp_agente` solo ejecuta `lp_agente_api` (buscar la credencial y anotar, las dos con la huella);
  no lee ninguna tabla, tampoco `lp_contacto`, ni ejecuta nada de `public`. Diez siembras lo prueban.

## Amenazas y controles

| # | Amenaza | Control | Brecha que queda |
|---|---|---|---|
| A-1 | **Una credencial robada** (O6: del entorno del agente, de un registro, de una pantalla) | Sirve para un solo negocio; no aprueba, no publica, no entrega videos ni ve contactos; se revoca al instante (la siguiente petición, 401); cada acción queda en la bitácora del negocio con su credencial. Probado por MCP, CLI y a mano | **Hasta que se revoca**, quien la tenga genera, ajusta, comenta y pide videos de ese negocio, y gasta hasta sus topes. **No vence sola** (recomendación 1) |
| A-2 | **La credencial se filtra por Plano** | La galería nunca la ve (solo su huella); la app no la registra; `plano` no la imprime en la salida, en errores ni en la ayuda (probado); la respuesta que la da va con `no-store` | Se muestra una vez en la pantalla de quien la da, y queda en la configuración del agente |
| A-3 | **El agente sale de su lista** (aprobar, publicar, entregar un video, contactos, permisos, credenciales) | Tres capas: la lista cerrada, la comprobación de cada servicio y, en la base, un rol sin tablas. Las herramientas MCP y los comandos ni los ofrecen. Probado: los tres prohibidos, 403 y en la bitácora | — |
| A-4 | **Lo de un negocio le llega a otro** | La credencial es de un negocio y su identidad solo es miembro de ese; lo de otro responde 404 (y queda). Probado por la galería, por MCP, por CLI y por la app de verdad | — |
| A-5 | **Alguien se hace pasar por un agente ante la galería** | La galería solo escucha en 127.0.0.1, rechaza `Origin` y otro `Host`, y exige el sello de la app con la llave de la galería; el de una persona no vale como el de un agente (probado) | Quien tenga la llave de la galería (el usuario de la máquina) firma lo que quiera, como hoy con las personas |
| A-6 | **Lo que Plano le devuelve dirige al agente** (inyección: un comentario o un texto de la página con órdenes) | El agente no puede hacer en Plano nada fuera de su lista, la siga o no; las descripciones de las herramientas dicen que propone y que una persona aprueba | **Fuera de Plano**, el agente hace lo que le permitan sus otras herramientas: si es uno con terminal o ejecución de código (Hermes en su canal de Telegram las tiene), un texto de una página podría pedirle algo allí (recomendación 3) |
| A-7 | **Un agente en bucle** (gasto, o la bitácora creciendo sin fin) | Los mismos topes de gasto por negocio que la pantalla (RF-18, RF-59) y los del video; la pantalla muestra las últimas 200 filas | **No hay tope de peticiones por credencial**; en el laboratorio la bitácora es un archivo que se reescribe entero en cada acción (recomendación 2) |
| A-8 | **Una acción sin constancia** | La constancia se escribe antes de terminar la respuesta | Si escribirla falla, la acción ya se hizo: queda en la salida de errores de la galería, no en la bitácora |
| A-9 | **Adivinar o tantear credenciales** | 256 bits; la forma se comprueba en la app y en el proxy; una que no existe y una revocada contestan igual de corto | — |
| A-10 | **Una página de otro origen usa la credencial** (CSRF) | Va en `Authorization`, no en una cookie: el navegador no la manda solo, y sin CORS no sale de otro origen. El proxy deja pasar sin sesión solo esa forma exacta y solo en `/api/landing-pages` | — |
| A-11 | **La credencial viaja en claro** | `plano` solo la manda por `https`, o por `http` a esta misma máquina (probado) | — |

## Salida del perímetro (C4)

Lo que Plano le devuelve a un agente (las páginas, los comentarios, la marca, los hallazgos) llega al modelo de ese
agente y a su proveedor. Es la misma clase de contenido que hoy ya sale al modelo del trío con OpenRouter, y el agente lo
opera el laboratorio. Los datos de los visitantes no salen: ningún agente los ve (RF-65, probado en la galería, en la
lista y en la base). **No pide una AISIA nueva**; si un cliente quiere conectar su propio agente, sí.

## Lo que decide el laboratorio al firmar

1. **Que las credenciales venzan.** *Recomendación: que venzan a los 90 días*, con aviso en «Personas y permisos» la
   semana antes; hoy no vencen. Se construye antes de dar una para un cliente real.
2. **Un tope de peticiones por credencial y la bitácora en el servidor.** *Recomendación: 600 peticiones por hora por
   credencial* (al pasarlo, 429 y queda en la bitácora), y antes de un cliente real la bitácora en la base, con su
   respaldo, en lugar del archivo del laboratorio.
3. **A qué agentes se conecta Plano.** *Recomendación: solo a agentes sin terminal ni ejecución de código en la misma
   sesión* (en Hermes, un perfil aparte con solo el MCP de Plano, nunca el canal de Telegram con terminal), porque lo que
   devuelve Plano lo escriben personas del cliente.

Firmada por: ____________  Rol: ____________  Fecha: ____________
