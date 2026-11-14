# Propuesta de CDC: Plano para agentes, por MCP y por el CLI `plano`, con credencial de un negocio y bitácora

> Redactada por el agente el 2026-11-14, en la fase 8 del PRP-015 (Plano), rama `landing/plano-spec`. Va **fuera** de
> la bitácora: al firmar, el laboratorio la pasa a `.claude/gobernanza/BITACORA-CDC.md` con su firma y este archivo se
> borra. El agente que hizo el cambio no corre la capa B.
>
> Radio: una superficie nueva para agentes de fuera (`tools/plano-mcp`: servidor MCP por stdio y CLI `plano`, doce
> herramientas con sus descripciones, que lee el modelo del agente); la entrada de agentes en la app y la galería (la
> credencial en `Authorization`, su firma para la galería y la lista cerrada `servicios/entrada-agente.ts`); una
> migración (`20261114100000_lp_plano_agentes.sql`, el rol `lp_agente`). Sin prompts, modelos ni ruteo del trío; sin
> `gates.json`. Va con el C3 de la entrada de agentes (`plano-propuestas/c3-entrada-agentes.md`), también sin firmar.

## Cambio

1. **La credencial** (decisión del laboratorio del 2026-11-14): la da solo el laboratorio, para un negocio, en «Personas
   y permisos» (sección «Agentes»); el secreto se ve una vez y se guarda su huella; la revoca el laboratorio o alguien del
   negocio con permiso de aprobar; el negocio ve la bitácora de cada agente.
2. **La entrada**: el agente llama a las rutas de la app con `Authorization: Bearer plano_ag_…`. El proxy la deja pasar
   sin sesión solo con esa forma y solo en `/api/landing-pages`; la app firma su huella para la galería; la galería la
   busca, la limita a su negocio y a la lista cerrada, y anota cada petición con su resultado.
3. **La lista cerrada** (`servicios/entrada-agente.ts`): abiertas, `lista`, `genera`, `lee-pedido`, `contesta`, `lee`,
   `ajusta`, `pide-reescritura`, `lee-lienzo`, `compara`, `comenta`, `pide-revision`, `lee-videos`, `pide-video`,
   `lee-fotos`, `lee-foto` y `lee-marca`. Cerradas con su nombre: `aprueba`, `aprueba-video`, `entrega-video` (cualquier
   archivo de un video, también el borrador), `publica`, `ve-contactos`, `credenciales`, `permisos`, `servicios`,
   `sube-foto`, `marca`, `cierra-comentario`, `guarda-seccion` y `duplica`; lo que no conoce, `otra`.
4. **Lo que hace un agente lleva su nombre** (RF-17): la versión que ajusta lleva el nombre de su credencial en `agente`
   (el autor es la credencial, `agente:<id>`), y su comentario también.
5. **`tools/plano-mcp`**: doce herramientas (`plano_paginas`, `plano_genera`, `plano_pedido`, `plano_contesta`,
   `plano_pagina`, `plano_ajusta`, `plano_reescribe`, `plano_compara`, `plano_comenta`, `plano_revisa`,
   `plano_pide_video`, `plano_videos`), las mismas como comandos del CLI. Cada entrada se valida con zod y el servidor
   anuncia ese mismo esquema; lo que vuelve se resume, sin las direcciones internas de la galería. Las instrucciones del
   servidor y las descripciones dicen que un agente propone y que aprobar, publicar y descargar un video lo hace una
   persona.

## Por qué

RF-58 a RF-63 y RF-65 (H9: «Como laboratorio quiero que un agente opere Plano por MCP o CLI con las mismas reglas que la
pantalla»), y la decisión 1 del PRP-015: un solo camino para personas y agentes, con los permisos, el Supervisor y los
topes aplicados en Plano y no en cada cliente.

## Demostrado (2026-11-14, en el worktree)

- `tools/landing-nicho`, 311 de 311: el escenario de las credenciales igual en archivo y en la base; la migración con sus
  garantías y diez siembras; la firma del agente (un minuto, su método y su ruta; la de una persona no vale); la lista
  cerrada; la galería entera con un agente: genera, lee, ajusta, comenta; aprobar, publicar, entregar un video,
  contactos y credenciales, 403; otro negocio, 404; revocada, 401; todo en la bitácora.
- `tools/plano-mcp`, 6 de 6: el servidor MCP y el CLI como procesos aparte contra la galería en proceso; la credencial no
  se imprime; sin TLS solo va a esta máquina.
- `evidencia/agente-en-la-app.ts`, 28 de 28, **con la app de verdad** (`next start`), el trío con plantillas, el
  Supervisor en Chromium y el trío del video: por MCP el agente genera (4 s), abre, ajusta, comenta, pide la revisión y
  el video; por CLI ve, abre y comenta; los tres prohibidos, 403; otro negocio, 404; revocada por alguien del negocio,
  401 por MCP y por CLI; la bitácora con cada paso.
- `npm run validate` completo por partes sobre `6ad03b2`: 37/37 gates activos en verde; `prueba:tools`, 25 suites y
  3 008 pruebas.

## Lo que cuesta o queda abierto

- **Visto al validarlo**: los negocios sintéticos usan fuentes del sistema sin archivo y el render del video solo usa las
  que trae la marca; su video se escala con «la familia «Georgia» no tiene archivo», lo pida una persona o un agente. Es
  de la fase 7; con Turno 25 rinde.
- El Supervisor rechazó la página que generó el agente con un solo nicho (`seo_completo`: no enlaza a los otros dos): es
  la regla de siempre, también para una persona.
- Las personas entran a «Agentes» con su sesión; esa pantalla compila y la llama la misma ruta que prueba la galería,
  pero **no la vi en un navegador** (en esta máquina la app no tiene sesión de Supabase).
- Lo del C3: las credenciales no vencen, no hay tope de peticiones por credencial y la bitácora del laboratorio es un
  archivo.

## Salida del perímetro (C4)

Lo que Plano le devuelve a un agente llega al modelo de ese agente: el contenido del negocio, como hoy al modelo del
trío. Los datos de los visitantes, nunca (RF-65). Ver el C3.

## Lo que decide el laboratorio al firmar

1. **La lista cerrada tal cual** (punto 3). *Recomendación: tal cual.* Abrir una acción más a los agentes es revisar este
   CDC.
2. **Las doce herramientas y sus descripciones tal cual.** *Recomendación: tal cual*; se ajustan con lo que hagan los
   primeros agentes conectados, revisando este CDC.
3. **El nombre de la credencial en lo que hace el agente** (punto 4). *Recomendación: tal cual.*

## Gate aplicado

- diff revisado ☐ (en el chat, en palabras, antes de pedir la firma);
- regresión ☐: las suites de `tools/landing-nicho` y `tools/plano-mcp`, la evidencia con la app y `npm run validate`
  completo;
- capa B: no aplica a un prompt del trío (no cambia ninguno); las descripciones las lee el modelo de un agente de fuera
  y no le abren nada que Plano no compruebe. «capa A basta»;
- aprobación humana ☐.

Firmada por: ____________  Rol: ____________  Fecha: ____________
