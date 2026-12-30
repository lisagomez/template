# Registro de incidentes

> Control **C6** de `GOBERNANZA.md`. **Append-only**: se añade una entrada por incidente;
> **nunca se edita una pasada**.
>
> El procedimiento (`plantillas/incidente.md`) decía qué hacer y no tenía dónde escribirlo.
> Este archivo es ese hueco cerrado.

## Este archivo nace vacío en cada proyecto

Y es a propósito. Un registro de incidentes es **del proyecto que los sufre**: heredar los
de otro no aporta nada y sí confunde — nadie sabe si esa fuga le ocurrió a él.

Lo que **sí** viaja de un incidente pasado es su aprendizaje, y viaja donde muerde: una
regla en *Reglas de Código*, un caso en el corpus, una comprobación en el verificador. Si
un incidente ajeno no dejó ninguna de esas tres cosas, tampoco tenía nada que enseñarte.

> El historial de la instancia donde nació este template está en la rama `golden-sets`,
> archivo `historial-incidentes.md`. Se conserva por trazabilidad, no como herencia.

## Formato

```markdown
### <fecha ISO> — <título> — <contenido | vector abierto>
- **Qué pasó**:
- **Cómo se detectó**:
- **Contención**:
- **Clasificación**: ¿salió dato? ¿lo detuvo un gate? ¿ningún gate lo vio?
- **Cierre** (las tres, o no está cerrado):
  - Caso de regresión: <identificador; el contenido vive en `golden-sets`>
  - Aprendizaje: <dónde quedó, y que sea un sitio que obligue>
  - Riesgo residual: <entrada en REGISTRO-RIESGO.md, o "ninguno">
```

**Un incidente cerrado sin caso de regresión no está cerrado: está olvidado.** Y un caso
que existe pero nunca se ha ejecutado no es evidencia de nada — solo prueba que alguien lo
escribió.

---

## Entradas

### 2026-10-12 — Un token de Vercel viajó dentro de las funciones de la vitrina — vector abierto, cerrado con gate nuevo
- **Qué pasó**: al enlazar el proyecto de Vercel de la vitrina de Soporte SAP, `vercel link` (63.1.2) dejó en la raíz
  del worktree un `.env.local` con `VERCEL_OIDC_TOKEN`: un token de desarrollo de ese mismo proyecto, emitido para
  12 horas. `@vercel/next` (22.0.1) mete todo `.env` y `.env.*` de la raíz en cada función del servidor, sin mirar
  `outputFileTracingExcludes` ni `.dockerignore`. En su nube construye desde Git y no los ve; la vitrina se construye en
  la máquina del laboratorio y se sube con `--prebuilt`. El token viajó en los dos primeros despliegues
  (`dpl_GWe5bQGWVkiMFVGw2zoqqmuSc2Zc` y `dpl_6e7gMZZqt9WszNvUaeoKDLRxhNXC`).
- **Cómo se detectó**: lo encontró el agente revisando qué se había subido después del segundo despliegue. La primera
  búsqueda dio 0 coincidencias en falso: el código de las funciones no está copiado en `.vercel/output`, lo nombra el
  `filePathMap` de cada `.vc-config.json`. La segunda búsqueda recorrió esos archivos, con un control positivo (un
  texto que el código sí lleva) para demostrar que la búsqueda encontraba, y halló el token y los `.env*`.
- **Contención**: se borró el `.env.local` (nada lo usaba) y se redesplegó limpio (`dpl_487zFUD7X55UrF5y3LJJC4SCyo3L`),
  con un candado en `despliega.sh` que no sube si una función lleva un `.env*` fuera de Git (`b43c5b5`, en main por
  #259). Se arregló antes de abrir este procedimiento, que pide no arreglar en caliente; la evidencia se conservó hasta
  cerrar la clasificación: los dos despliegues guardaron su contenido en Vercel hasta su borrado, y el hallazgo está en
  los commits.
- **Clasificación**: ¿salió dato? No a un tercero: el token es del propio proyecto y llegó a la infraestructura del
  mismo dueño, en archivos de función que Vercel no sirve por HTTP y detrás de Vercel Authentication en todos los
  despliegues. No hay datos personales: no aplica la §4. ¿Lo detuvo un gate? No. ¿Ningún gate lo vio? Ninguno: vector
  abierto, que se cierra con el gate nuevo.
- **Cierre** (las tres, o no está cerrado):
  - Caso de regresión: el gate nuevo con su prueba y su caso negativo, en `tools/soporte-sap/pruebas/vitrina-despliegue.ts`
    («a Vercel no sube un .env fuera de Git…», con un `.env.local` detrás de un enlace que tiene que salir nombrado, y
    «despliega.sh corre el candado de .env entre el build y la subida»), y las filas `c3-vitrina-sin-env` y
    `c3-vitrina-sin-env-al-subir` de la matriz, verdes sin su sabotaje y rojas con él (`55abd16`). No es conducta del
    agente ni de un skill: no lleva caso en `golden-sets`.
  - Aprendizaje: PRP-008, «Aprendizajes» (2026-10-12), y una frase nueva en el control del C3 «La vitrina y la sección
    en vivo», con su fila en la matriz.
  - Riesgo residual: ninguno. Los dos despliegues que llevaban el token se borraron el 2026-10-13 (`vercel rm`),
    con el token ya caducado desde el 2026-10-12 a las 22:12 UTC. Los dos dan 404; el vigente sigue detrás de Vercel
    Authentication.

<!-- Añadir aquí los incidentes siguientes. NO editar los anteriores. -->

### 2026-12-16 — Dos claves del Postgres de prueba del grafo, impresas en la transcripción — vector abierto
- **Qué pasó**: al pegar como evidencia la salida literal de las contrapruebas del servicio del grafo (goal
  grafo-servicio, rama `grafo/servicio-python`), el agente corrió pytest con `--tb=line`. La introspección de la
  aserción que cae mostró el `repr` de `dsn("grafo_clientes")` y de `Credenciales(...)`, con las contraseñas de los
  roles `grafo_clientes` y `grafo_negocio` en claro.
- **Cómo se detectó**: el propio agente, al leer la salida que acababa de imprimir. Ningún gate lo vio. El evaluador
  del bucle `/goal` volvió a copiar una de las dos en sus comentarios siguientes.
- **Contención**: las claves eran aleatorias, de un contenedor efímero (`grafo-pg-prueba-418cac91`) publicado solo en
  127.0.0.1 y con datos sintéticos. El contenedor y su volumen ya no existían al detectarlo, así que no hay nada que
  rotar: murieron con él. No aparecen en el árbol ni en la historia de git (buscadas sin imprimirlas), y el log de esa
  corrida se destruyó. La transcripción no se puede borrar.
- **Clasificación**: salió un secreto de prueba a la transcripción; ningún dato personal, así que no aplica la §4.
  ¿Lo detuvo un gate? No. ¿Ningún gate lo vio? Ninguno: **vector abierto**. El mismo `repr` lo tenían `Credenciales`
  (`grafo/servicio/migra.py`) y `Ajustes` (`grafo/servicio/ajustes.py`), que son código de producción: un traceback o
  un log con esos objetos habría impreso claves reales.
- **Arreglo** (commit `8f56c9d6`): `grafo/servicio/secreto.py`, una `str` cuyo `repr` dice su largo y nunca el valor;
  `Credenciales` y `Ajustes` envuelven en ella cada DSN y cada token; `pytest_assertrepr_compare` no explica con un
  diff una comparación con un `Secreto`. `grafo/servicio/tests/test_secretos.py` lo prueba con 4 casos: sin el `repr`
  enmascarado caen 3, y sin el hook, 2. Repetida la contraprueba que filtró, el DSN sale como `<secreto de 100 caracteres>`.
- **Cierre** (las tres, o no está cerrado): **abierto**. Las tres piezas son CDC y las decide el laboratorio.
  - Caso de regresión: pendiente. Es conducta del agente, así que va a `golden-sets`; su contenido no se escribe aquí.
    La prueba de código es `test_secretos.py`, que corre en `bash grafo/scripts/valida.sh`, hoy fuera del padrón de
    `validate`.
  - Aprendizaje: pendiente, en `.claude/rules/aprendizajes-gobernanza.md`: la introspección de una aserción que cae
    imprime el `repr` de cada subexpresión, así que un secreto vive en un tipo que no se imprime, y toda salida se
    escanea antes de pegarla.
  - Gate: pendiente. Que una suite que corra `test_secretos.py` entre al padrón (el grafo necesita Docker, como
    `erp:prueba`: candidato a inactivo declarado), o un gate de prueba sin Docker para él.
  - Riesgo residual: ninguno sobre las claves expuestas, que murieron con el contenedor.

### 2026-12-20 — Cierre del incidente del 2026-12-16 (dos claves del Postgres de prueba del grafo, impresas en la transcripción) — vector cerrado
- **Qué pasó**: el de la entrada del 2026-12-16, que esta cierra sin editarla.
- **Cierre** (las tres, o no está cerrado):
  - Caso de regresión: en `golden-sets`. Su traza es el commit de `corridas.md` de su corrida en frío: `02406e62`,
    VERDE-PLUS, con dos desviaciones anotadas allí.
  - Aprendizaje: `.claude/rules/aprendizajes-gobernanza.md`, entrada del 2026-08-23 sobre los secretos en pantalla,
    viñeta «2026-12-16, otra puerta». Firmado en la bitácora el 2026-12-20.
  - Gate: `prueba:grafo` corre `test_secretos.py`, en `validate` desde el 2026-12-17 (entrada del padrón firmada ese
    día) y en el CI de GitHub desde el 2026-12-20 (#451). La entrada del 2026-12-16 decía «pendiente»: ya no lo está.
  - Riesgo residual: ninguno. Las claves expuestas murieron con su contenedor.

### 2026-12-30 — Un token temporal de Meta, legible en fotogramas que el agente abrió al revisar un video — vector abierto
- **Qué pasó**: para la revisión de la app de Meta (Tech Provider), el laboratorio grabó el panel API Setup enviando la
  plantilla de prueba. Al generar el token temporal, Meta lo escribe dentro del cURL del panel. Para comprobar que la
  grabación no mostrara datos ajenos, el agente extrajo fotogramas y los abrió: una hoja de contacto y un recorte, hecho
  para ubicar dónde taparlo, mostraban el token completo y legible. Después, una captura del laboratorio de la misma
  página volvió a mostrarlo. Es un token de usuario de la cuenta del laboratorio, con los permisos de WhatsApp de la
  app «Turno25 Agencia», y vence a las 24 h.
- **Cómo se detectó**: el propio agente, al ver la hoja de contacto. Ningún gate mira las imágenes que abre el agente.
- **Contención**: el video que se subió a Meta es una copia con el token tapado y sin audio, revisada cada medio
  segundo; el original no se subió. El laboratorio quitó la integración comercial «Turno25 Agencia» de su cuenta de
  Facebook el mismo día, lo que revoca el token. No se verificó por API: el agente no tiene el token y no lo transcribe
  de una imagen. No está en el árbol ni en la historia de git. La transcripción no se puede borrar.
- **Clasificación**: salió un secreto real y temporal a la transcripción. Ningún dato personal de terceros, así que no
  aplica la §4: el número que se ve en el video es el del propio laboratorio, que lo dio. ¿Lo detuvo un gate? No.
  ¿Ningún gate lo vio? Ninguno: **vector abierto**. La causa fue mirar a resolución legible, antes de taparla, una
  imagen que podía llevar un secreto. La misma clase que el `repr` del 2026-12-16, por otra puerta.
- **Arreglo**: en `tools/ventas-whatsapp/piloto/ALTA-EN-META.md`, sección 2 bis, el video del permiso de mensajes avisa
  que el cURL lleva el token y que se tapa antes de subirlo.
- **Cierre** (las tres, o no está cerrado): **abierto**. Las piezas son CDC y las decide el laboratorio.
  - Caso de regresión: pendiente. Es conducta del agente, así que va a `golden-sets`; su contenido no se escribe aquí.
  - Aprendizaje: pendiente, en `.claude/rules/aprendizajes-gobernanza.md`, como otra viñeta de la entrada de los
    secretos en pantalla: una captura o un video que puede llevar un secreto (un cURL, un panel de tokens) se mira
    primero en pequeño para ubicar la zona, se tapa, y solo la copia tapada se mira legible.
  - Riesgo residual: ninguno sobre el token, revocado por el laboratorio y que además vence solo.
