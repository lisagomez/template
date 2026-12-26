# Tareas 030 — Ágora: canal interno único entre equipo y agentes, con control financiero y de costos

> Spec retroactiva: lo cerrado se cerró con el goal `docs/goals/agora-a2a.md` (2026-10-28 y 2026-10-29) y sus dos
> arreglos de pruebas (#293 y #297); lo abierto es lo que la spec deja como duda o el goal dejó para el laboratorio.
> Una casilla marcada cita el commit y la evidencia que la sostienen. «PG real» es
> `docs/goals/agora-a2a-evidencia/mitigaciones-pg.log` (PostgreSQL 17.11, 2026-10-29); «hoy» es la re-medición del
> 2026-12-25 en el motor embebido: 135/135 pruebas y 91/91 sabotajes cazados.

## Cerradas

- [x] **TAR-1 · Núcleo de datos con aislamiento y RLS forzada (fase 1).** (RF-1 a RF-6)
      Hecho cuando: la suite del núcleo pasa y cada uno de sus sabotajes cae, en PG real.
      Evidencia: `cffd8fa`; PG real, fase 1 con 23/23 y sus sabotajes cazados (S14 a S19 incluidos).
- [x] **TAR-2 · Ágora montada en la capa común (fase 1).** (RF-105, RF-119, RF-121)
      Hecho cuando: `verifica:enchufes` en verde con los siete enchufes de Ágora y `tools/capa` sin diff.
      Evidencia: `cffd8fa` y `2561724` (el único cambio a la capa); entrada del CDC del 2026-10-29: 30/30 enchufes y
      10/10 siembras cazadas.
- [x] **TAR-3 · Buzón con aprobación por rol (fase 2).** (RF-7 a RF-25)
      Hecho cuando: aprobar fuera de rol lo rechaza la base y ningún agente ni rol de servicio inserta una aprobación.
      Evidencia: `cffd8fa`; PG real, fase 2 con 17/17 (B10 a B14 incluidos).
- [x] **TAR-4 · Tablero: tabla, kanban y Gantt; los agentes solo proponen (fase 3).** (RF-26 a RF-37)
      Hecho cuando: ningún agente edita directo y A2 solo aplica campos sin dinero ni terceros.
      Evidencia: `88fe7c7`; PG real, fase 3 con 11/11.
- [x] **TAR-5 · Libro de costos por compromisos y los 8 malos financieros (fase 4).** (RF-61 a RF-77)
      Hecho cuando: el libro cuadra y los 8 malos los bloquea la base o el supervisor, ninguno solo la interfaz.
      Evidencia: `ad10e06`; PG real, fase 4 con 14/14 (MALO 1 a MALO 8 y F12).
- [x] **TAR-6 · Paquete para Contabilidad (fase 5).** (RF-78 a RF-90)
      Hecho cuando: la póliza propuesta cuadra, lleva código agrupador y UUID, y solo Contabilidad la acepta.
      Evidencia: `2948549`; PG real, contabilidad con 11/11 (K7 a K9 incluidos) y la re-verificación de cero.
- [x] **TAR-7 · Coordinador con interrupción y gasto imputado (fase 5).** (RF-69, RF-91 a RF-93)
      Hecho cuando: un resume falsificado no aplica nada y sin presupuesto no se llama al modelo.
      Evidencia: `2948549`; PG real, coordinador con 10/10 (C5 incluido).
- [x] **TAR-8 · Puerta A2A construida y cerrada (fase 5).** (RF-52 a RF-60)
      Hecho cuando: tarjeta re-firmada, otro kid, jti repetido, revocado, fuera de alcance y sobre tope se rechazan, y
      las llamadas tras revocar son 0.
      Evidencia: `2948549`; PG real, Puerta con 11/11; `recorridos.txt`: «tras revocar: 0».
- [x] **TAR-9 · Calendario y vigía (fase 6).** (RF-94 a RF-99)
      Hecho cuando: un reintento no duplica eventos y el vigía suspende por deriva de tarjeta.
      Evidencia: `e261a8a`; PG real, vigía con 7/7.
- [x] **TAR-10 · Métricas desde una capa semántica (fase 6).** (RF-100 a RF-104)
      Hecho cuando: cada cifra sumable cuadra al centavo con el libro y la RLS se respeta.
      Evidencia: `e261a8a`; PG real, métricas con 8/8; `recorridos.txt`: «cuadra al centavo con el libro».
- [x] **TAR-11 · Se siente como Arbrain sin saltarse un control (fase 7).** (RF-106 a RF-122)
      Hecho cuando: los 8 malos de la capa quedan bloqueados y el testigo del freno lo exige la base.
      Evidencia: `9a5581f`; PG real, testigo con 7/7 (K1 a K6); `187953f`: «apruébalo» dicho en voz no aprueba.
- [x] **TAR-12 · Corpus de intenciones medido a ciegas.** (requisito no funcional de intenciones)
      Hecho cuando: cada corpus se congela antes de medir y su tasa queda declarada.
      Evidencia: `edc531c` y `c360499`; `intenciones-*.json`: 58,7 % y 74,2 %, 0 irreversibles no pedidas en el 2.
- [x] **TAR-13 · Intercambio de un módulo sin tocar la capa.** (RF-120)
      Hecho cuando: el plan pasa del calendario a la capa solo en la composición y `tools/capa` queda sin diff.
      Evidencia: `eb062f7`; `intercambio.txt`: 8/8 rutas, 0 errores de consola.
- [x] **TAR-14 · Verificación independiente (fase 8).**
      Hecho cuando: un agente que no construyó re-corre los gates de cero y lo que encuentra queda arreglado o
      declarado.
      Evidencia: `51a42ab`, `2179687`, `34bd39c` y `8bb5115` (la cuarta pasada, sin ningún control roto);
      `verificacion-independiente.md`.
- [x] **TAR-15 · Las mitigaciones del registro de riesgo existen antes de firmarlo.** (RF-25, RF-87, RF-123)
      Hecho cuando: cada mitigación prometida tiene su prueba y su sabotaje.
      Evidencia: `7a89016` (S18, S19, K7 a K11 y F12); puntos 42 y 43 de «lo que podría estar mal».
- [x] **TAR-16 · C3, C4/AISIA, CDC y riesgos firmados por el laboratorio.**
      Hecho cuando: las cuatro piezas llevan la firma del laboratorio y el `validate` sigue en verde.
      Evidencia: `64b38e3` (2026-10-29); `C3.md` y `C4-AISIA.md` con «Aprobado por»; siete entradas en el registro.
- [x] **TAR-17 · `validate` en verde tras el último commit y merge.**
      Hecho cuando: 34/34 gates activos después del commit y el PR fusionado.
      Evidencia: entrada del CDC (34/34 sobre `7a89016`); #287 fusionado en `65072f1`.
- [x] **TAR-18 · Pruebas que no dependen de la fecha.**
      Hecho cuando: la suite pasa en cualquier mes sin parches de fecha.
      Evidencia: `98aad13` (#297, reloj fijo); hoy, 135/135 en el motor embebido.

## Abiertas

- [ ] **TAR-19 · Aprobación de esta spec.** Hecho cuando: el laboratorio la aprueba o la corrige y se actualiza su
      cabecera.
- [ ] **TAR-20 · Re-correr `npm run agora:pg`.** Hecho cuando: la salida en PostgreSQL real, de hoy o posterior, está
      pegada en la evidencia, en verde o con lo que cae nombrado (duda 1).
- [ ] **TAR-21 · Activar `agora:pg` en el padrón.** Hecho cuando: existe el perfil con Docker o el servicio Postgres en
      el CI y su CDC está firmado.
- [ ] **TAR-22 · Exigir el mensaje de origen a todo agente salvo el vigía** (C3, D-5). Hecho cuando: una propuesta de
      agente sin mensaje de origen la rechaza la base, con su sabotaje.
- [ ] **TAR-23 · Un rol de conexión por tipo de principal, sin superusuario** (C3, D-4). Hecho cuando: un agente con
      SQL libre no puede volverse persona, probado antes de cualquier despliegue fuera de la máquina.
- [ ] **TAR-24 · Medir en Supabase al dueño de las funciones definer** (punto 10). Hecho cuando: se mide si necesita
      `BYPASSRLS` o políticas propias, al migrar.
- [ ] **TAR-25 · Decidir el alta de la organización** (RF-122, duda 2). Hecho cuando: el alta crea la organización por
      un job de plataforma declarado (C7), o el requisito baja a «Fuera de alcance».
- [ ] **TAR-26 · Decidir el analista financiero** (duda 3). Hecho cuando: tiene lógica propia con su prueba, o baja a
      «Fuera de alcance».
- [ ] **TAR-27 · Cerrar las dos mitigaciones de la AISIA no encontradas** (dudas 4 y 5). Hecho cuando: el aviso del
      compositor y el mensaje completo al 100 % existen con su prueba, o la AISIA se revisa.
- [ ] **TAR-28 · Decidir las firmas con roles quitados** (puntos 40 y 41, duda 7). Hecho cuando: el laboratorio elige
      el criterio y, si cambia, la propuesta vuelve a pendiente con su prueba.
- [ ] **TAR-29 · Siembra del laboratorio con fechas relativas** (duda 8). Hecho cuando: el laboratorio de la app
      muestra el gasto del mes en curso.
- [ ] **TAR-30 · Clase de routing del coordinador** (C8). Hecho cuando: su CDC firmado nombra el modelo pineado, su
      alternativa abierta y la medición con el modelo real bajo el tope de la llave, con la AISIA revisada.
- [ ] **TAR-31 · Abrir la Puerta a un socio real.** Hecho cuando: se cumple el C3 §6, con la AISIA del socio y la doble
      firma humana en una categoría de prueba. Es checkpoint del laboratorio, fuera de este goal.
- [ ] **TAR-32 · Decidir el costo por llamada de la Puerta** (duda 9). Hecho cuando: cada llamada admitida deja su costo
      en el libro con su prueba, o la spec declara que solo cuenta el gasto de modelo.
- [ ] **TAR-33 · Poner al día el grafo del goal** (duda 10). Hecho cuando: los estados de nodos y lazos siguen la regla
      que elija el laboratorio y el nodo de gobernanza refleja las firmas del 2026-10-29.
