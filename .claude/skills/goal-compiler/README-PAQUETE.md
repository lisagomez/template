# goal-compiler — skill para tu agente

Paquete preparado para la comunidad SaaS Factory. Copia esta carpeta dentro de
`.claude/skills/` de tu proyecto y tu agente la detecta sola.

```bash
unzip goal-compiler.zip -d .claude/skills/
```

Contiene 5 archivos.

Usa `.claude/routing-modelos.json` si tu proyecto lo tiene: de ahi salen el modelo del revisor (clase
`revision-de-codigo`) y el de cada subagente del plan. Sin el, el revisor usa el modelo de la sesion en contexto
limpio y el plan nombra solo la clase.
