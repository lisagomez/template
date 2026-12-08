# Cerebro de anuncios · laboratorio

La vista del laboratorio del cerebro de anuncios de Growth NOVA (PRP-025, fase 7), en `/laboratorio-cerebro-anuncios`:
el prototipo de la clínica dental sobre la entrega real del cerebro, con una clínica sintética que avanza semana a semana.

## Qué hace

- **Propone**: corre la skill `growth-nova.anuncios_propuestas` al abrir la página, con su supervisor y su registro de
  entregas, sobre los tres lotes de la semana (el export semanal por anuncio, la clínica y el embudo). Las propuestas
  salen con el semáforo y el orden del catálogo: actuar, vigilar, esperar.
- **Enseña el consultorio**: los cuatro números de la ventana del catálogo contra la anterior, el equilibrio, el embudo
  del clic al sillón, las campañas, lo que dicen en recepción y el cansancio de cada anuncio. Cada cifra sale de las
  lecturas cuya huella cita la entrega; si una no coincide, la página no las enseña.
- **Deja decidir una por una**: «Aprobar» y «Rechazar» muestran el mismo seco que `anuncios-decide`, con el escrito de la
  clínica sintética, y solo «Confirmar» lo registra. Lo aprobado aparece como orden en modo manual, que también se anula.
- **Sigue lo aprobado**: la clínica sintética aplica una orden en su Meta cuando el laboratorio lo simula, y con la
  semana siguiente la entrega dice si se ve aplicada y qué dio frente a su regla, con «antes y después, no causa».
- **Conversa arriba y recuerda a la derecha** (como la pidió el laboratorio): arriba va la conversación con Brújula, la
  misma de la capa y con su tarjeta del freno; a la derecha, solo los recordatorios del cerebro: qué decidir, qué falta
  que la clínica aplique, cuándo se revisa cada orden o qué dio, y cuándo vence con su lote.
- **Es dinámica**: elegir otra semana rehace las propuestas con los lotes hasta esa semana. Una semana anterior se mira
  con lo que existía entonces (sin las órdenes ni las anulaciones de después) y no se decide; se decide solo en el
  presente.

### Qué no hace

- **No abre una clínica real** ni la base del CLI: cada clínica nace aquí con un inquilino ficticio, y la vista rechaza
  uno real antes que la skill. Con datos reales manda D-1 (pregunta 6 del PRP-025).
- **No aplica nada en Meta** ni manda nada a nadie: la orden es manual, y lo que la clínica hace en Meta se simula a mano.
- **No lleva el explorador ni el panel de la capa** (el menú lateral izquierdo, la columna de la conversación, el plan
  del calendario y sus botones ☰ y 💬), a pedido del laboratorio: solo en esta pantalla, con `components/ventana.css`,
  sin tocar `tools/capa`. Se llega por la conversación («abre el cerebro de anuncios») o desde el explorador de otra
  pantalla.
- **No es una intención del enrutador**: el enchufe solo declara abrir la vista. Decidir se hace con un clic y su
  confirmación en la página.
- No escribe ni calcula una cifra: las coloca. Ningún dígito de la página está fuera de `data-cifra`, `data-origen`, y
  lo marcado está tal cual en los datos de la semana que la página publica (`data-prueba="origen"`): el recorrido lo
  comprueba en cada paso, así que un texto escrito a mano o una cifra calculada en la página no pasan.
- No anula una orden que el export ya muestra aplicada, ni registra una decisión con un escrito que dice lo contrario:
  el seco dice qué dice el escrito sobre esa propuesta.

## Casos de uso

- Ver qué propondría el cerebro a una clínica dental en una semana dada, y por qué, antes de llevarlo a un cliente.
- Recorrer el lazo completo con el laboratorio en el papel de la clínica: aprobar, rechazar con motivo, anular, aplicar
  (simulado), avanzar una semana y leer el seguimiento.
- Probar otra clínica sintética (otra semilla) y ver que todas las cifras cambian con ella.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` y Next 16 (la app del repo). Corre en el servidor de Next; las acciones son de servidor.
- **Dependencias del sistema**:
  - `tools/growth-nova` y sus herramientas construidas (`npm run prepara:gate`);
  - `@electric-sql/pglite` 0.5.8, en `serverExternalPackages` (`next.config.ts`): empaquetado por Turbopack no encuentra
    su WASM.
- **CPU, GPU y memoria**: sin GPU. Medido el 2026-12-07 en un Ryzen 7 5700G, con Node 26, las trece semanas de una
  clínica:
  - una semana, 173 ms en la mediana y 282 ms en la peor;
  - la página entera, unos 3 s en `npm run dev`;
  - unos 890 MB de memoria residente en el pico, casi todo de PGlite: el servidor de Next carga con eso mientras la vista
    esté abierta.
- **Servicios externos**: ninguno. No llama a Meta ni a un modelo.
- **Variables de entorno**: ninguna.
- **Almacenamiento**: ninguno en disco. El almacén PGlite vive en memoria, uno por proceso (`services/servidor.ts`), y se
  pierde al reiniciar el servidor; no hay nada de un cliente en él.
- **Salida del perímetro (C4)**: nada sale. Las clínicas son sintéticas.

## Cómo se prueba

- La herramienta: `tools/growth-nova/pruebas/cerebro-vista.ts`, en la suite de growth-nova.
- El navegador: `node src/features/cerebro-anuncios/pruebas/recorrido.mjs <base> docs/goals/growth-nova-cerebro-vista`
  con la app corriendo. Trece pasos, con una captura por paso y `resumen.json`.
