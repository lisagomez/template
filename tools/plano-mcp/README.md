# plano-mcp

Plano para agentes (spec 016, fase 8 del PRP-015): un **servidor MCP** por stdio y el **CLI `plano`**, los dos sobre las
mismas rutas de la app que usa la pantalla (`/api/landing-pages/…`), con la credencial de un agente de **un solo
negocio**. Sin más dependencias que zod; Node ≥ 22.18 corre los `.ts` tal cual.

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

Conéctalo a un agente **sin terminal ni ejecución de código en la misma sesión** (C3 de la entrada de agentes,
recomendación 3): lo que devuelve Plano lo escriben personas del cliente.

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
