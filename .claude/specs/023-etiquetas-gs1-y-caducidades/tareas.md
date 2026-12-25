# Tareas 023 — Etiquetas GS1-128 y control de caducidades

> Una casilla marcada apunta a evidencia que **existe y se vio** al redactar (2026-12-25): un commit, una prueba que
> corrió en verde ese día, o una captura de `.datos/capturas/` de la copia principal (fuera de git, corrida del
> 2026-09-28; el número es el del archivo). Spec retroactiva: lo cerrado se cerró entre el 2026-09-25 y el
> 2026-09-29; lo abierto es lo que la spec deja como duda o lo que nadie ha corrido. Las rutas de prueba sin prefijo
> son de `tools/etiquetas-gs1/pruebas/`.

## Cerradas

- [x] **TAR-1 · Núcleo GS1 y revisión antes de imprimir** (RF-1..RF-9, RF-11..RF-13). Commit `b8b28931`.
      Hecho cuando: `nucleo.ts` (21) y `revision-y-zpl.ts` (10) en verde y las capturas 01 a 09 existen. → Visto.
- [x] **TAR-2 · SVG y ZPL equivalentes** (RF-10). Hecho cuando: `ida-y-vuelta.ts` decodifica las dos salidas a la
      cadena de origen. → «SVG y ZPL decodifican a la misma cadena GS1», verde el 2026-12-25.
- [x] **TAR-3 · Lectura y semáforo de cinco estados** (RF-14, RF-18..RF-20). Hecho cuando: la prueba «semáforo de cinco
      estados, cada uno con su acción» de `expediente.ts` en verde y las capturas 04, 11 y 21 existen. → Visto.
- [x] **TAR-4 · Impresión de punta a punta** (RF-23..RF-28). Commits `b8b28931` y `ac7fef99`. Hecho cuando: las cinco
      pruebas de `agente.ts` en verde (bytes exactos; rechazos sin credencial, falsa, ajena, vencida, reusada o con el
      ZPL cambiado; impresora caída; sin papel) y las capturas 10 y 12 existen. → Visto; `informe.json` da bytes
      iguales por agente y por Browser Print, en escritorio y en celular.
- [x] **TAR-5 · Labelary apagado y con aviso por uso** (RF-29). Hecho cuando: el visor exige el permiso de Ajustes y una
      casilla por uso. → `src/features/etiquetas/components/vista-etiqueta.tsx`. Sin prueba automática (TAR-30).
- [x] **TAR-6 · Catálogo, regla mixta e importación idempotente** (RF-30..RF-37). Hecho cuando: las tres pruebas de
      `importacion.ts` en verde (CSV y Excel dan el mismo plan; resubir no duplica) y las capturas 13 y 14 existen.
      → Visto; columnas de la exportación en `tools/etiquetas-gs1/src/importacion.ts`.
- [x] **TAR-7 · Zonas, tablero y FEFO** (RF-38..RF-41). Commit `db2098c9`. Hecho cuando: `ubicaciones.ts` (6) y
      `existencias.ts` (4) en verde y las capturas 15, 17 y 18 existen. → Visto.
- [x] **TAR-8 · Rollos: presupuesto contra gasto** (RF-121..RF-123). Commit `49f15356`. Hecho cuando: `consumibles.ts`
      (5) en verde y la captura 16 existe. → Visto.
- [x] **TAR-9 · Cadena, anclaje, firma y Merkle** (RF-42..RF-53). Commit `fdd33a17`. Hecho cuando: `cadena.ts` (12) en
      verde, con los vectores de RFC 8785, RFC 6962 y FIPS 180-4, y las capturas 19, 23 y 24 existen. → Visto.
- [x] **TAR-10 · Recepción con regla de 2/3 y devolución** (RF-54, RF-55). Hecho cuando: «con 90 dias de vida util, 59
      se RECHAZA con devolucion y evidencia; 60 entra» en verde y la captura 20 existe. → Visto.
- [x] **TAR-11 · Agente de riesgo** (RF-56..RF-60). Hecho cuando: las tres pruebas del agente en `expediente.ts` en
      verde y la captura 22 existe. → Visto; `informe.json` muestra al agente bloqueado en la sucursal manipulada.
- [x] **TAR-12 · Ventas del ERP para el agente** (RF-61). Commit `97742b44`. Hecho cuando: `ventas-erp.ts` (3) en
      verde. → Visto. La fase 5 de la prueba efímera no se corrió aquí (TAR-27).
- [x] **TAR-13 · Inventario físico ciego y rol de conteo** (RF-62..RF-67). Commits `1748e2a3` y `f9dbba93`. Hecho
      cuando: `conteo.ts` (5) y `src/features/etiquetas/pruebas/roles.ts` (3) en verde y las capturas 25 a 27 existen.
      → Visto; `informe.json` da 403 al dispositivo de conteo en lotes, expediente y abrir conteo.
- [x] **TAR-14 · Fotos del artículo** (RF-68..RF-74). Commits `8d96558c` y `108e29ab`. Hecho cuando:
      `recepcion-foto.ts` del núcleo (15) y de la app (3) en verde y la captura 28 existe. → Visto.
- [x] **TAR-15 · Códigos del proveedor y GTIN desconocido** (RF-15..RF-17, RF-75, RF-76). Hecho cuando: las pruebas de
      EAN/UPC/ITF, Digital Link, QR de publicidad y pieza contra caja en verde y las capturas 29 y 30 existen. → Visto.
- [x] **TAR-16 · Analizador de fechas impresas y propuesta** (RF-77..RF-87). Commits `92e4dfd8` y `d157ffbc`. Hecho
      cuando: `lectura-caducidad.ts` (22) en verde, las capturas 31 a 33 existen y la tabla del banco está en el
      SDD §11. → Visto.
- [x] **TAR-17 · Confirmación humana, pendiente y cadena** (RF-88..RF-96). Hecho cuando: las pruebas de recepción con
      foto en verde y las capturas 34 a 36 existen. → Visto; la medición en uso vive en
      `components/bandeja-revisiones.tsx`.
- [x] **TAR-18 · Escanear por zona y por rol** (RF-97..RF-109). Commits `e2d385d9` y `165527ef`. Hecho cuando:
      `zonas.ts` (13) y `zonas-app.ts` (5, con el centinela de 137 cajas) en verde y las capturas 37 a 39 y 43 existen.
      → Visto.
- [x] **TAR-19 · Rondas, conteo cíclico y día del supervisor** (RF-110..RF-116). Hecho cuando: las pruebas de ronda y
      cíclico de `zonas.ts` en verde y las capturas 40 a 42 existen. → Visto.
- [x] **TAR-20 · Cola sin señal** (RF-117, RF-118). Hecho cuando: la captura 44 existe. → Visto
      (`src/features/etiquetas/services/cola.ts`).
- [x] **TAR-21 · GTIN anteriores** (RF-21, RF-22). Commit `d1739376`. Hecho cuando: `codigos-anteriores.ts` (5) en verde
      y la captura 45 existe. → Visto.
- [x] **TAR-22 · Foto del inventario en la recepción** (RF-119, RF-120). Commit `9cf714a2`. Hecho cuando:
      `inventario-en-recepcion.ts` (4) en verde. → Visto.
- [x] **TAR-23 · Laboratorio de la herramienta** (RF-124..RF-127). Commit `7691dac0`. Hecho cuando:
      `laboratorio.ts` (4) en verde y la captura 46 existe. → Visto; `informe.json`: 68 casos, 68 pasan, con motor.
- [x] **TAR-24 · Gate en `validate`**. Hecho cuando: `prueba:etiquetas` figura activo en `.claude/gates.json` con su CDC
      firmado. → Visto (CDC del 2026-09-27 en `bitacora-cdc/2026-trimestre-3.md`).
- [x] **TAR-25 · Propuesta de tablas para el ERP escrita**. Hecho cuando: los dos `.sql` y `prueba-efimera.sh` existen
      en `migraciones/`. → Visto. Que pase (a) a (v) solo consta en el SDD y los commits (TAR-27).

## Abiertas

- [ ] **TAR-26 · Aprobación de esta spec**. Hecho cuando: el laboratorio la aprueba y responde o acepta sus dudas.
- [ ] **TAR-27 · Correr la prueba efímera de la propuesta ERP**. Hecho cuando: `prueba-efimera.sh` sale en verde de (a)
      a (v) y en su fase 5, con la salida pegada y su fecha.
- [ ] **TAR-28 · Trazar cada RF a su prueba o captura**. Hecho cuando: una tabla RF → evidencia cubre los 127; la
      traza de arriba es por bloque.
- [ ] **TAR-29 · Pruebas en físico** (SDD §7). Hecho cuando: Zebras de 203 y 300 dpi, Browser Print instalado y
      pistolas reales imprimen y leen las etiquetas de referencia, con la medición del símbolo.
- [ ] **TAR-30 · Labelary contra el servicio real, o retirarlo**. Hecho cuando: el laboratorio decide y, si se queda,
      una prueba lo ejercita con la casilla de aviso.
- [ ] **TAR-31 · Central separado de los sitios**, si se decide. Hecho cuando: la firma vive en el agente de cada sitio
      y el ancla viaja al central por red, con las mismas pruebas de anclaje en verde.
- [ ] **TAR-32 · Nonces del agente y etiquetado con revisión abierta**, si se decide. Hecho cuando: una prueba cubre
      el reinicio del agente dentro de la vida de la credencial, o el bloqueo del etiquetado manual.
- [ ] **TAR-33 · Medir el motor con fotos de andén** y fijar sus umbrales (y medir GLM-OCR). Hecho cuando: la tabla del
      banco incluye fotos de celular a resolución normal y los umbrales salen de ella.
- [ ] **TAR-34 · Umbrales de calidad**. Hecho cuando: semáforo, vida mínima y porcentajes de promoción dejan de estar
      marcados como ejemplo por decisión de calidad.
- [ ] **TAR-35 · Modelo de amenazas C3 consolidado**. Hecho cuando: un documento reúne las superficies del plan con
      sus controles y los huecos declarados.
- [ ] **TAR-36 · Corregir los desfases de documentación**. Hecho cuando: el README de la herramienta da la cifra de
      pruebas medida y el SDD §1 dice cinco estados de semáforo.
- [ ] **TAR-37 · Empaquetar la herramienta**, si se decide. Hecho cuando: `npm run empaqueta etiquetas-gs1` sale en verde.
- [ ] **TAR-38 · Primera cadena real**. Hecho cuando: el laboratorio fija la cadena, el KPI, los plazos de retención y
      si hace falta una AISIA propia, y vuelve a firmar `src/features/etiquetas/BUSINESS_LOGIC.md`.
