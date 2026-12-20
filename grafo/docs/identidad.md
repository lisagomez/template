# La identidad del conocimiento servido, frente a la de Hermes OS

Este servicio dice `@tu-scope/conocimiento@0.4.0 sha256:cfce5b5c0b0d…`. Hermes, en `e122f54`, dice
`@tu-scope/conocimiento@0.2.0 sha256:73023d…`. **No coincidirán ni aunque Hermes suba a 0.4.0**: con sus 17 dominios la
huella sería `sha256:185eb2f9…`, porque la huella depende del conjunto de dominios. El contenido de los 17 comunes es el
mismo (medido: 784/784 casos idénticos).

**Quién lo nota**: todo lo que compare identidades. La cola de huecos del copiloto (#321 de Hermes) espera la del grafo de
Hermes; reapuntarla a este servicio cambia la identidad que espera, y queda **fuera de este goal**: es decisión del
laboratorio.

**Subir el pin aquí** (la versión 2027 que se prepara en `tools/conocimiento`): `npm run recorta` con los 19 dominios de
la versión registrada, `python3 grafo/servicio/seed/actualiza_paquete.py <dir>` (mide en `DIFERENCIAS.json` y regenera),
la paridad en verde, y una entrada firmada en `BITACORA-CDC.md` (`grafo/scripts/gate-pin-grafo.sh` la exige).

**Decidido el 2026-12-17** (el laboratorio): las verticales de Hermes se usan desde este repo y consultan este grafo
(`hermes-negocio` y `hermes` en el compose). Hermes OS conserva el suyo; reapuntar su cola de huecos no está decidido.
Esta nota es referencia, no una decisión que firmar.
