# Plataforma, el entregable de cada cliente — los dos bloques /goal

Se lanzan en orden, cada uno en una conversación limpia. El goal 2 solo arranca cuando el laboratorio escribió «aprobado» en `docs/goals/plataforma-entregable-aprobacion.md`. Se pega solo el bloque, nunca el spec. Medidos con `wc -m`: 2132 y 2133 caracteres (límite 4000).

## Goal 1 · El prototipo publicado

```
/goal Construye el GOAL 1 (el prototipo publicado) del spec /home/gsore/code/template/docs/goals/plataforma-entregable.md (grafo: docs/goals/plataforma-entregable-grafo.json). Léelo ENTERO, sigue las fases 1 a 4 de su plan y reafirma el objetivo antes de cada edición grande.
Outcome: la plataforma como herramienta con la que una agencia entrega a cada cliente su trabajo: workspaces con un agente que conversa, analiza con el Oráculo y el Estudio y propone, con comunicación clara, limpia y pulcra. Hoy, como prototipo navegable de alta fidelidad publicado en un enlace privado, e inventariado. No se codifica el producto.
Libertad técnica dentro de RESTRICCIONES; nada se reimplementa. Investiga 2-3 referencias antes de diseñar.
VALIDA tras cada cambio grande: npm run verifica:inventario && npm run verifica:productos && npm run verify:gobernanza + el chequeo del prototipo que declares en tu primer checkpoint; pega la salida.
HECHO cuando (el evaluador solo ve esta conversación: pega la evidencia):
- enlace privado pegado y comando para abrirlo en local
- capturas Playwright (escritorio y 375 px, claro y oscuro) de los seis recorridos del spec, con la marca de las dos agencias
- cifras regeneradas por comando desde los motores; prueba de cero cifras a mano con contraprueba en rojo
- tabla pantalla → RF de la spec 019
- activos, manifiesto blueprint y fila del índice, con verificadores en verde
- veredicto del revisor fresco: hallazgos cerrados o listados
- taskset -c 0-3 npm run validate en verde en el worktree tras el commit
- plantilla de aprobación vacía para el laboratorio; reporte: referencias, decisiones, lo que podría estar mal, lo que decide el laboratorio
RESTRICCIONES: worktree .claude/worktrees/plataforma-entregable, rama plataforma/entregable; la carpeta principal no se toca; sin push ni PR; solo datos sintéticos; solo sale el prototipo, como enlace privado; la spec 019 manda; no tocas el código del producto; no firmas CDC, AISIA ni C3.
RED DE SEGURIDAD: dato o nombre real, choque con un RF firmado, 3 rojos seguidos por la misma causa o 30 turnos sin lazo nuevo en verde: detente y reporta.
```

## Goal 2 · Construirlo (solo con el visto bueno)

```
/goal Construye el GOAL 2 (construirlo) del spec /home/gsore/code/template/docs/goals/plataforma-entregable.md (grafo: docs/goals/plataforma-entregable-grafo.json). Léelo ENTERO junto con docs/goals/plataforma-entregable-aprobacion.md, sigue las fases 6 a 12 de su plan y reafirma el objetivo antes de cada edición grande. Si la aprobación no dice «aprobado», detente.
Outcome: en tools/plataforma, la experiencia aprobada de verdad: workspaces por rol con la marca de la agencia, un agente que conversa, analiza con las herramientas del Oráculo y del Estudio y propone sin poner ninguna cifra, y el entregable aprobado por huella. Fiel al prototipo y a las correcciones del laboratorio.
Libertad técnica dentro de RESTRICCIONES; nada se reimplementa.
VALIDA tras cada cambio grande: npm run typecheck && npm run lint && npm run prueba:tools -- plataforma && npm run verifica:inventario && npm run verifica:productos; pega la salida.
HECHO cuando (el evaluador solo ve esta conversación: pega la evidencia):
- taskset -c 0-3 npm run validate en verde en el worktree tras el último commit
- suite en verde y sabotajes nuevos en rojo (RF-108 a 110 y 116 a 119)
- prueba de cero cifras sin procedencia en respuestas y entregables, con contraprueba en rojo
- capturas Playwright de lo construido junto a las del prototipo, pantalla por pantalla
- conversación real de punta a punta en loopback con latencia y gasto medidos (≤ US$10)
- propuestas de CDC sin firmar; inventario y manifiesto en verde
- veredicto del revisor fresco: hallazgos cerrados o listados
- reporte: decisiones, lo que podría estar mal, grafo con estados ganados, post-mortem
RESTRICCIONES: worktree .claude/worktrees/plataforma-entregable; la carpeta principal no se toca; sin push ni PR; solo sintéticos y solo loopback; la spec 019 manda; el núcleo sin React/Next/Supabase; prompt, routing y gates son CDC; no firmas nada; nada se envía; no corres la capa B.
RED DE SEGURIDAD: sin aprobación, algo que deba salir de loopback, dato real, choque con un RF, 3 rojos seguidos por la misma causa, US$10 de gasto o 40 turnos sin lazo nuevo en verde: detente y reporta.
```
