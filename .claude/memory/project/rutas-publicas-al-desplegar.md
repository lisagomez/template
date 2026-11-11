# Rutas públicas al desplegar

**Al día al:** 2026-10-07

> revisión C3 del 02/10 (PR #209) de qué queda en internet al desplegar la app; dos huecos (A2A abierto sin llave, registro + subida del reel llena el disco) y decisiones pendientes
>
> Su línea del índice decía: revisión C3 (#209) y /a2a cerrado (#210), los dos mergeados el 07/10 (no el 02/10); falta decidir rutas locales (reel llena el disco) y registro

Revisión del 2026-10-02 en `docs/REVISION-rutas-publicas.md` (PR #209), antes del primer despliegue
(el estudio pymes para su piloto). Caddy manda todo el dominio a la app; el proxy solo cubre el reel.

- Casi todo cierra solo en producción: la app solo recibe del compose Supabase, OpenRouter y la llave
  A2A, así que dictado, etiquetas y ventas-whatsapp responden 503. **Esa premisa era falsa hasta el #226
  (mergeado el 07/10)**: `.env.production` entraba en la imagen y Next lo cargaba. El #209 lleva la corrección fechada.
- **Huecos:** el puente `/a2a` del extractor falla ABIERTO si `A2A_API_KEY` está vacía, y
  `configura:deploy` solo lo informa. Y la subida del reel guarda el bruto de 200 MB antes de ver si
  procesa, con el registro de Supabase posiblemente abierto: llena el disco.
- Menores sin guarda: `/api/laboratorio/estado` (un proceso por petición) y `/api/dictado`.
- **Punto 1 aprobado (02/10) pero NO mergeado hasta el 07/10**: el #210 se quedó abierto y con conflictos; el 07/10 se
  mezcló main (`573174c`, sin la regla A2A en modo despacho) y el #209 (`50228a4`); los dos con validate 31/31; **mergeados el 07/10**: #209 en `5d7d90a` y #210 en `1832baa`. Contenido del #210: A2A apagado en producción sin llave (503), 404 en Caddy,
  llave en tiempo constante, `configura:deploy` avisa sin llave y bloquea con llave < 32.
- Recomendado, sin decidir (puntos 2 y 3): lista de rutas solo locales
  con 404 en producción y su prueba (meterla al validate = CDC); registro cerrado en Supabase.

**Why:** el plan del piloto exige esta revisión antes de desplegar, y el contrato del extractor dice
«solo red interna» sin que nada lo haga cumplir.
**How to apply:** antes de desplegar, confirmar qué decidió el laboratorio sobre el §4. #204 y #209
suman un documento cada uno y dejan la vista del inventario en 230: el segundo que se mezcle
regenera `npm run inventario:vista`. Ver [business-logic-por-producto](../project/business-logic-por-producto.md) y
[validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md).
