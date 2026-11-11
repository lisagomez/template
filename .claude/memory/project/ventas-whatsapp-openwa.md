# Puerta de salida de OpenWA

**Al día al:** 2026-10-29

> Puerta de salida de OpenWA (API de OpenWA 0.25.0 sobre el BSP oficial) construida el 20/10 en worktree puerta-openwa; rama sin push hasta el 29/10 (ese día subió a GitHub como respaldo, sin PR); C3/CDC sin firmar
>
> Su línea del índice decía: 20/10: API de OpenWA 0.25.0 sobre el BSP; rama ventas/puerta-openwa en GitHub como respaldo desde el 29/10, sin PR (e7aa490, validate 32/32; worktree borrado ese día); criterio 201/201 + OPTIONS/HEAD aparte; C3/CDC sin firmar; falta AISIA por OW-10

Goal construido el 2026-10-20 en el worktree `.claude/worktrees/puerta-openwa`, rama `ventas/puerta-openwa`
(commits `d21c474`, `f2b376b` y `e7aa490`, **sin push**; validate 32/32 tras el commit, árbol `42ed36f8c502`). Spec, reporte,
capturas y las propuestas **sin firmar** de C3 (OW-1…OW-15) y CDC están en `docs/goals/ventas-whatsapp-puerta-openwa*`.

**Why:** que quien usa OpenWA (WhatsApp Web/Baileys, no oficial) migre a la Cloud API cambiando solo URL y llave;
lo imposible contesta 501 con alternativa, nunca se simula. Compatible con la API de OpenWA, no es OpenWA.

**How to apply:**
- Un criterio fijado se mide TAL COMO se fijó: «201/201» eran las GET/POST/PUT/PATCH/DELETE del contrato; las 2
  OPTIONS/HEAD que aparecieron después van como hallazgo aparte. Encabezar con 203/203 lo leyó el evaluador como
  cambiar la cifra después de medir (20/10).
- Lo que falta lo destraba el laboratorio: firmar C3 y CDC (pegar el CDC en la bitácora y borrar la propuesta),
  revisar la AISIA de ventas por OW-10 (los mensajes salen al integrador), verificar la sobrescritura del callback por
  WABA (OW-15) en el primer alta real, y el push/PR con `!`.
- Pendientes técnicos declarados: SSRF por https a red interna (OW-4), estado en memoria, frontera de 40/h ficticia.
- Relacionado: [ventas-ia-waba-goal](../project/ventas-whatsapp.md), [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md), [push-y-pr-van-con-bang](../feedback/push-y-pr-van-con-bang.md).
