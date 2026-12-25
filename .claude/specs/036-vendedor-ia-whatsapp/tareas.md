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

- [ ] **TAR-24 · Aprobación del laboratorio de esta spec retroactiva**, con sus dudas abiertas.
      Hecho cuando: la cabecera de `spec.md` dice «aprobada» con fecha y quién decide.
- [ ] **TAR-25 · La línea `> **Spec**:` en el goal.**
      Hecho cuando: `docs/goals/ventas-ia-waba.md` nombra `.claude/specs/036-vendedor-ia-whatsapp/` en su cabecera y
      `node scripts/verifica-specs.mjs` lo da en verde. Fuera de este encargo: no se tocó el goal.
- [ ] **TAR-26 · Endurecer la guarda del canal real y probarla.**
      Hecho cuando: una prueba demuestra que ningún transporte real (Meta o un BSP con otro dominio) arranca sin C3 y C4
      firmados, y que la declaración en el entorno sola no basta.
- [ ] **TAR-27 · Firmar C3 y C4** (paso 1 del checklist del primer número).
      Hecho cuando: los dos documentos llevan firma humana con rol y fecha y viven donde la gobernanza los lee.
- [ ] **TAR-28 · CDC del routing y corrida real del arnés de 200** (P-04).
      Hecho cuando: la clase `agente-ventas-whatsapp` está en `.claude/routing-modelos.json` con su CDC firmado y el caso
      `modelo-real-200` deja de decir «no medido».
- [ ] **TAR-29 · Custodia de los tokens** (P-02).
      Hecho cuando: los tokens viven en un vault fuera del entorno y de la memoria del proceso, con rotación escrita.
- [ ] **TAR-30 · Procesador de pagos** (P-03).
      Hecho cuando: el pago se verifica contra la API del procesador elegido antes de marcar «pagado».
- [ ] **TAR-31 · Retención y borrado** (P-07).
      Hecho cuando: hay plazos decididos por el laboratorio y aplicados por inquilino y por contacto.
- [ ] **TAR-32 · Calibrar la frontera del número** con el tráfico del piloto.
      Hecho cuando: los límites de 20, 40 y 400 dejan de ser ficticios para la pyme piloto.
- [ ] **TAR-33 · Documentación al día.**
      Hecho cuando: el README de la herramienta dice el conteo real de pruebas y los comentarios de `src/a2a/` nombran
      el SDK 1.3.0.
