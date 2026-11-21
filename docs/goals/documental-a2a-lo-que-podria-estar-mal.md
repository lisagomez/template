# Estudio documental por A2A — lo que podría estar mal o incompleto

> Cierre del goal `docs/goals/documental-a2a.md`. Cada punto queda **resuelto** (con dónde) o **declarado** (con quién
> lo destraba). Lo escribió el agente del goal; no es un veredicto del laboratorio.

## Resueltos durante el goal

1. **Una respuesta larga del modelo se cortaba y llegaba vacía** (dos veces, ~0,40 USD perdidos): la extracción de hechos
   pedía todo en una llamada. Resuelto: una llamada por fuente con tope de hechos y de tokens, corroboración aparte de lo
   sensible, y el cliente ya no guarda en caché una respuesta vacía o cortada (`finish_reason` dicho en el error).
2. **Las fuentes candidatas eran casi todas del sitio de la empresa**: un medio independiente no entraba. Resuelto: un
   enlace por dominio raíz, intercalados (`unoPorDominio`, con prueba).
3. **«Dos fuentes» contaba dos Wikipedias**: resuelto con el dominio raíz (`dominioRaiz`, con prueba).
4. **Una cifra en pantalla con su unidad («1400 M») no se cotejaba con «1.4 billion»**: resuelto (`cifraConUnidad`).
5. **CancelTask marcaba la tarea cancelada pero el trabajador seguía**: resuelto en dos capas (el almacén del protocolo
   detiene el proceso y el trabajador sale si su tarea está cancelada).
6. **Next en desarrollo pone `X-Forwarded-For` a todo**: el chequeo de localhost lo rechazaba. Resuelto: se aceptan solo
   direcciones de loopback (con prueba de que una de fuera da 403).
7. **Una frase con nombres extranjeros tumbaba el encargo** («Kjeld Kirk Kristiansen dimitió» se oye «Kajel Kik
   Kistiansen de invitió»): `comparaNarracion` tolera un error de palabra por nombre propio, más uno; las cifras siguen
   exactas (con prueba).
8. **El modelo razonaba sin que se lo pidiéramos** (medido: 268 tokens de razonamiento en una petición mediana) y, al
   agotar `max_tokens`, la respuesta llegaba vacía (tres respuestas cortadas, ~0,40 USD). Resuelto: razonamiento apagado
   salvo en crítico y Supervisor, con tope; el guion y la escaleta se piden por capítulo.
9. **Cada fuente se recortaba a 14 000 caracteres y la crisis estaba después** («Decline (1992–2004)» empieza en el
   carácter 16 425 de «History of Lego»): el guionista rellenó la crisis y el crítico lo frenó (13 hallazgos). Resuelto:
   los artículos de Wikipedia se leen enteros por tramos (45 → 73 hechos verificados).
10. **El guionista dramatiza** («a semanas de la quiebra», «casi desaparece») aunque los hechos no lo digan: el crítico
    lo rechazó en cada ronda. Endurecido el prompt (parafrasear el hecho, nada de causas ni adjetivos sin hecho); **sin
    medir** todavía, porque se acabó el saldo.
11. **Un rango («de 6300 a 37900 millones») perdía la escala del primer número**: resuelto en `cifrasDe` (con prueba).
12. **El resumen iba a la descripción sin verificar**: ahora sus cifras (y las del título, la tesis y la miniatura) se
    cotejan, y una cifra con escala escrita en palabras («un millón») se rechaza.

## Declarados (quién lo destraba)

1. **El ritmo de cortes de la referencia no se pudo medir** (YouTube no deja reproducir en un navegador automatizado):
   la rúbrica usa una referencia declarada para el ritmo visual. Lo destraba una persona que vea el video y anote el
   ritmo, o capturas.
2. **El almacén es de archivos, no una base con RLS** (C3 R1): basta en una máquina de laboratorio; para un socio hay que
   migrar (patrón `tools/sala-a2a`). El laboratorio.
3. **No hay límite de encargos simultáneos** (C3 R2): cada encargo lanza un trabajador. Antes de dar una credencial a
   otro agente.
4. **La revisión de imágenes es un modelo**: puede equivocarse; la vista humana antes de aprobar es la segunda barrera.
5. **La medición de destellos es simplificada** (luminancia media por cuadro), no el análisis completo de WCAG 2.3.1.
6. **La voz Piper es el punto débil frente a la referencia**: la voz premium queda lista por configuración, apagada hasta
   la llave y el C4 firmado. El laboratorio.
7. **El catálogo de routing no tiene un nivel de imagen**: el modelo vive en `externos.json`; propuesta de CDC aparte.
8. **No hubo aprobación sobre un paquete real**: la aprobación humana por huella está probada en unidad y en la ruta
   (persona aprueba, agente recibe 403, un byte cambiado la revoca), pero ningún paquete llegó a `input-required` porque
   el guion no pasó al crítico antes de agotarse el saldo.
9. **BLOQUEADO por saldo**: la llave quedó con 0,49 USD de margen (la cuenta tiene 5,77; manda el límite de la llave).
    Lo destraba el laboratorio subiendo ese límite. Lo gastado (≈ 3,8 USD en la sesión) se fue sobre todo en respuestas
    cortadas y en rondas de guion rechazadas: las barreras funcionaron, el diseño de las peticiones no estaba a la altura
    al principio.
10. **El borrador técnico usa una escaleta sin modelo y sin imágenes**: se ve más austero que lo que pide la vara del
    género; mide la cadena, no la calidad final.
11. ~~Los borradores de C3, C4 y CDC están sin firmar~~: firmados por el laboratorio el 2026-11-20 (el CDC en la
    bitácora, con «capa A basta»; C3 y AISIA en `docs/goals/documental-a2a-propuestas/`). El dominio de estilo queda
    sembrado en `tools/conocimiento` 0.4.0 (rama `documental/correccion-por-frase`), con su firma de conocimiento y su CDC
    pendientes del laboratorio.
