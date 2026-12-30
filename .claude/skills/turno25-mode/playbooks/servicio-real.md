# Servicio real: paneles de terceros, credenciales y despliegues

**El laboratorio da los clics; tú preparas, lees y verificas.**

1. Antes de tocar una cuenta real tiene que estar lo que pide la gobernanza: C3 y C4 si es un canal externo, el
   anexo que autoriza la prueba, y la puerta de prueba en el código. Esa puerta solo se abre con una opción
   explícita, y todo despliegue sin la opción la cierra.
2. En un panel ajeno (Meta, Cloudflare, un banco), los clics los da el laboratorio. Tú le dices dónde, con el nombre
   exacto del botón, y lees sus capturas. Nunca le digas que pulse «Remove» o «Delete» sin saber qué revoca.
3. Los secretos los entrega el laboratorio por una terminal WSL aparte, en líneas cortas con `read -rsp` o con un
   script en `~/` (`.claude/memory/feedback/pasar-secretos-sin-chat.md`). Se verifican enmascarados: el largo, como
   mucho 4 caracteres y una llamada de solo lectura a la API.
4. Las capturas y los videos que pueden llevar un secreto (un cURL, una pantalla de la API) se miran primero en
   pequeño. Se tapa el secreto, y solo la copia tapada se mira legible.
5. Identifica con llamadas de solo lectura, antes de escribir, qué id es cuál. No lo supongas.
6. Al terminar: retira lo sembrado, cierra la puerta, borra la copia local del secreto y pide que se revoque lo
   temporal. Verifica cada cosa: que la API dé el token por inválido y que la operación cerrada responda «cerrada».
7. Lo que queda en el repo va sin datos privados: ni ids de cuentas, ni URLs privadas, ni teléfonos, ni nombres
   legales. Haz `grep` del diff antes del commit.
8. Si un secreto acabó en la transcripción o en un archivo, pasa a `incidente`.
