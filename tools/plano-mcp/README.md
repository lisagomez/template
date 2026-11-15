# plano-mcp

Plano para agentes (spec 016, fase 8 del PRP-015): un **servidor MCP** por stdio y el **CLI `plano`**, los dos sobre las
mismas rutas de la app que usa la pantalla (`/api/landing-pages/…`), con la credencial de un agente de **un solo
negocio**. Sin más dependencias que zod; Node ≥ 22.18 corre los `.ts` tal cual.

## Qué hace

- **Un servidor MCP por stdio** (`src/mcp.ts`, `plano mcp`): JSON-RPC 2.0 de una línea por mensaje (`initialize`,
  `ping`, `tools/list`, `tools/call`), con doce herramientas. Un error de Plano vuelve como resultado con `isError` y su
  motivo en palabras.
- **El CLI `plano`** (`src/cli.ts`): las mismas doce, como comandos, con su salida en JSON y un código de salida.
- **Un cliente** (`src/cliente.ts`) que solo conoce las rutas `/api/landing-pages/…` de la app y la credencial del
  entorno. Las herramientas (`src/herramientas.ts`) validan cada entrada con zod (el mismo esquema que anuncia el
  servidor) y resumen lo que vuelve, sin las direcciones internas de la galería.
- **Lo que no hace**: no aprueba, no publica, no descarga ni entrega videos, no ve contactos ni toca permisos,
  credenciales, servicios, fotos o la marca; tampoco decide nada: lo que puede la credencial lo decide Plano. No guarda
  nada ni habla con la galería, la base o el trío directamente.

## Casos de uso

- **El laboratorio deja a un agente (Hermes, Claude Code) trabajar un negocio**: le da una credencial de ese negocio, el
  agente genera borradores desde un brief, los ajusta y pide la revisión y el video, y una persona aprueba y publica.
- **Un guion o una tarea programada** usa el CLI para pedir la revisión de todas las páginas de un negocio o encargar sus
  videos, con la misma bitácora.
- **El negocio revisa qué hizo un agente**: en «Personas y permisos», sección «Agentes», ve cada petición con su
  resultado y revoca la credencial si algo no le gusta.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`), que corre los `.ts` quitándoles los tipos, sin compilar.
- **Dependencias del sistema**: ninguna. Del repo, zod 4 (la de la raíz).
- **CPU, GPU y memoria**: medido el 2026-11-14, el CLI arranca en 0,13 s con 82 MB de memoria; un proceso por agente
  conectado, sin GPU. Lo pesado (el trío, el Supervisor en Chromium, el render del video) corre en el laboratorio.
- **Servicios externos**: ninguno propio; habla solo con la app de Plano (`PLANO_URL`).
- **Variables de entorno**: `PLANO_CREDENCIAL` (obligatoria; nunca se imprime) y `PLANO_URL` (por omisión
  `http://localhost:3000`; fuera de esta máquina, solo `https`).
- **Almacenamiento**: ninguno. Lo que hace el agente queda en Plano (versiones, comentarios, la bitácora del negocio).
- **Salida del perímetro (C4)**: lo que Plano devuelve (páginas, comentarios, marca, hallazgos) llega al modelo del
  agente que se conecte; los datos de los visitantes, nunca (RF-65). Ver el C3 de la entrada de agentes.

## Lo que puede un agente, y lo que no

Puede (RF-58), en su negocio: ver sus páginas, generar borradores desde un brief, abrir una página, ajustar un texto,
pedir al trío que reescriba una sección, comparar versiones, comentar, pedir la revisión del Supervisor y pedir un
video. Lo que hace lleva el nombre de su credencial (RF-17).

No puede (RF-60, RF-65): aprobar, publicar ni descargar o entregar un video; ver los contactos que dejan los visitantes;
tocar permisos, credenciales, servicios externos, fotos o la marca; cerrar comentarios. Esas acciones **no están** entre
las herramientas, y si alguien las pide a mano con la credencial, Plano las rechaza (403) y las deja en la bitácora del
negocio.

Todo lo decide Plano con la credencial: la galería la busca por su huella, la limita a su negocio y a una lista cerrada
(`tools/landing-nicho/servicios/entrada-agente.ts`), aplica los mismos permisos, Supervisor y topes que a la pantalla
(RF-59) y anota cada petición con su resultado (RF-63). Revocada, la siguiente petición es 401 (RF-62).

## La credencial

La da **solo el laboratorio**, en «Personas y permisos» de cada negocio, sección «Agentes» (decisión del 2026-11-14). El
secreto (`plano_ag_…`, 256 bits) se muestra una vez; Plano guarda solo su huella. La revoca, al instante, el laboratorio
o alguien del negocio con permiso de aprobar. El negocio ve ahí mismo lo que hizo cada agente.

`plano` la lee de `PLANO_CREDENCIAL` y nunca la imprime. `PLANO_URL` es la app (por omisión `http://localhost:3000`);
fuera de esta máquina, solo `https`.

## Conectarlo a un agente

Como servidor MCP por stdio, con la credencial en su entorno:

```json
{
  "mcpServers": {
    "plano": {
      "command": "node",
      "args": ["<repo>/tools/plano-mcp/src/cli.ts", "mcp"],
      "env": { "PLANO_URL": "http://localhost:3000", "PLANO_CREDENCIAL": "<la que dio el laboratorio>" }
    }
  }
}
```

Conéctalo solo a un agente **sin terminal ni ejecución de código en la misma sesión** (decisión 3 del C3 de la entrada de
agentes, firmado el 2026-11-14; en Hermes, un perfil aparte con solo este MCP, nunca el canal de Telegram): lo que
devuelve Plano lo escriben personas del cliente.

## El CLI

```
plano paginas
plano genera --nichos comedores-de-oficina --etapas descubre
plano pedido <pedido>
plano pagina <página>
plano ajusta <página> --base 1 --ruta bloques.0.titular --texto "…"
plano reescribe <página> <bloque>
plano compara <página> 1 2
plano comenta <página> "…" [--bloque 0]
plano revisa <página>
plano video <página> [--otra-idea]
plano videos <página>
plano mcp
```

Contesta en JSON. Salida: 0 hecho · 1 Plano dijo que no (el motivo, por la salida de errores) · 2 el comando o su
entrada no sirven.

## Pruebas y evidencia

- `npm run prueba`: el servidor MCP y el CLI como procesos aparte contra un laboratorio en proceso (la galería real con
  un puente que hace de app), sin red ni gasto.
- `node evidencia/agente-en-la-app.ts [--video] [--deja]`: con la app construida (`next start`), el trío con plantillas,
  el Supervisor en Chromium y, con `--video`, el trío del video. 28 de 28 el 2026-11-14.
