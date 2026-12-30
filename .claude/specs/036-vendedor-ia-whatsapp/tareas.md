# Tareas 036 — Vendedor con IA en WhatsApp para pymes (fases 0 a 3, en el laboratorio)

> Spec retroactiva: lo cerrado se cerró antes de escribirla (#195 y #198, 2026-10-01). Una casilla marcada apunta a
> una prueba o un archivo que existe y se verificó el 2026-12-25; las pruebas son las de `tools/ventas-whatsapp/pruebas/`
> (98 en verde ese día). Lo abierto es lo que el laboratorio tiene que decidir o firmar antes del piloto.

## Cerradas

- [x] **TAR-1 · Simuladores de Meta, del cliente final y del procesador.** (RF-1 a RF-4)
      Hecho cuando: el circuito corre entero contra `src/simulador/` y cada forma no verificada dice «SUPUESTO».
      Evidencia: `pruebas/canal.ts` («lectura de webhooks: referral CTWA, order, interactivos, nfm_reply…») y la tabla
      de divergencias de `piloto/REPORTE.md` §2.
- [x] **TAR-2 · Canal de la fase 0.** (RF-6 a RF-12)
      Hecho cuando: firma inválida da 401 sin encolar, la ráfaga de 300 acusa en menos de 1 s y los reintentos en
      desorden no dejan duplicados. Evidencia: `pruebas/canal.ts` (seis pruebas) y `pruebas/robustez.ts` (cola durable);
      la normalización 521 → 52 en `src/comun/base.ts`, ejercida por los webhooks de `pruebas/canal.ts`.
- [x] **TAR-3 · Ventanas, costeo y cronómetro.** (RF-13 a RF-17, RF-58, RF-81, RF-82)
      Hecho cuando: las ventanas de 24 h y 72 h y el cupo no verificado dan el precio esperado. Evidencia:
      `pruebas/ventanas-costo.ts` (seis pruebas) y `pruebas/cronometro.ts` (dos).
- [x] **TAR-4 · Coexistencia.** (RF-18 a RF-22)
      Hecho cuando: el eco del dueño calla al agente 2 h, el historial no se duplica y la desconexión pausa al inquilino.
      Evidencia: `pruebas/coexistencia.ts` (tres) y la prueba del eco en `pruebas/traspaso.ts`.
- [x] **TAR-5 · Agente acotado al negocio y arnés adversarial.** (RF-24, RF-25, RF-27 a RF-31)
      Hecho cuando: 200 conversaciones adversariales entregan cero fechorías, con el optimizador apagado y encendido.
      Evidencia: `pruebas/agente.ts` (siete), incluida «el modelo real sin llave responde «no medido»».
- [x] **TAR-6 · Traspaso a humano y bandeja.** (RF-32 a RF-38)
      Hecho cuando: los cinco disparadores pasan la conversación y el dueño la toma, contesta y la libera. Evidencia:
      `pruebas/traspaso.ts` (siete).
- [x] **TAR-7 · Optimización y mensajes ricos.** (RF-39 a RF-41)
      Hecho cuando: el A/B ahorra tokens sin bajar resolución ni conversión y la compactación no rebasa límites.
      Evidencia: `pruebas/optimizacion.ts` (dos); el costo nulo sin datos de uso en `src/agente/modelos.ts`.
- [x] **TAR-8 · Opt-in y aviso de privacidad.** (RF-42)
      Hecho cuando: el primer contacto queda con opt-in fechado y el primer mensaje lleva el aviso. Evidencia: el caso
      `saludo-catalogo` de `src/laboratorio/casos.ts` (declara y da «pasa») y `src/agente/orquestador.ts`.
- [x] **TAR-9 · Frontera del número y lista de bloqueo.** (RF-43 a RF-46)
      Hecho cuando: una granja gasta solo los primeros 40 contactos y un cliente de antes sigue atendido. Evidencia:
      `pruebas/frontera.ts` (cuatro) y el límite por remitente en `pruebas/robustez.ts`.
- [x] **TAR-10 · Comercio: catálogo, carrito, liga, pago y conciliación.** (RF-47 a RF-49, RF-52 a RF-57)
      Hecho cuando: `order` → carrito → liga → pago → estado, el pago duplicado no cobra dos veces y la conciliación da
      cero diferencias. Evidencia: `pruebas/comercio.ts` (siete).
- [x] **TAR-11 · Flows con cifrado de ida y vuelta.** (RF-50, RF-51)
      Hecho cuando: el endpoint responde 432, 421 y 427 donde toca y la reserva se completa por el Flow dinámico.
      Evidencia: `pruebas/flows.ts` (tres) y los cuatro JSON de `flows/`.
- [x] **TAR-12 · Atribución, Conversions API y tablero.** (RF-59 a RF-69)
      Hecho cuando: `ctwa_clid` → `Purchase` aceptado una sola vez, la etiqueta orgánica se quita antes del agente y el
      ROAS queda a ±10 % del Administrador simulado. Evidencia: `pruebas/atribucion.ts` (seis); los QR por
      `message_qrdls` en `src/meta/graph.ts`.
- [x] **TAR-13 · Pasarela A2A con Agent Card firmada.** (RF-26, RF-70 a RF-74)
      Hecho cuando: el circuito corre con `pedidos` y `atribucion` remotos, la tarjeta alterada se rechaza y lo ajeno
      responde «no existe». Evidencia: `pruebas/a2a.ts` (cuatro).
- [x] **TAR-14 · Aislamiento entre inquilinos.** (RF-75, RF-76)
      Hecho cuando: el restaurante no lee, no gasta ni atribuye lo de la tienda. Evidencia: `pruebas/aislamiento.ts`
      (cinco) y la RLS de `pruebas/esquema.ts`.
- [x] **TAR-15 · Trazabilidad y seudónimos.** (RF-77 a RF-80)
      Hecho cuando: la cadena verifica, no lleva datos personales y delata alteración, borrado y reescritura.
      Evidencia: `pruebas/trazabilidad.ts` (cuatro).
- [x] **TAR-16 · Laboratorio y compuertas.** (RF-83 a RF-85)
      Hecho cuando: cada caso da el estado que declara y ninguna cifra finge ser real. Evidencia:
      `pruebas/laboratorio.ts` (tres); 13 casos en `src/laboratorio/casos.ts` (9 «pasa», 4 «no medido»).
- [x] **TAR-17 · Esquema propuesto, validado en efímero y no aplicado.** (RF-86)
      Hecho cuando: el esquema se aplica dos veces en PGlite, toda tabla lleva `inquilino_id` y RLS, y la idempotencia
      es única por inquilino. Evidencia: `pruebas/esquema.ts` (tres); el archivo vive fuera de `supabase/migrations/`.
- [x] **TAR-18 · Línea N-01, números.** (RF-87 a RF-89)
      Hecho cuando: el alta completa no deja el PIN en ningún lado y un número liberado espera 90 días. Evidencia:
      `pruebas/numeros.ts` (cinco).
- [x] **TAR-19 · Línea N-02, BSP propio y alta segura.** (RF-90 a RF-96, RF-23)
      Hecho cuando: el código vive 30 s, el token va solo a la bóveda tras la suscripción, la WABA ajena no deja token y
      el tope de crédito no corta el servicio. Evidencia: `pruebas/bsp.ts` (cinco) y `pruebas/alta-segura.ts` (cinco).
- [x] **TAR-20 · La app: panel, laboratorio, plataforma y rutas.** (RF-5, RF-68)
      Hecho cuando: existen las tres páginas y las rutas de `src/app/api/ventas-whatsapp/`, y la configuración rechaza la
      Graph API real sin la declaración de C3 y C4. Evidencia: los archivos en `main` desde el #198 y
      `src/features/ventas-whatsapp/services/servidor/configuracion.ts`. La guarda no tiene prueba: ver TAR-26.
- [x] **TAR-21 · Paquete del piloto en borrador.**
      Hecho cuando: están C3, C4, la propuesta de CDC, las decisiones abiertas con recomendación y el checklist del
      primer número, todos sin firmar. Evidencia: los nueve archivos de `tools/ventas-whatsapp/piloto/`.
- [x] **TAR-22 · Roadmaps generados del código.**
      Hecho cuando: `piloto/ROADMAP-*.md` coincide con lo que generan las funciones. Evidencia: `pruebas/roadmaps.ts`
      (cuatro).
- [x] **TAR-23 · Mantenimiento posterior en `main`.**
      Hecho cuando: el SDK de A2A está en 1.3.0 con su CDC firmado (2026-11-20) y las cifras de Meta salen del glosario.
      Evidencia: `.claude/gobernanza/BITACORA-CDC.md` (entrada del 2026-11-20) y `pruebas/glosario.ts` (L10, dos).

## Abiertas

- [x] **TAR-24 · Aprobación del laboratorio de esta spec retroactiva**, con sus dudas abiertas.
      Hecho cuando: la cabecera de `spec.md` dice «aprobada» con fecha y quién decide.
      Evidencia: el laboratorio la aprobó el 2026-12-26, junto con el plan del modo agencia. Las dudas siguen abiertas.
- [x] **TAR-25 · La línea `> **Spec**:` en el goal.**
      Hecho cuando: `docs/goals/ventas-ia-waba.md` nombra `.claude/specs/036-vendedor-ia-whatsapp/` en su cabecera y
      `node scripts/verifica-specs.mjs` lo da en verde. Fuera de este encargo: no se tocó el goal.
      Evidencia: la línea entró con el #472; `verifica-specs` en verde el 2026-12-26.
- [ ] **TAR-26 · Endurecer la guarda del canal real y probarla.**
      Hecho cuando: una prueba demuestra que ningún transporte real (Meta o un BSP con otro dominio) arranca sin C3 y C4
      firmados, y que la declaración en el entorno sola no basta.
      (2026-12-26) El plan del modo agencia encontró otra forma de saltarla: un host con punto final
      (`graph.facebook.com.`). El host normalizado y el BSP de otro dominio entran en la fase 1 (TAR-36); que la
      declaración sola no baste sigue abierto aquí.
      (2026-12-27) Hecho en la fase 1: solo el simulador local arranca sin la declaración, con prueba que entra por la
      configuración de la app. Sigue abierto que la declaración sola no baste.
- [ ] **TAR-27 · Firmar C3 y C4** (paso 1 del checklist del primer número).
      Hecho cuando: los dos documentos llevan firma humana con rol y fecha y viven donde la gobernanza los lee.
      (2026-12-28) En el modo agencia lo cubren TAR-44 y TAR-45. Los borradores de `piloto/` siguen sin firmar, para el
      vendedor de una pyme sola.
- [ ] **TAR-28 · CDC del routing y corrida real del arnés de 200** (P-04).
      Hecho cuando: la clase `agente-ventas-whatsapp` está en `.claude/routing-modelos.json` con su CDC firmado y el caso
      `modelo-real-200` deja de decir «no medido».
- [ ] **TAR-29 · Custodia de los tokens** (P-02).
      Hecho cuando: los tokens viven en un vault fuera del entorno y de la memoria del proceso, con rotación escrita.
      Avance (2026-12-28): decidida por el laboratorio (Cloudflare, el custodio envía, token de sistema de 60 días) y
      construida contra el simulador, con la rotación escrita en el README de la herramienta. Desplegada el 2026-12-29
      en la cuenta de Cloudflare `t25-custodio`, sin ningún token real. Probada el 2026-12-30 con el número de prueba,
      por la puerta de prueba: la plantilla llegó y la puerta quedó cerrada (plan § «El custodio de los tokens»).
- [ ] **TAR-30 · Procesador de pagos** (P-03).
      Hecho cuando: el pago se verifica contra la API del procesador elegido antes de marcar «pagado».
- [ ] **TAR-31 · Retención y borrado** (P-07).
      Hecho cuando: hay plazos decididos por el laboratorio y aplicados por inquilino y por contacto.
- [ ] **TAR-32 · Calibrar la frontera del número** con el tráfico del piloto.
      Hecho cuando: los límites de 20, 40 y 400 dejan de ser ficticios para la pyme piloto.
- [ ] **TAR-33 · Documentación al día.**
      Hecho cuando: el README de la herramienta dice el conteo real de pruebas y los comentarios de `src/a2a/` nombran
      el SDK 1.3.0.

## Modo agencia (enmienda del 2026-12-26)

> Del plan del modo agencia (`plan.md`, «Modo agencia»), **aprobado el 2026-12-26**. Una tarea por fase,
> más lo que pide el primer cliente real fuera del código. Nada de esto está construido.

- [x] **TAR-34 · Aprobación del laboratorio del plan del modo agencia.**
      Hecho cuando: la cabecera de «Modo agencia» en `plan.md` dice «aprobado», con la fecha y quién decide.
      Evidencia: el laboratorio lo aprobó el 2026-12-26, después de fusionar el #476. No firma el C3 (TAR-44).
- [x] **TAR-35 · Fase 0, Meta al día.** (RF-90, RF-100)
      Hecho cuando: el alta usa la forma de Embedded Signup v5 (empieza por el número, `messaging_account_ids`,
      `is_on_biz_app`), el código vence a los 5 min, la cuenta de WhatsApp y la Messaging account van separadas y
      `ficticio` deja de ser un literal. Las pruebas de `bsp` y `alta-segura`, en verde con esa forma.
      Evidencia: 2026-12-27, `pruebas/bsp.ts` (v5, coexistencia, 5 min, pool reservado antes de la ventana) y
      `pruebas/alta-segura.ts` en verde; el paquete, 100 de 100. Lo que salió: `plan.md`, «Lo que salió al construir».
- [x] **TAR-36 · Fase 1, cerrar lo que fuga.** (RF-137, RF-138, RF-141 y TAR-26)
      Hecho cuando: un modelo espía no ve el teléfono de quien escribe en ninguna petición; la misma persona tiene un
      id distinto en cada cliente; una plantilla desconocida se rechaza; `graph.facebook.com.` y un BSP de otro dominio
      no arrancan sin la declaración; el almacén puede borrar.
      Evidencia: `tools/ventas-whatsapp/pruebas/agencia-fugas.ts`, 8 pruebas, y seis contrapruebas que la ponen en rojo,
      una por arreglo; el paquete da 108 en verde el 2026-12-27.
- [x] **TAR-37 · Fase 2, alta y encendido.** (RF-97 a RF-107)
      Hecho cuando: cada RF tiene su prueba, un cliente con un requisito pendiente no enciende y dice cuál, y la falta de
      pago pausa sin reintentar.
      Evidencia: `tools/ventas-whatsapp/pruebas/agencia-alta.ts`, una prueba por RF más la del aviso de un pago tras la
      pausa, y doce contrapruebas que la ponen en rojo; el paquete da 120 en verde el 2026-12-27.
- [x] **TAR-38 · Fase 3, traspasos al teléfono.** (RF-108 a RF-111)
      Hecho cuando: el traspaso avisa fuera del chat sin texto de la conversación, fuera de horario dice a qué hora
      contestan y el recordatorio sale una sola vez, y ninguna si el dueño ya contestó.
      Evidencia: `tools/ventas-whatsapp/pruebas/agencia-traspasos.ts`, una prueba por RF más la del horario con zona, y
      ocho contrapruebas que la ponen en rojo; el paquete da 125 en verde el 2026-12-27.
      (2026-12-27) Al revisar el PR, el laboratorio decidió que el horario no es opcional: RF-157, requisito de
      encendido, con su prueba en `agencia-alta.ts` y su contraprueba. El paquete da 126 en verde.
- [x] **TAR-39 · Fase 4, lo que se guarda.** (RF-129 a RF-136 y RF-139)
      Hecho cuando: con el reloj 31 días adelante no queda texto en ninguna colección y las cifras siguen; la ficha
      rechaza lo que no está en su lista; el olvido borra y se confirma al cliente.
      Evidencia: `tools/ventas-whatsapp/pruebas/agencia-guardado.ts`, una prueba por RF (RF-129 con RF-130, RF-131 con
      RF-132, RF-134 con RF-135), y once contrapruebas que la ponen en rojo; el paquete da 132 en verde el 2026-12-27.
- [x] **TAR-40 · Fase 5, revisar y corregir.** (RF-112 a RF-118)
      Hecho cuando: una persona sin asignación recibe lo mismo que ante un cliente inexistente, cada acceso queda en la
      cadena y cada respuesta lleva su versión.
      Evidencia: `tools/ventas-whatsapp/pruebas/agencia-revision.ts`, una prueba por RF, y once contrapruebas que la
      ponen en rojo; el paquete da 139 en verde el 2026-12-27.
- [x] **TAR-41 · Fase 6, laboratorio y aprobación.** (RF-119 a RF-128 y RF-144 a RF-156)
      Hecho cuando: un cambio que rompe un caso no enciende y nombra el caso; un precio que el cliente no confirmó no
      enciende nunca; un cambio de comportamiento no lo aprueba quien lo escribió; la vuelta atrás y el freno de un
      tema actúan al instante; un caso común con 8 palabras de una conversación guardada se rechaza sin decir de cuál.
      Evidencia: `tools/ventas-whatsapp/pruebas/agencia-laboratorio.ts` y `agencia-aprobacion.ts`, una prueba por RF,
      y `agencia-freno.ts` (el tema dicho con otras palabras); 44 contrapruebas que las ponen en rojo; el paquete da
      168 en verde el 2026-12-27.
- [x] **TAR-42 · Fase 7, costos y salida.** (RF-140, RF-142 y RF-143)
      Hecho cuando: el reporte del mes marca lo no verificado, y tras la salida no queda nada del cliente salvo una
      constancia firmada sin datos personales.
      Evidencia: `tools/ventas-whatsapp/pruebas/agencia-informe.ts` (RF-140 y RF-147) y `agencia-salida.ts` (RF-142 y
      RF-143); 32 contrapruebas que las ponen en rojo; el paquete da 179 en verde el 2026-12-28.
- [x] **TAR-43 · Fase 8, panel y recorrido de punta a punta.** (criterios de finalización del modo agencia)
      Hecho cuando: el recorrido de la spec corre entero con dos clientes sintéticos y un contacto que escribe a los
      dos, el esquema extendido se valida en PGlite sin aplicarse y `validate` sale en verde.
      Evidencia: `tools/ventas-whatsapp/pruebas/agencia-recorrido.ts`, `agencia-cobertura.ts` y `esquema.ts`; la
      página `/agencia-ventas-whatsapp` con sus capturas a 1440 y 390 px; el paquete da 196 en verde el 2026-12-28
      y 15 contrapruebas en rojo.
- [x] **TAR-44 · Firmar el C3 del modo agencia.**
      Hecho cuando: la sección C3 de «Modo agencia» en `plan.md` lleva firma humana con rol y fecha.
      Evidencia: firmado por el laboratorio al fusionar su PR, con rol; la fecha es la de la fusión (GOBERNANZA §2,
      CDC del 2026-12-28). Firma también, por referencia, las filas del C3 del laboratorio que valen para cada bot.
- [x] **TAR-45 · Rehacer y firmar la AISIA del modo agencia.**
      Hecho cuando: hay una AISIA del modo agencia, firmada, donde la gobernanza la lee. La de
      `piloto/C4-AISIA-BORRADOR.md` es del modelo de una pyme.
      Evidencia: `.claude/gobernanza/AISIA-ventas-whatsapp-agencia.md`, firmada al fusionar el mismo PR. Su decisión
      no autoriza conectar ningún cliente real: pone ocho condiciones antes del gate del primer número.
- [ ] **TAR-46 · Retención de los respaldos.**
      Hecho cuando: el inventario de respaldo (`BUSINESS_LOGIC.md` §4) fija 30 días o menos para el almacén del modo
      agencia, o deja el texto fuera.
- [ ] **TAR-47 · Revisión del registro de accesos.**
      Hecho cuando: el laboratorio decide quién revisa los accesos de la cadena y cada cuánto, y queda escrito.
