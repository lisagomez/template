# Glosario de fórmulas de Meta

Cada cifra de Meta (anuncios, orgánico, mensajería, medición) y las de negocio para asesorar ventas, con su definición citada de Meta, una fórmula que se ejecuta y la regla con la que se agrega: una sola fuente para todo el repo.

## Qué hace

- **Define 449 entradas**: anuncios (Marketing API · Insights), orgánico (Pages, Instagram, Threads), mensajería (WhatsApp, Messenger), medición (Conversions API, Pixel, atribución, Lift, SKAN) y negocio (ROAS de equilibrio, CAC, ticket promedio, payback, CLV). La tabla por área y clase está en [`GLOSARIO.md`](GLOSARIO.md).
- **Cita cada definición** con su texto literal, URL y fecha de consulta, y dice de dónde sale con su clase: `meta` (developers.facebook.com), `centro-de-ayuda`, `derivada` (con la derivación desde campos citados), `negocio` (con su fuente) o `no-verificada`. Las 629 citas (las 615 de las entradas y 14 de las dimensiones) se comprobaron literales en sus 116 páginas (`fuentes/citas.json`).
- **Ejecuta cada fórmula** desde una sola expresión que también se imprime y se compila a MetricFlow: `agrega('cpm', filas)`, `calcula('purchase_roas', { purchase_value, spend })`, `valor('cost_per_sale', { spend, ventas })`.
- **Agrega bien**: lo aditivo se suma sin tomar huecos como cero; una razón se recalcula con las sumas; el alcance, la frecuencia y los únicos no se suman (con varias filas da `null` y el motivo); una foto toma la última; tipos de resultado o ventanas de atribución distintos no se mezclan; dividir entre cero da `null`.
- **Marca la vigencia**: versión de la API (v27.0) y fecha por entrada, y lo retirado con su fecha y su reemplazo (66 entradas no vigentes, como las impresiones de orgánico que pasaron a «views»).
- **Cataloga las dimensiones por componente del anuncio** (título, texto, descripción, imagen, video, botón, URL, formato, medio entregado y tarjeta de carrusel): qué agrupa cada una, qué métricas admite Meta con ella y qué no se combina, todo citado de la página de desgloses. `revisaConsulta` dice antes de pedir una consulta si choca con eso.
- **Genera** la capa MetricFlow de anuncios del Estudio (`capa/`) y el glosario legible (`GLOSARIO.md`), sin que nadie los edite.

### Qué no hace

- No llama a Meta: no hay token ni petición a graph.facebook.com. Lee filas que alguien ya bajó (de la API o de la exportación del Administrador de anuncios).
- No atribuye a Meta una fórmula que Meta no escribe: la marca `derivada` o `no-verificada`. No inventa la fórmula de lo que Meta no publica (`website_ctr`, ROAS de catálogo): da el campo tal cual y no lo recombina.
- No calcula la frecuencia ni el alcance de un periodo desde filas diarias: eso solo lo da Meta en el nivel pedido.
- No decide umbrales ni veredictos de negocio (¿frecuencia 3 es mucha?): eso es de cada consumidor.
- No dice qué componente CAUSA más conversiones: Meta reparte cada componente a quien predice que responderá, así que comparar componentes es correlacional. Para causa hace falta un experimento.

## Casos de uso

- **Quien dirige pregunta «¿qué es el CPM?» o «¿por qué mi ROAS de la semana no es el promedio de los días?»** en el Estudio: `describir_metrica` devuelve la definición de Meta con su URL, la fórmula y la regla de agregación (spec `docs/goals/glosario-meta.md`, §MISIÓN).
- **pymes-marketing diagnostica una exportación del Administrador de anuncios**: gasto, impresiones, clics, resultados, frecuencia, costo por resultado, CTR y tasa clic→resultado salen de aquí.
- **ventas-whatsapp arma el tablero del dueño**: ROAS de ventas atribuibles, costo por venta, costo de Meta por conversación y el ROAS que reportaría su simulador de Meta.
- **El asesor de ventas traduce cifras de Meta a negocio**: ROAS de equilibrio según el margen, CAC, ticket promedio, payback, con su fuente y su clase.
- **growth-nova analiza los anuncios de un cliente**: cita en cada análisis la definición de Meta de la cifra que usa, pregunta con `revisaConsulta` si un desglose por componente se puede pedir, toma de aquí las reglas de la prueba A/B y el CTR del tablero del cerebro.
- **Un agente necesita un ROAS, un CPM o un costo por resultado**: la rama del árbol de decisión de `AGENTS.md` lo manda aquí, en vez de escribir la cuenta en línea (CDC del 2026-12-13).

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines.node`).
- **Dependencias del sistema**: ninguna para el glosario (TypeScript puro, cero dependencias). Para construir la capa y las pruebas de L8: el entorno de MetricFlow pineado del Estudio (`tools/estudio-dashboards/semantica/requirements.lock`, por `uv`). Para `scripts/verifica-citas.mjs` y `scripts/capturas.mjs`: Playwright con Chromium (devDependency de la raíz).
- **CPU, GPU y memoria**: sin GPU. Cargar el glosario tarda ~20 ms y suma ~22 MB de RSS; 10,000 agregaciones de CPM, ~10 ms (medido el 2026-12-04 con `process.memoryUsage` y `performance.now`). `dbt build` + `mf validate-configs` + el cuadre de la capa, ~9 s (prueba L8, 2026-12-04).
- **Servicios externos**: ninguno en el código del glosario. `scripts/lee-indice.mjs` y `scripts/verifica-citas.mjs` leen documentación PÚBLICA de developers.facebook.com, facebook.com/business/help y las fuentes de negocio, a mano, nunca en las pruebas.
- **Variables de entorno**: ninguna. El lienzo del Estudio sirve esta capa con `ESTUDIO_CAPA` (y `ESTUDIO_LABORATORIO`).
- **Almacenamiento**: la base DuckDB de la capa en `~/.cache/glosario-meta/capa_meta.duckdb` (1.6 MB, 2026-12-04); `capa/seeds/`, `capa/target/` y `capa/logs/` fuera de git. Se borra quitando esas carpetas.
- **Salida del perímetro (C4)**: nada. Los datos de la capa son sintéticos y el glosario no envía nada a ningún lado.

## Uso

```ts
import { agrega, calcula, entrada, aplanaInsights } from '../../glosario-meta/dist/index.js'

agrega('cpm', filasDiarias)                    // razón de sumas, no el promedio de los CPM diarios
agrega('reach', filasDiarias)                  // { valor: null, motivo: 'no es aditiva: …' }
calcula('roas_ventas_atribuibles', { ventas_atribuibles: 45000, spend: 30000 })
agrega('purchase_roas', filasCrudas.map((f) => aplanaInsights(f, entrada('purchase_roas'), { ventana: '7d_click' })))
```

Las filas traen las variables de la fórmula por su nombre (las que muestra la columna «Fórmula» de `GLOSARIO.md`), con números o cadenas numéricas; opcionalmente el valor que Meta ya calculó en ese nivel (`cpm`), que manda con una sola fila. Los consumidores del repo importan por la ruta relativa a `dist/` (como plataforma con el Estudio) y lo declaran como `peerDependency`.

## Cómo se mantiene

- `src/entradas/<área>.ts`: las entradas (una por línea), fusionadas el 2026-12-04 de las fichas de cinco extractores (`fichas/`) y corregidas por la revisión ciega (`fuentes/revision-ciega.json`). Las correcciones van en la entrada.
- `node scripts/genera.mjs` regenera la capa y `GLOSARIO.md`; `--comprueba` dice si están al día. Los dos llevan el banner «ALTO: ARTEFACTO AUTOGENERADO» y están registrados en `generados` de `.claude/gates.json`: `verifica:generados` corre ese `--comprueba` en cada `validate`.
- `fuentes/l9-excepciones.json`: lo que el detector de L9 encuentra fuera de los consumidores y no es una cifra de Meta, cada hallazgo con su motivo. Una cifra de Meta nueva en línea se importa del glosario; si no es de Meta, se lee y se declara aquí. Una excepción que ya no caza nada se borra.
- `node scripts/verifica-citas.mjs` vuelve a bajar cada página citada y reescribe `fuentes/citas.json`.
- `node scripts/lee-indice.mjs` refresca la foto del enlace (`fuentes/indice.json`); el mapa de cobertura está en `fuentes/mapa.json`.
- `node scripts/capa.mjs` construye la capa sintética y la cuadra contra el conteo directo; el CLI del Estudio la consulta con `capa/estudio.config.json`.

## Pruebas

`npm --prefix tools/glosario-meta run prueba`: 42 pruebas (2026-12-13), una por lazo del grafo del goal con su siembra o contraprueba —L1 el enlace entero, L2 cita literal, L3 fusión sin pérdidas, L4 vigencia, L5 sin red, L6 revisión ciega, L7 casos dorados, L8 la capa cuadra, L9 una sola fuente (en los dos consumidores y, desde el 2026-12-13, en cada `tools/<x>/src` y `src/features/<x>`, con las excepciones de `fuentes/l9-excepciones.json`), L11 generado = fuente— las fórmulas ejecutadas y las dimensiones (`pruebas/dimensiones.ts`: citas literales y `revisaConsulta`, con sus siembras). L10 (sin cambio silencioso) vive en `pruebas/glosario.ts` de pymes-marketing y ventas-whatsapp. L8 se omite sin el entorno de MetricFlow.

## Cambios

- 0.1.0 (2026-12-04): primera versión, en laboratorio.
- 2026-12-04, sin versión nueva: catálogo de 11 dimensiones por componente del anuncio (`DIMENSIONES`, `dimension`, `revisaConsulta`), con 14 citas literales más de la página de desgloses de Meta (619 en total).
- 2026-12-13, sin versión nueva, con tres CDC firmados por el laboratorio (`.claude/gobernanza/BITACORA-CDC.md`): la capa y `GLOSARIO.md` llevan el banner del padrón y entran a `generados` de `gates.json`; `AGENTS.md` gana una rama hacia el glosario; L9 recorre todo `tools/<x>/src` y `src/features/<x>`. Al extenderla salió un CTR en línea en el tablero del cerebro de growth-nova, que ahora sale de aquí (`ctr`); los otros cinco hallazgos (tres repartos por ingresos en estratega-360 y dos posteriores del ROAS en growth-nova) quedan como excepciones con su motivo.
- 2026-12-05, sin versión nueva: 9 reglas de medición que vivían como copia en `tools/growth-nova` (las 8 de la prueba A/B, del Centro de ayuda y de la guía de split testing, y `regla_atribucion_por_conjunto`), verificadas literal con `verifica-citas` (628 citas en 115 páginas). Con `--solo`, el verificador ya no se cae cuando el glosario cita una página que aún no está en el registro: la deja fuera hasta leerla.
