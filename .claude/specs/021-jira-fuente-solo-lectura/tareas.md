# Tareas 021 — Jira del cliente como fuente de solo lectura

> Orden por fases del plan. Cada tarea cierra con evidencia pegada en la sesión, no con una promesa. Todo se
> construye y prueba contra el **Jira simulado**, en loopback. Ningún Jira real, tampoco el de los socios, antes del
> checkpoint de la fase 8 (RNF-2). La spec no se da por terminada sin la fase del Oráculo (RF-25).

## Fase 1 — Spec, plan y tareas

- [x] **TAR-1 · Spec aprobada** por el laboratorio el 2026-11-30, con cinco dudas abiertas.
- [x] **TAR-2 · Plan y tareas aprobados** por el laboratorio el 2026-11-30, con las decisiones D-1 a D-14. D-3 se
      corrigió después de ese sí (la resta deja de ser un riesgo aceptado y pasa a ser regla del cálculo), y el
      laboratorio confirmó la corrección ese mismo día. `npm run verifica:specs`: solo falla la numeración correlativa,
      porque el 020 es de otra rama del laboratorio.

## Fase 2 — Jira simulado

- [x] **TAR-3 · Juego sintético fijado por sha256**, con los casos de la spec dentro: un equipo de 5 y otro de 2, un
      proyecto kanban, uno de mesa de servicio (no debe ofrecerse), una etiqueta con nombre de persona, una etiqueta
      y un nombre de sprint con instrucciones, un ticket reabierto, uno arrastrado dos veces, tickets sin estimación
      y estados con nombres propios. Nombres y correos inventados: ninguno describe a una persona real.
      Hecho el 2026-11-30 en `tools/plataforma/src/laboratorio/jira-juego.ts`: cinco proyectos y 37 tickets, declarados
      y materializados con las formas de la API. Hay además un proyecto visible que nadie elige (RRHH), y una etiqueta
      cuyo resto en el proyecto es de dos personas («plataforma»), para la regla de la resta. Correos en `.test`, sitio
      en `.invalid`, y el texto libre lleva una marca. Huella fijada en `pruebas/jira-simulado.ts`; contraprueba: un
      dato cambiado la pone en rojo.
- [x] **TAR-4 · Servidor simulado en `127.0.0.1`**, con las formas de la documentación de Atlassian (plan, «Lo que se
      lee de Jira»):
      - consentimiento, token y recursos accesibles;
      - `search/jql` con `nextPageToken`, y `changelog/bulkfetch` con autor en cada entrada;
      - proyectos, tableros, sprints y configuración de tablero, que da 401 «scope does not match» sin el permiso de
        admin;
      - refresh token que rota e invalida el anterior, con 10 minutos de gracia;
      - cobro de puntos con la fórmula de Atlassian.

      Interruptores para:
      - 429 con `Retry-After` y `RateLimit-Reason`;
      - 403 `invalid_grant`;
      - un permiso de escritura concedido;
      - una caída temporal.

      Hecho el 2026-11-30 en `tools/plataforma/src/laboratorio/jira-simulado.ts`, con `jira-jql.ts`. Lo que da
      `pruebas/jira-simulado.ts`:
      - 13 pruebas en verde;
      - cinco contrapruebas sobre el `dist`, cada una en rojo en su prueba: un dato del juego, la configuración sin el
        permiso de admin, un token viejo para siempre, una consulta sin acotar y escrituras sin contar.

      Lo que se supone porque la referencia no lo dice va marcado [D] en el archivo. PKCE no se simula: la guía de
      Atlassian no lo documenta.

## Fase 3 — Núcleo de cálculo

- [ ] **TAR-5 · Métricas puras** (velocidad, comprometido frente a terminado, arrastre, tiempo de ciclo, backlog y
      antigüedad), cada una con su valor esperado calculado a mano sobre el juego sintético.
- [ ] **TAR-6 · El mínimo de 3, por nivel y contra la resta** (D-3). Una prueba recorre cada total visible, le
      resta sus partes visibles del mismo periodo y comprueba que lo que queda tiene 0 personas o 3 o más. Sabotajes
      en rojo:
      - bajar la constante a 1;
      - agrupar por la etiqueta de una persona;
      - meter un sprint suprimido en el total de su tablero;
      - mostrar una etiqueta cuyo resto en el proyecto es de una persona.
- [ ] **TAR-7 · Ninguna identidad en la salida**: una prueba busca en todo lo que el cálculo devuelve los nombres,
      correos e ids de cuenta del juego sintético. Sabotaje: dejar pasar el id de la persona asignada.

## Fase 4 — Conexión

- [ ] **TAR-8 · Migración 005**: la fuente por tenant y su secreto cifrado, con RLS. La tabla del secreto no se
      concede a `t25_superficie`. Prueba con una superficie que intenta leerla.
- [ ] **TAR-9 · Consentimiento con `state` de un solo uso** (PKCE no está en la guía de Atlassian), y comprobación
      de lo concedido. Sabotajes: una vuelta con un `state` ajeno, y un consentimiento con permiso de escritura (no
      conecta, RF-3).
- [ ] **TAR-10 · Cifrado con la llave fuera de la base** (D-7). Sabotaje: con otra llave no se descifra.
- [ ] **TAR-11 · Solo loopback** (D-8). Sabotaje: un host de Atlassian real se rechaza antes de abrir conexión.

## Fase 5 — Actualización y desconexión

- [ ] **TAR-12 · Actualización diaria y a mano**: sin solaparse, con el intervalo mínimo (D-11), a la hora propia
      del tenant y dentro de su presupuesto de puntos (D-13), esperando lo que diga `Retry-After`, conservando los
      datos ante un fallo temporal y marcando como desactualizado lo de más de 48 h. El token rotado se guarda antes
      de usarse (D-14). Sabotaje: perder el token rotado y que no desconecte en silencio.
- [ ] **TAR-13 · Proyectos**: ninguno entra sin elegirlo, un proyecto nuevo no entra solo, quitar uno borra lo suyo,
      y solo se ofrecen los de Jira Software.
- [ ] **TAR-14 · Desconexión**: borrado en el acto y constancia con conteos; la revocación desconecta; el borrado gana
      a una actualización en curso. Sabotaje: después de desconectar, buscar el token, los agregados y la carpeta de
      datos del tenant, y que no quede nada.

## Fase 6 — Contrato

- [ ] **TAR-15 · Las siete herramientas `jira_*`** en el contrato de la plataforma (D-9), con la prueba de contrato
      en verde para MCP, CLI y Agent Card. El rol `agente` no puede conectar ni desconectar.
- [ ] **TAR-16 · Rechazo por persona y solo lectura** (RF-23, RF-27), por MCP, CLI y A2A.
- [ ] **TAR-17 · Aislamiento y trazas**: un tenant no lee el Jira de otro por ninguna superficie (RF-39), y ni el
      token ni un valor de Jira aparecen en spans, logs ni el reporte al laboratorio (RF-5, RF-40).

## Fase 7 — Estudio

- [ ] **TAR-18 · Métricas de scrum en una versión nueva del paquete semántico**, sin dimensión de persona y sin
      sumar un nivel desde otro. Release con preflight sobre los tenants del laboratorio.
- [ ] **TAR-19 · Fecha y marca de desactualizado** junto a cada métrica en el Estudio (RF-30, RF-33).

## Fase 8 — Cierre

- [ ] **TAR-20 · Llamadas y puntos de Atlassian por tenant y día**, medidos contra el simulado (RNF-3), y cuántos
      tenants de cada tamaño caben en la cuota de partida (D-13). Si no caben, se para y lo decide el laboratorio:
      la alternativa choca con RF-35.
- [ ] **TAR-21 · `npm run validate` completo** tras el commit, y el CI.
- [ ] **TAR-22 · Revisor fresco**, que no construyó: re-ejecuta las pruebas y los sabotajes de cero.
- [ ] **TAR-23 · AISIA de esta fuente**, redactada como propuesta con `.claude/gobernanza/plantillas/aisia.md`.
- [ ] **TAR-24 · Checkpoint humano**: ningún Jira real hasta que el laboratorio firme la AISIA y se cumpla lo que la
      019 exige para salir de loopback.

## Fase pendiente — Oráculo

Se planea cuando el laboratorio cierre la duda 3 de la spec. Cubre RF-25: el Oráculo lee los mismos agregados y dice
la fecha de sus datos.
