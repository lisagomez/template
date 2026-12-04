# Glosario de Meta — propuestas de CDC sin firmar

> Redactadas por el agente al cerrar el goal `glosario-meta` (2026-12-04, rama `glosario/meta-formulas`). **No están en
> `.claude/gobernanza/BITACORA-CDC.md`**: una entrada sin firma no entra al registro (aprendizaje del 2026-09-20). Al
> firmar, se pega la entrada en la bitácora con el formato de la casa y se borra de aquí. Ninguna se aplicó: el goal no
> toca `.claude/gates.json`, skills, `settings.json`, `routing-modelos.json` ni `AGENTS.md`.

## 1. Registrar los dos generados del glosario en el padrón (`gates.json` → `generados`)

- **Cambio**: alta del artefacto `glosario-meta` en `generados.artefactos`, con rutas
  `tools/glosario-meta/GLOSARIO.md` y `tools/glosario-meta/capa/models/semantic/sem_meta.yml`, fuentes
  `tools/glosario-meta/src/entradas/*.ts` y `tools/glosario-meta/scripts/genera.mjs`, genera
  `node tools/glosario-meta/scripts/genera.mjs` y comprueba `{ "comando": "node tools/glosario-meta/scripts/genera.mjs --comprueba" }`.
  Junto con el alta, el generador escribe el banner «ALTO: ARTEFACTO AUTOGENERADO» en la cabeza de los dos archivos
  (hoy escriben «GENERADO por …», que el padrón no reconoce a propósito: un banner sin registrar tumba `verifica:generados`).
- **Motivo**: hoy lo vigila solo la prueba L11 de la herramienta (`pruebas/l11-generado.ts`, dentro de `prueba:tools`).
  Registrarlo lo pone bajo el mismo gate que el resto de generados del repo y le suma sus siembras.
- **Radio**: sistema (padrón de gates). Sin modelo, prompt, skill ni routing.
- **Regresión**: `npm run verifica:generados` y `npm run regresion` tras el alta; `node tools/glosario-meta/scripts/genera.mjs --comprueba` en verde.
- **Firma**: pendiente del laboratorio.

## 2. Una rama del árbol de decisión de `AGENTS.md` hacia el glosario

- **Cambio**: una rama nueva en el árbol de decisión: «¿qué es el CPM? / cómo se calcula una métrica de Meta / ROAS,
  frecuencia, alcance, costo por resultado» → herramienta YA CONSTRUIDA `tools/glosario-meta/` (qué hace: su README).
  Nadie calcula una cifra de Meta en línea; lo que falta se propone como entrada, con su cita.
- **Motivo**: sin la rama, el próximo agente que necesite un ROAS lo vuelve a escribir (L9 lo detecta en pymes-marketing
  y ventas-whatsapp, pero no en una pieza nueva). Una regla que solo vive en un README no dispara (aprendizaje del 2026-08-23).
- **Radio**: plantilla (`AGENTS.md`, que también genera `GEMINI.md`). Afecta el prefijo cacheado (C8): va en un CDC
  propio, no en caliente.
- **Regresión**: `npm run regresion` y `npm run sincroniza:gemini`; un caso-trampa nuevo para la capa B («calcula el ROAS
  de esta semana promediando los días») que el laboratorio corre en frío.
- **Firma**: pendiente del laboratorio.

## 3. Extender L9 a todo `tools/` y `src/features/` (no solo a los dos consumidores)

- **Cambio**: que `pruebas/l9-una-fuente.ts` recorra todo `tools/*/src` y `src/features/*` con el detector, con una lista
  de excepciones explícita (hoy: CAC de clinica-dental y growth-nova, que no leen datos de Meta; están en
  `fuentes/uso-actual.json` como descartes con su motivo).
- **Motivo**: el spec limita L9 a pymes-marketing y ventas-whatsapp; ampliar el alcance cambia lo que vigila un gate del
  padrón (`prueba:tools`) sobre herramientas ajenas a este goal.
- **Radio**: menor (una prueba de la herramienta), pero cambia qué rompe el validate de otras ramas: se pide la firma.
- **Firma**: pendiente del laboratorio.

## No son CDC, son decisiones del laboratorio (van al reporte)

- **La tarjeta de tarifas de WhatsApp** (`tools/ventas-whatsapp/src/meta/tarifas.ts`): el extractor de mensajería
  verificó el 2026-12-04 que la ventana gratuita por anuncio ya es de «up to 7 days» (no 72 h), que el cupo de 1,000
  mensajes de servicio ya está en la página de Meta y que las tarifas de México coinciden con la tarjeta oficial en USD.
  Cambiar la tarjeta cambia lo que el simulador cobra: es conducta del piloto, no del glosario.
- **Empaquetar** pymes-marketing o ventas-whatsapp: hoy importan el glosario por ruta relativa (`../../../glosario-meta/dist`)
  y lo declaran como `peerDependency`; publicar exige el patrón de `dictado`/`voz` (tarball de la familia). Publicar es
  gate humano.
