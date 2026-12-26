# Plan 036 — Vendedor con IA en WhatsApp para pymes (fases 0 a 3, en el laboratorio)

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe lo que entró a `main` por el
> #195 y el #198 (2026-10-01), con las decisiones y su porqué tal como las cuenta
> `tools/ventas-whatsapp/piloto/REPORTE.md` §1. Lo que cambió después se dice en su sitio.

## Dónde vive

| Pieza | Ruta | Qué lleva |
|---|---|---|
| Núcleo | `tools/ventas-whatsapp/` (`@tu-scope/ventas-whatsapp` 0.1.0, sin dependencias, Node ≥ 22.18) | `meta/` (firma, webhook, Graph, mensajes, tarifas, cronómetro), `agente/` (orquestador, barreras, frontera, optimización, modelos, modelo A2A), `dominios/` (catálogo, citas, números, pagos, pedidos, soporte, ventas), `atribucion/` (dominio y tablero), `flows/` (cifrado, endpoint, token), `bsp/` (alta, liga, facturación), `trazabilidad/cadena.ts`, `almacen/`, `vendedor.ts` |
| Entradas | `exports` del `package.json` | `.`, `./simulador`, `./laboratorio`, `./almacen-archivo`, `./a2a` (esta pide `@a2a-js/sdk` como peer opcional) |
| Simuladores | `src/simulador/` | Meta (Graph API, webhooks firmados, CAPI, Administrador de anuncios, alta de números, Embedded Signup), cliente final y procesador de pagos; `http.ts` los sirve por HTTP para la app |
| Laboratorio | `src/laboratorio/` | casos, adversarial, métricas contra compuertas, circuito, transcripción, roadmaps generados |
| Flows | `flows/*.json` | `lead` (estático), `entrega`, `reserva`, `checkout` (dinámicos) |
| Esquema | `migraciones/propuesta-ventas-whatsapp.sql` | 12 tablas, `inquilino_id` y RLS en todas; fuera de `supabase/migrations/` a propósito: nada lo aplica |
| Paquete del piloto | `piloto/` | C3 y C4 en borrador, propuesta de CDC del routing, decisiones abiertas, casos A2A por propósito, revisión del grafo, roadmaps, reporte |
| App | `src/features/ventas-whatsapp/` | componentes del panel, del laboratorio y de la plataforma; `services/servidor/` (configuración con Zod, runtime, puerta) |
| Páginas | `src/app/(main)/ventas-whatsapp`, `laboratorio-ventas-whatsapp`, `plataforma-ventas-whatsapp` | bandeja y tablero del dueño; laboratorio; altas, pool y factura (solo en el laboratorio, con su token) |
| Rutas | `src/app/api/ventas-whatsapp/` | `webhook`, `flows`, `pagos`, `panel`, `plataforma`, `a2a/[dominio]` y su `.well-known/agent-card.json` |
| Grafo | `docs/grafos/ventas-ia-waba.json` | grafo del producto (segunda vuelta) |

## Decisiones (las que cuestan si se olvidan)

| Decisión | Por qué |
|---|---|
| Núcleo sin dependencias y app aparte | Contrato de la casa (`docs/EMPAQUETAR-HERRAMIENTA.md`); lo que pide el SDK de A2A va en `./a2a` |
| Todo se inyecta (almacén, transporte, procesador, modelo, reloj, ids, cola) | El laboratorio y producción corren el mismo código; P-01, P-02 y P-03 quedan detrás de una interfaz sin decidirse en código |
| Simulador de Meta propio, con cita por forma y «SUPUESTO» en lo no verificado | No hay sandbox oficial que cubra coexistencia, precios de 2026, CTWA y CAPI juntos |
| El LLM vive en el orquestador; los dominios son deterministas | Cobrar, reservar, atribuir o conciliar no necesitan modelo: menos tokens y menos superficie para alucinar. La fuente proponía un cerebro por dominio |
| Lo estructurado no pasa por el modelo | Botones, carrito y Flows van directo a los dominios; solo el texto libre llama al LLM |
| Barreras en código antes y después del modelo; el traspaso tampoco depende del modelo | Un modelo que ignora sus instrucciones no se salta un `if` (política de AI Providers de WhatsApp) |
| Enrutador determinista antes del modelo (segunda vuelta) | El patrón de TypeSafe sin TypeSafe (D-01): −86,4 % de tokens en el A/B |
| Cola durable antes del 200 | Meta no reintenta lo que ya acusó |
| Pago confirmado solo si el monto cuadra; sobre el umbral decide el dueño | Es dinero de un tercero: no se acepta con firma |
| Ledger de conversiones con `event_id` = `<pedido>:Purchase` | Compuerta de la fase 3: un pedido nunca se cuenta dos veces |
| Ventana de atribución de 7 días | Sin ella, un cliente que vuelve un mes después se atribuye al anuncio viejo |
| Id de conversación = HMAC del teléfono (segunda vuelta) | La prueba de la cadena encontró el teléfono viajando en el `contextId` de A2A y en las trazas |
| Cadena de hashes por inquilino con anclas Merkle firmadas con Ed25519 | Detecta alteración, borrado y reescritura; el borrado ARCO del texto no la rompe porque guarda huellas |
| Almacén JSON en la app y esquema Postgres como propuesta validada en PGlite | La base compartida no se toca; aplicar una migración es irreversible: gate humano |
| Frontera del número antes del agente (cuarta vuelta) | Cierra la brecha del C3 de la granja de números (denial-of-wallet) |
| Origen del alta más estricto que la muestra de Meta | `endsWith('facebook.com')` deja pasar `evilfacebook.com` |

## A2A

Sigue la spec `.claude/specs/005-a2a-interoperabilidad/` y no la repite. `src/a2a/pasarela.ts` monta `pedidos` y
`atribucion` con el SDK oficial (`DefaultRequestHandler` y `JsonRpcTransportHandler`); la Agent Card va firmada
(ES256, JWS sobre JCS) y `src/a2a/cliente.ts` la verifica antes de delegar. El token de cliente es un HMAC propio con
vencimiento, inquilino, dominios y skills: es el mínimo de autenticación que pide la 005 (RF-9), y OAuth 2.0 client
credentials queda para producción. La pasarela es local; exponerla a un partner o a internet es gate humano (005,
RF-12), y la ruta responde 503 si la pasarela no está configurada.

**Después del goal**: el SDK subió de 1.1.0 a 1.3.0 por el CDC del 2026-11-20 (`.claude/gobernanza/BITACORA-CDC.md`);
el `package.json` de la herramienta y la raíz lo pinean exacto, pero los comentarios de `pasarela.ts` y `a2a/index.ts`
siguen diciendo 1.1.0.

## Canal real: C3, C4 y gate humano

- **Modelo de amenazas (C3)**: `tools/ventas-whatsapp/piloto/C3-modelo-de-amenazas-BORRADOR.md`, **sin firmar**. Nueve
  activos, nueve fronteras, ocho atacantes (O1 a O9, sin O5) y la tabla de controles con su brecha abierta.
- **AISIA (C4)**: `tools/ventas-whatsapp/piloto/C4-AISIA-BORRADOR.md`, **sin firmar**. No hay AISIA firmada de este
  sistema en `.claude/gobernanza/`; el precedente del terreno es `AISIA-asesor-ventas-fase0.md`, que es de otro sistema.
- **Gate humano en el código**: `src/features/ventas-whatsapp/services/servidor/configuracion.ts` no arranca el canal
  si `VENTAS_WA_GRAPH_URL` apunta a un host que termina en `facebook.com` y `VENTAS_WA_C3_C4_FIRMADOS` no vale `1`.
  Es una declaración en el entorno, no la verificación de las firmas, y no cubre un BSP con otro dominio. No tiene
  prueba automática.
- **Lo que falta para el primer número**: el checklist de 13 pasos de `piloto/DECISIONES-ABIERTAS.md`, que empieza por
  firmar C3 y C4.

## CDC pendiente

La clase `agente-ventas-whatsapp` no está en `.claude/routing-modelos.json`: la propuesta de diff y la entrada de
bitácora en borrador viven en `piloto/CDC-routing-PROPUESTA.md`, sin aplicar ni firmar. Sin ese CDC el modelo real no
se enciende, a propósito.

## Pruebas y evidencia

- `cd tools/ventas-whatsapp && npm run prueba` (`node --test pruebas/*.ts` contra `dist/`): 98 en verde el 2026-12-25,
  una de ellas el archivo de ayudas. El README dice 96: es el conteo del CDC del 2026-11-20, antes de las dos de L10
  que trajo el glosario de Meta (2026-12-04). Entran al `validate` de la raíz por `prueba:tools`.
- Evidencia por HTTP y capturas en escritorio (1440 px) y celular (390 px):
  `npm run build && node tools/ventas-whatsapp/e2e/capturas.mjs`. Escribe en `.datos/capturas-ventas-whatsapp/`, fuera
  de git.
- Los roadmaps se regeneran con `node tools/ventas-whatsapp/e2e/genera-roadmaps.mjs` y una prueba exige que el papel
  coincida con el código.

## Cambios después del goal, en `main`

- 2026-11-20: `@a2a-js/sdk` 1.3.0 (CDC firmado).
- 2026-12-04: el tablero y el simulador importan sus cifras de Meta de `@tu-scope/glosario-meta` (peer 0.1.0); la
  prueba L10 lista con su porqué cada cifra que cambió.
- Banner de artefactos generados (CDC D-SS-9) y capturas en WebP sin pérdida.

## Lo que estorbaría las fases 4 y 5 (del reporte, §7)

El almacén JSON (para 10 o más pymes, Postgres con la propuesta de esquema), la hora local con desfase fijo (zona
IANA), el catálogo en una hoja por pyme (Commerce Manager por API), un solo proceso (la cola durable ya separa recibir
de procesar) y el agente único en el orquestador (un dominio fiscal entraría como un agente A2A más).
