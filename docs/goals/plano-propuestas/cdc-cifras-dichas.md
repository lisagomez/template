# Propuesta de CDC: en «la voz dice el guion», un número dicho con palabra cuenta como su cifra

> Redactada por el agente el 2026-11-13, en la fase 7b del PRP-015 (Plano), rama `landing/plano-spec`. Va **fuera** de
> la bitácora: al firmar, el laboratorio la pasa a `.claude/gobernanza/BITACORA-CDC.md` con su firma y este archivo se
> borra. El agente que hizo el cambio no corre la capa B.
>
> Radio: herramientas (`tools/plano-video/src/voz.ts`, `comparaConGuion`). Cambia cómo juzgan la estación de la voz y la
> regla infirmable `video_voz_dice_el_guion` del Supervisor de video (CDC del 2026-11-13, «el video de un encargo en ocho
> estaciones», umbral «ninguna cifra distinta»). Sin prompts, modelos, ruteo ni `gates.json`.

## Cambio

Antes de comparar, los números que se dicen con **una sola palabra** se leen como su cifra, en el guion y en lo que oyó
el transcriptor: de «cero» a «veintinueve» (con «un», «uno», «una», «veintiún»), las decenas de «treinta» a «noventa»,
«cien» y «mil». Lo demás no cambia: ninguna cifra distinta y, del resto, a lo más una palabra de cada diez.

## Por qué

Visto el 2026-11-13 al validar el aviso de contenido sintético: el transcriptor oyó «Agenda **un** diagnóstico» en la
toma y «Agenda **1** diagnóstico» en el video. La regla contaba «1» contra «un» como una cifra distinta, y no se tolera
nunca:

- con la voz local, el video se rechazó una vez y pasó al regrabar (otra toma, otro audio);
- con la voz de un servicio, **guardada por huella** (RF-82), los tres intentos repiten el mismo audio, fallan igual y el
  video se escala a una persona sin nada mal en él.

De paso cierra un hueco en sentido contrario: «dos» por «tres» eran dos palabras, y en una frase de diez o más se
toleraban como una palabra cambiada. Ahora son una cifra distinta y no pasan.

## Demostrado (2026-11-13, en el worktree)

- `tools/plano-video`, 49 de 49, con una prueba nueva: «un» y «1» de los dos lados; «veinte» y «20»; «veintiún» y «21»;
  «dos» por «tres» en una frase de doce palabras ya no pasa; «treinta y cinco» contra «35» no pasa (falla cerrado).
- Los dos videos que se habían rechazado por eso (uno con la voz local y otro con los tres servicios simulados), juzgados
  otra vez: `video_voz_dice_el_guion` pasa en los dos.
- `evidencia/trio-navegador.ts` (todo en verde, aprobado al primer intento) y `evidencia/trio-externos-navegador.ts`
  (8 de 8, aprobado al primer intento).
- `npm run validate` completo por partes sobre `6ec9a62`: 37/37 gates activos en verde; `prueba:tools`, 24 suites y
  2 993 pruebas.

## Lo que cuesta o queda abierto

- **Un número de varias palabras no se junta**: si el guion dice «treinta y cinco» y el transcriptor escribe «35», no
  pasa. Falla cerrado, como hoy; el guion de plantilla copia los textos de la página, que suelen traer la cifra.
- «Un» y «una» son también artículos: leerlos como «1» de los dos lados no cambia nada cuando las dos frases dicen lo
  mismo; solo se nota si el transcriptor los cambia por otra cifra, y entonces no debe pasar.

## Salida del perímetro (C4)

Ninguna: la comparación corre en la máquina.

## Lo que decide el laboratorio al firmar

1. **Leer así los números dichos con una palabra**, en la estación de la voz y en la regla del Supervisor.
   *Recomendación: tal cual.*

## Gate aplicado

- diff revisado ☐ (en el chat, en palabras, antes de pedir la firma);
- regresión ☐: la suite de `tools/plano-video`, las dos evidencias de punta a punta y `npm run validate` completo;
- capa B: no aplica (sin prompt ni modelo); «capa A basta»;
- aprobación humana ☐.

Firmada por: ____________  Rol: ____________  Fecha: ____________
