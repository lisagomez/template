# Spec 021, TAR-20: lo que cuesta actualizar un tenant en la cuota de Atlassian

Medido el 2026-12-02 con `node dist/laboratorio/cli-jira-cuota.js`, contra el Jira simulado, con el mismo código de la diaria. Los puntos los cobra el simulado con la fórmula documentada (1 por llamada, 1 por objeto, 2 por usuario devuelto). Los tamaños son supuestos (`jira-juego-escalado.ts`): un equipo, un área y una empresa, con un año de historia.

| Tamaño | Proyectos | Tickets | Cambios | Llamadas | Puntos por actualización | Puntos por ticket | ¿Cabe en el presupuesto del día (20,000)? | ¿Cabe en una hora de la cuota (65,000)? | Tenants así por día, solo con la diaria |
|---|---|---|---|---|---|---|---|---|---|
| pequeño | 1 | 300 | 872 | 14 | 4,380 | 14.6 | sí | sí | 336 |
| mediano | 3 | 4,500 | 13,268 | 117 | 64,757 | 14.4 | **no** | sí | 24 |
| grande | 10 | 30,000 | 88,740 | 726 | 430,754 | 14.4 | **no** | **no** | **ninguno** |

**Llamadas por ruta**, de una actualización:

- pequeño: `GET /rest/api/3/project/search` ×1 · `GET /rest/agile/1.0/board` ×1 · `GET /rest/agile/1.0/board/{id}/configuration` ×1 · `GET /rest/agile/1.0/board/{id}/sprint` ×1 · `GET /rest/api/3/field` ×1 · `GET /rest/api/3/status` ×1 · `POST /rest/api/3/search/jql` ×7 · `POST /rest/api/3/changelog/bulkfetch` ×1
- mediano: `GET /rest/api/3/project/search` ×1 · `GET /rest/agile/1.0/board` ×3 · `GET /rest/agile/1.0/board/{id}/configuration` ×3 · `GET /rest/agile/1.0/board/{id}/sprint` ×3 · `GET /rest/api/3/field` ×1 · `GET /rest/api/3/status` ×1 · `POST /rest/api/3/search/jql` ×89 · `POST /rest/api/3/changelog/bulkfetch` ×16
- grande: `GET /rest/api/3/project/search` ×1 · `GET /rest/agile/1.0/board` ×10 · `GET /rest/agile/1.0/board/{id}/configuration` ×10 · `GET /rest/agile/1.0/board/{id}/sprint` ×10 · `GET /rest/api/3/field` ×1 · `GET /rest/api/3/status` ×1 · `POST /rest/api/3/search/jql` ×586 · `POST /rest/api/3/changelog/bulkfetch` ×107

«Tenants por día» supone las actualizaciones repartidas en las 24 h sin choque (D-13 las reparte por hora fija) y nada más: ni actualizaciones a mano, ni la lista de proyectos. La cuota de partida (65,000 puntos por hora) es de la app, compartida entre TODOS sus clientes; la cuota por cliente solo la da Atlassian tras revisar la app.

