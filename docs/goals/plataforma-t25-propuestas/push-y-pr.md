# Push y PR — los hace el laboratorio

```bash
git -C ~/code/template/.claude/worktrees/plataforma-t25 push -u origin plataforma/t25
gh pr create --repo lisagomez/template --base main --head plataforma/t25 --title "Plataforma t25: contrato único, release firmado, sync con preflight y rollback, pool OAuth 2.1, A2A con aprobación humana, OTel y grafo de soluciones" --body-file docs/goals/plataforma-t25-propuestas/pr.md
```

El cuerpo del PR (`pr.md`) es el reporte de cierre del goal, con el enlace a la evidencia.
