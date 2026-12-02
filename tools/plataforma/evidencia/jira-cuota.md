# Spec 021, TAR-20: lo que cuesta actualizar un tenant en la cuota de Atlassian

Medido el 2026-12-02 con `node dist/laboratorio/cli-jira-cuota.js`, contra el Jira simulado, con el mismo código de la diaria. Los puntos los cobra el simulado con la fórmula documentada (1 por llamada, 1 por objeto, 2 por usuario devuelto). Los tamaños son supuestos (`jira-juego-escalado.ts`): un equipo, un área y una empresa, con un año de historia.

Ventana de 6 meses (D-2) y presupuesto de 36,000 puntos por tenant y día (D-13). El laboratorio decidió el 2026-12-02, tras la primera medición (12 meses: 4.380, 64.757 y 430.754 puntos), bajar la ventana a 6 meses y que el área mediana quepa. La opción proponía 32.000 de presupuesto; con la búsqueda por sprint acotada, que evita perder tickets, el mediano gasta 31.744, así que el presupuesto quedó en 36.000 para que quepa con margen. Una sola constante, si el laboratorio prefiere otro número.

| Tamaño | Proyectos | Tickets en el año | En la ventana (el conteo) | Cambios | Llamadas | Puntos por actualización | Estimación al elegir (12 por ticket contado) | ¿Cabe en el presupuesto del día? | ¿Cabe en una hora de la cuota (65,000)? | Tenants así por día, solo con la diaria |
|---|---|---|---|---|---|---|---|---|---|---|
| pequeño | 1 | 300 | 187 | 872 | 11 | 2,275 | 2,244 | sí | sí | 672 |
| mediano | 3 | 4,500 | 2,677 | 13,268 | 51 | 31,744 | 32,124 | sí | sí | 48 |
| grande | 10 | 30,000 | 17,669 | 88,740 | 285 | 208,189 | 212,028 | **no**: no se deja elegir | **no** | **ninguno** |

**Llamadas por ruta**, de una actualización:

- pequeño: `GET /rest/api/3/project/search` ×1 · `GET /rest/agile/1.0/board` ×1 · `GET /rest/agile/1.0/board/{id}/configuration` ×1 · `GET /rest/agile/1.0/board/{id}/sprint` ×1 · `GET /rest/api/3/field` ×1 · `GET /rest/api/3/status` ×1 · `POST /rest/api/3/search/jql` ×4 · `POST /rest/api/3/changelog/bulkfetch` ×1
- mediano: `GET /rest/api/3/project/search` ×1 · `GET /rest/agile/1.0/board` ×3 · `GET /rest/agile/1.0/board/{id}/configuration` ×3 · `GET /rest/agile/1.0/board/{id}/sprint` ×3 · `GET /rest/api/3/field` ×1 · `GET /rest/api/3/status` ×1 · `POST /rest/api/3/search/jql` ×30 · `POST /rest/api/3/changelog/bulkfetch` ×9
- grande: `GET /rest/api/3/project/search` ×1 · `GET /rest/agile/1.0/board` ×10 · `GET /rest/agile/1.0/board/{id}/configuration` ×10 · `GET /rest/agile/1.0/board/{id}/sprint` ×10 · `GET /rest/api/3/field` ×1 · `GET /rest/api/3/status` ×1 · `POST /rest/api/3/search/jql` ×191 · `POST /rest/api/3/changelog/bulkfetch` ×61

Un tenant que no cabe puede elegir menos proyectos. Cabrán más cuando Atlassian conceda la cuota por cliente, que hay que pedir antes del primer cliente real (plan, D-13).

«Tenants por día» supone las actualizaciones repartidas en las 24 h sin choque (D-13 las reparte por hora fija) y nada más: ni actualizaciones a mano, ni la lista de proyectos. La cuota de partida (65,000 puntos por hora) es de la app, compartida entre TODOS sus clientes; la cuota por cliente solo la da Atlassian tras revisar la app.

