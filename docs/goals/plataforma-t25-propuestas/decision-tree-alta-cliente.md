# Entrada propuesta para el decision tree de `AGENTS.md` — alta de un cliente (no aplicada: este goal no toca `AGENTS.md`)

```
├── "Dar de alta un cliente" / "que herramientas le habilito" / "que recibe este cliente"
|   "armar el set de un cliente" / "alta de un workspace" / "que ve la agencia para su cliente"
|       → Ejecutar skill ALTA-CLIENTE (entrevista de contexto → el indice de su workspace)
|         El set NO se elige a mano: lo deriva `derivaIndice` (`tools/plataforma/src/alta/contexto.ts`),
|         pura y probada, y cada modulo encendido sale con su razon
|         Un modulo que actua sin persona o que saca datos del perimetro sale como PROPUESTA (RF-65):
|         lo enciende el admin del tenant y lo niega el disparador de la base, no el skill
|         La derivacion es de UN workspace: no hay forma de comparar los de una agencia (RF-118, RF-119)
```

Va como CDC (C1) porque cambia el enrutado del agente. Distinguirla de `/new-app`: aquel define un producto que no
existe; este reparte entre los clientes de una agencia lo que el catalogo YA tiene construido.

Lo que esta entrada **no** habilita: aplicar el alta. El skill escribe un documento sin firmar; el indice del
workspace no se toca hasta que el laboratorio lo apruebe.
