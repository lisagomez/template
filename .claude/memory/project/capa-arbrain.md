# Capa Arbrain: mergeada en #283

**Al día al:** 2026-11-12

> 25/10: goal en GRAFO (toda herramienta/app/producto se siente como Arbrain); CONSTRUIDO el 25/10 en worktree capa-arbrain, rama capa/arbrain, 2 commits, en GitHub desde el 25/10 (push del laboratorio), PR #283 abierto (sin merge: falta firmar el CDC); CDC FIRMADO el 26/10 (capa A basta, `b956ef7`) y MERGEADO en #283 (`b8274e7`, 26/10); C3 de las instancias FIRMADO el 26/10 (alcance: solo contenedores) y MERGEADO en #284 (`56592f9`); C4 de la voz FIRMADO el 26/10 (ajustado al código antes de firmar) y MERGEADO en #285 (`5114c0e`); AISIA 14 parte 1 FIRMADA el 26/10 (`eebd4d6`) y MERGEADA en #286 (`0591f5c`, 27/10); parte 2 (conteos) propuesta
>
> Su línea del índice decía: 26/10: CDC firmado y MERGEADO (`b8274e7`); worktree y ramas borrados; 62/63 rutas, enchufes 23/23 en validate; voz parcial (acuse 630/646 ms, lentitud no atribuida); CDC firmado (`b956ef7`); C3 firmado y mergeado en #284; C4 firmado y mergeado en #285; AISIA 14 parte 1 firmada y mergeada en #286, parte 2 propuesta

El 2026-10-25 se compiló con `/goal-compiler` la **capa Arbrain**. El spec está en `docs/goals/capa-arbrain.md` y el grafo en
`docs/goals/capa-arbrain-grafo.json`, los dos sin commit en `main`. El bloque `/goal` (2409 caracteres) quedó en el scratchpad
de esa sesión. Se lanzó el mismo 25/10 (ver abajo).

Lo que decidió el laboratorio, en tres pasos:
1. Base «agente + cerebro»: ningún producto depende en ejecución del Arbrain personal.
2. El Arbrain personal vive en un VPS, con Cloudflare (túnel más Access) como puerta. Containers queda descartado por el disco efímero.
3. **Las herramientas y apps son modulares e intercambiables para armar productos nuevos.** Cada una se siente como Arbrain:
   lleva la funcionalidad de Arbrain más lo que el módulo ya construyó (ranuras). Intercambiar un módulo no toca la capa.

Por defecto, y el laboratorio lo puede cambiar: el VPS es otro, no el Hetzner de Hermes y el ERP, y encenderlo es una fase aparte.

Ampliado el mismo 25/10. El bloque pasó a 2967 caracteres y el plan a 7 fases.
- **Dos instancias del Arbrain personal:** una en Windows y otra en el VPS. Tailscale une las máquinas y Cloudflare con Access
  es la puerta desde un navegador. Un job sincroniza **solo el cerebro** (git). La carpeta de datos de la app no se sincroniza:
  lo dice el propio Arbrain.
- **Primer caso real: la mesa del experto.** Al cerebro personal solo le llegan conteos y enlaces, y el contenido entra al repo
  solo al exportar para un PRP.
- **El experto no habla con el Levy del laboratorio:** tiene la ranura de conversación de la mesa, sin LLM en el HECHO.
- **Voz:** nuestra voz se alinea con la de Arbrain, con motores locales por defecto, el acuse inmediato de Arbrain, el enchufe
  `/v1/audio` compatible con OpenAI y la nube como adaptador opcional. Se mide contra la base del 16/10.

**Construido el 25/10** (sesión 73881a62, cortada a las 10:17 por un reinicio de la WSL; retomada en 45f931c2).
Worktree `.claude/worktrees/capa-arbrain`, rama `capa/arbrain` desde `origin/main` 4b446fb, **un solo commit** (los
commits se juntaron para sacar de la historia tres hex de 64 y una ruta que `audita:secretos` cazaba: no eran secretos).
Encima va `d682617` (cifras del validate, 34/34 sobre árbol 88a767d0826d). Push hecho por el laboratorio
el 25/10 con `!`; PR #283 abierto por el laboratorio el mismo día (`! bash` de un script: el comando largo
se partió al pegarlo). El punto 5 de `cdc-capa.md` dice
61/62 y debe decir 62/63: corregirlo en el commit de la firma.
- Verde: firma v0.2.10, capa (33 pruebas, empaqueta), enchufes 23/23 (gate `verifica:enchufes` en validate), recorrido
  62/63 con 0 errores (brecha `/buzon/[pyme]` decidida por el laboratorio el 25/10), Recepción y recomposición
  (árbol de tools/capa 8019a63e intacto), mesa (nada sale), instancias 69/69, resumen, skill.
- Voz parcial: acuse 630 ms (en calma) / 646 (cargada); órdenes y reacción del «para» más lentas que la base, NO
  atribuidas (el control sin acuse dio órdenes de 1573 ms con el mismo código: la máquina deriva >2x); enrutador 71,6 %
  en corpus D (caída declarada); con Silero, «para» sobre el acuse falla 2/8.
- **CDC firmado el 26/10** por el laboratorio (capa A basta) con el diff del padrón delante; entrada en la bitácora
  del worktree, commit `b956ef7` (borra `cdc-capa.md`); validate 34/34 local y en el CI; **mergeado en #283 el 26/10
  (`b8274e7`)**. Worktree y ramas (local y remota) BORRADOS el 26/10 a pedido del laboratorio; las capturas del recorrido
  se regeneran con `scripts/capa/recorrido.ts`. C3 de las instancias firmado el 26/10 (`sed --follow-symlinks` por
  un enlace `~/c3.md`; alcance: solo contenedores, encender lo real pide revisión), mergeado en #284 (`56592f9`, 26/10); rama y worktree
  c3-instancias BORRADOS el mismo día (los `!` del laboratorio: el clasificador negó el borrado tras un «continua»). C4 de la voz firmado y mergeado en #285 (`5114c0e`); worktree c4-voz-nube y sus ramas BORRADOS el 27/10. **Revisión 14 de la AISIA, parte 1** (la conversación de la mesa, sin modelo) firmada el 26/10 (fecha elegida por el laboratorio): worktree `aisia-14`, rama `soporte/aisia-14-conversacion`, borrador `925094d` + firma `eebd4d6`, matriz 333/333 (59 min), validate 34/34; push y PR #286 por el laboratorio, MERGEADO el 27/10 (`0591f5c`); worktree aisia-14 y sus ramas BORRADOS el 27/10 (pedido explícito). La parte 2 (conteos hacia el cerebro) se llama así porque el C3 firmado dice «la revisión 14» para los conteos. Sin firmar siguen en `docs/goals/capa-arbrain-propuestas/`: la nota de la parte 2, skill y global. **Ojo**: el código de la conversación ya está en `main`; el próximo deploy de la mesa la sube. Reporte y post-mortem: `docs/goals/capa-arbrain-evidencia/decisiones.md`.

**La skill que la sigue, 2026-11-12:** `actualizar-capa` entró a `main` con su CDC firmado (capa A basta) en el #302
(`713e8c7`); el laboratorio devolvió «revisa Arbrain» a la `description` antes de firmar. Contra el Arbrain real
(11/11): firma OK de la v0.2.26 y la capa sigue en la v0.2.10. Subir es su propio CDC, que nadie ha pedido: cambian 110 de
270 archivos en 69 de 93 piezas, con 13 alertas. La skill lo vuelve a mirar en vivo.

**Why:** existen tres copias divergentes de las skills de Arbrain (proyecto, global y upstream). Además, el instalador
oficial se detiene en WSL, y Arbrain saca versiones a diario (11 entre el 21 y el 24/10).

**How to apply:** si el laboratorio habla de Arbrain, de «que se sienta como Arbrain» o de la skill que lo actualiza,
empezar por ese spec. Al terminar el goal toca el post-mortem al grafo. Relacionado: [business-logic-por-producto](../project/business-logic-por-producto.md),
[firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md), [rama-nueva-con-otra-sesion-activa](../feedback/rama-nueva-en-worktree.md), [validate-en-worktree](../feedback/validate-en-worktree.md).
