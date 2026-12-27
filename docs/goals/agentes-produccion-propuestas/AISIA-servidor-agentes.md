# AISIA — el servidor de agentes en producción: la puerta, el VPS y el respaldo, con datos sintéticos

> Fecha: 2026-12-27 · Estado: **borrador** (propuesta fuera del registro) · Revisión: antes de la primera pregunta real
> en el grafo o en una vertical; al publicar por la puerta algo más que el SSH del operador (un tablero, el grafo, un
> puente); al conectar Ágora o cualquier canal; al cambiar de proveedor del VPS, de cuenta de Cloudflare o de destino del
> respaldo; al alargar el bloqueo del bucket; o tras un incidente.
>
> Plantilla: `.claude/gobernanza/plantillas/aisia.md`. Al firmarse pasa a `.claude/gobernanza/AISIA-servidor-agentes.md`
> y este borrador se borra. Lleva dentro el C3 de la puerta y del respaldo (§2 bis), como la del grafo lleva el de sus
> superficies. Sale del PRP-028 (aprobado el 2026-12-27, con D-2 y D-6) y de su evidencia local de las fases 1 y 2.

## Alcance

El grafo y las dos verticales de Hermes (negocio y clientes) corriendo en un VPS con Docker (proveedor por decidir,
D-1), sin puertos de entrada; la puerta de Cloudflare (túnel nombrado + Access) que de entrada solo sirve el SSH del
operador (D-2); y el respaldo diario cifrado de la bitácora del grafo y de los dos HOME en R2, con su ensayo de
restauración (GATE 3). No entra: Ágora ni ningún canal, publicar el grafo, un puente o un tablero, ni la primera pregunta
real.

## 1. Partes afectadas

- El laboratorio, con sus datos propios en la vertical negocio.
- Los clientes de la vertical clientes y los terceros que aparezcan en sus datos, por la memoria, las sesiones y la
  configuración del HOME de clientes y por su bitácora.
- Quien recibe un veredicto del grafo.
- Dos encargados nuevos: el proveedor del VPS, que tiene el disco en claro, y Cloudflare, que termina el TLS de la puerta
  y guarda el respaldo cifrado en R2 (jurisdicción `us`).

## 2. Daños posibles SIN atacante

| Daño | Cómo ocurre operando «bien» |
|---|---|
| Un bloqueo que impide cumplir un retiro | Lo que está bajo el bloqueo del bucket no se borra, ni a petición de un titular |
| Transferencia fuera de México | R2 no tiene jurisdicción México (solo `eu`, `fedramp` y `us`), y la región del VPS es D-1 |
| Un servidor huérfano | El de Hetzner, si sigue encendido con HOME reales, guarda datos que nadie custodia (D-4) |
| Creer que hay respaldo | Copias en verde que nadie restauró |
| Perder la llave privada `age` | Todas las copias se vuelven ruido |
| Restaurar devuelve lo ya retirado | Una copia vieja trae de vuelta lo que se borró después (FASE0 §9.9) |

## 2 bis. Con atacante: el C3 de la puerta y del respaldo

### Activos, por el daño si se comprometen

1. La cuenta de Cloudflare de la puerta: quien la controla cambia la política de Access y abre la puerta.
2. El token del conector del túnel: quien lo tiene levanta otro conector y recibe lo que ya pasó Access.
3. El `.env` de cada vertical (su llave del proveedor de modelo, con tope) y el del grafo (claves de los roles y tokens).
4. La llave privada `age`: si se pierde no hay respaldo; si se filtra junto con una copia, se lee todo.
5. El token de R2 del VPS (escribe y, dentro del bloqueo, no borra) y el de solo lectura del ensayo y del vigilante.
6. La bitácora de cada vertical y los HOME: memoria, instrucciones y configuración.
7. La llave SSH del operador.

### Fronteras

- internet → borde de Cloudflare (Access) → túnel → `127.0.0.1` del VPS. Lo que entra no es de confianza hasta pasar
  Access y, detrás, la llave SSH del servidor;
- VPS → R2 (sale cifrado) y VPS → proveedor de modelo (ya existía);
- el proveedor del VPS y Cloudflare, encargados;
- dependencias: las imágenes de `cloudflared`, Postgres y Hermes, y `rclone` y `age`.

### Atacantes y controles

| Objetivo del atacante | Control | Cómo se prueba |
|---|---|---|
| Entrar al VPS por un puerto (O4) | Ninguno abierto: firewall de red del proveedor (Docker se salta UFW) y ningún servicio publica | `revisa:puerta-agentes` (0 puertos en el compose, medido); escaneo externo en la fase 5 |
| Pasar la puerta sin ser el laboratorio (O4, O3) | Access en cada regla, «Allow · Emails» con correos exactos, nunca «Email domain», «Emails ending in» ni «Any Access Service Token»; *Scope: All traffic*; One-time PIN; sesión corta. Detrás, la llave SSH | El validador con 7 sabotajes en rojo (fase 2, medido); `accessPuesto` en la fase 4 |
| Alcanzar el grafo desde la puerta | `cloudflared` en la red del host, fuera de las redes del grafo (`internal: true`) | `revisa:puerta-agentes` compara cada red del grafo con la revisión 1 de su AISIA (medido); `f19` en el VPS (fase 5) |
| Abrir la puerta tomando la cuenta (O6) | 2FA con llave física en las dos cuentas; puerta y respaldo en cuentas distintas (A5) | Captura del panel antes de la fase 4 |
| Borrar el respaldo desde el VPS (O6) | Bloqueo del bucket; token limitado a ese bucket | Borrar y sobrescribir con el token del VPS falla (fase 4) |
| Leer el respaldo | `age` hacia la pública; la privada nunca en el VPS ni en Cloudflare | Con otra llave no se descifra (fase 1, medido) |
| Dejar de respaldar sin que se note | Vigilante sin LLM fuera del VPS (D-8) y el freno si la bitácora encoge | El freno, medido en la fase 1; el vigilante, en la 6 |
| Meter código por la cadena de suministro (O5) | Digest en cada imagen, `--no-autoupdate`, versiones en el manifiesto, `allow_lazy_installs: false` (CDC del 2026-12-27) | `revisa:puerta-agentes` (digest y `--no-autoupdate`, medido) |

### Brechas abiertas a propósito

- Cloudflare ve en claro lo que pasa por la puerta: con solo SSH, un flujo cifrado; con un tablero, las conversaciones.
- El proveedor del VPS ve el disco en claro. Hoy son datos sintéticos; con datos reales, esta AISIA se revisa.
- Un VPS tomado puede subir copias envenenadas: el manifiesto se hace en el mismo host. Lo acota el freno de la
  bitácora que encoge, nada más.
- Si Cloudflare cae, la vía de operación es la consola del proveedor, y por eso D-1 la exige.

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad | ¿Reversible? |
|---|---|---|---|
| Bloqueo que impide un retiro | Alta con datos reales | Baja con 7 días de bloqueo | Sí, al vencer el bloqueo |
| Transferencia fuera de México | Alta con datos reales | Nula con datos sintéticos | **No**: el dato ya salió |
| Servidor huérfano | Alta si guarda datos de clientes | Desconocida (D-4) | Sí, borrándolo |
| Creer que hay respaldo | Alta | Alta sin GATE 3 | Solo con un ensayo |
| Perder la llave privada | Alta | Baja con dos custodias | **No** para las copias hechas |
| Restaurar lo retirado | Media | Nula hoy (sin retiros) | Sí, reaplicando los retiros |

## 4. Mitigaciones

- El bloqueo nunca pasa el plazo de borrado prometido: `scripts/despliegue/perfil.mjs` lo compara con
  `retencion.bloqueoMaximoDias`, y la copia N0 caduca a los 7 días.
- Solo datos sintéticos: antes de datos reales, revisión legal de la transferencia (LFPDPPP) y de esta AISIA.
- D-4 antes de la fase 5: confirmar el servidor de Hetzner, pausar sus crons y borrarlo a propósito.
- El GATE 3 es criterio de éxito, con control negativo, y RPO/RTO no se escriben antes del ensayo en producción. El
  ensayo local del 2026-12-27 (15 s, 12/12, cinco sabotajes en rojo) es una medición de laboratorio, no un RTO.
- La llave privada en dos lugares de custodia (gestor de contraseñas y copia impresa), y el ensayo trimestral la usa.
- Ninguna vía de apelación propia: esta feature no bloquea, no cobra ni rechaza a nadie. La de los veredictos sigue en la
  AISIA del grafo.

## 5. Decisión

**Mitigar, con datos sintéticos.** Se despliega, se respalda cifrado y se prueba la restauración; la puerta solo sirve
el SSH del operador.

**No se autoriza**: ninguna pregunta real; publicar por la puerta un tablero, el grafo, un puente o el A2A; conectar un
canal. Cada uno revisa esta AISIA. Un cliente real en `clientes` o `soporte_sap` toca el límite de C5: el daño a
terceros no se firma, se rediseña.

Firmada por: (la firma del laboratorio, al pasarla al registro)  Rol: responsable del proyecto  Fecha: (la de la firma)
