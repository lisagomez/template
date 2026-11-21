# Estudio documental (superficie A2A)

La puerta por la que un agente encarga un documental de negocios al estudio (`tools/documental`) y por la que una persona
aprueba el paquete. Solo atiende en `localhost`. Spec: `docs/goals/documental-a2a.md`.

## Qué hace

- **A2A** en `/api/documental/a2a` (JSON-RPC con el SDK fijado `@a2a-js/sdk` 1.1.0) y su Agent Card en
  `/api/documental/a2a/.well-known/agent-card.json`: `SendMessage` con `{"tema", "minutos", "angulo"?}` crea una tarea
  larga y lanza el trabajador; `GetTask` muestra el progreso estación por estación; `CancelTask` la detiene.
- **Credencial Bearer** guardada solo por su huella; sin ella, 401; fuera de `localhost`, 403.
- **Aprobación humana** en `/api/documental/aprobacion`: solo una credencial de persona decide, y sobre la huella exacta
  del paquete que vio; una de agente recibe 403.

### Qué no hace

- No publica nada ni sube a YouTube: aprobar deja la tarea completada y la persona sube el video.
- No responde en flujo ni lista tareas (`ListTasks` cerrado): cada quien consulta su tarea por id.
- No corre el render dentro de la petición: el trabajador es un proceso aparte.

## Casos de uso

- **Hermes encarga un video**: con su credencial de agente manda el tema y consulta la tarea hasta que queda en
  `input-required` con la huella del paquete.
- **El laboratorio aprueba**: revisa el paquete y aprueba la huella con su credencial de persona; la tarea pasa a
  `completed`.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` dentro de la app Next.js.
- **Dependencias del sistema**: las del estudio (`tools/documental/README.md`): ffmpeg, Chromium de Playwright y la voz local.
- **CPU, GPU y memoria**: la petición, no medido (no hace trabajo pesado); el trabajador, medido en el README del estudio.
- **Servicios externos**: ninguno propio; el trabajador usa OpenRouter.
- **Variables de entorno**: `DOCUMENTAL_CARPETA` (opcional), `DOCUMENTAL_ENV_ARCHIVO` (opcional), `OPENROUTER_API_KEY`.
- **Almacenamiento**: el almacén del estudio en `DOCUMENTAL_CARPETA` (por omisión `~/.documental`), fuera del repo.
- **Salida del perímetro (C4)**: ninguna desde la superficie; la del trabajador está en el README del estudio.
