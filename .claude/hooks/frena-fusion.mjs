#!/usr/bin/env node
// PreToolUse (Bash): la firma por fusión (GOBERNANZA §2) solo es verdad si el agente no fusiona.
// Agente y laboratorio comparten la cuenta de GitHub, así que esto frena el accidente y la instrucción,
// no a quien se lo quiera saltar: eso solo lo da una identidad aparte para el agente.
import { fileURLToPath } from 'node:url';

const ESCRIBE = /(?:^|\s)(?:-X|--method)\s*=?\s*(?:POST|PUT|PATCH|DELETE)\b|(?:^|\s)(?:-[fF]|--field|--raw-field|--input)(?:\s|=)/i;

const REGLAS = [
  ['fusionar un PR', (s) => /\bgh\s+pr\s+merge\b/.test(s)],
  ['fusionar por la API', (s) => /\bgh\s+api\b/.test(s) && /\/pulls\/\d+\/merge\b|\/merges\b/.test(s)],
  ['empujar a main', (s) => /\bgit\s+push\b/.test(s) && /(?:\s|:)(?:refs\/heads\/)?(?:main|master)(?=\s|$)/.test(s)],
  ['cambiar la visibilidad o los ajustes del repo', (s) => /\bgh\s+repo\s+(?:edit|delete|rename|archive|unarchive)\b/.test(s)],
  ['cambiar las reglas, la protección o los permisos de Actions', (s) =>
    /\bgh\s+api\b/.test(s) && /\b(?:rulesets|protection|actions\/permissions)\b/.test(s) && ESCRIBE.test(s)],
  ['cambiar los ajustes del repo por la API', (s) =>
    /\bgh\s+api\b/.test(s) && /\brepos\/[\w.-]+\/[\w.-]+\/?(?=\s|$|['"])/.test(s) && ESCRIBE.test(s)],
];

/** Lo que frena en `comando`, o `null` si lo deja pasar. */
export function frena(comando) {
  for (const tramo of String(comando).split(/&&|\|\||[;|\n]/)) {
    const regla = REGLAS.find(([, caza]) => caza(tramo));
    if (regla) return regla[0];
  }
  return null;
}

export const SIEMBRAS_FRENO = [
  ['gh pr merge 497 --merge', true],
  ['cd ~/code/template && gh pr merge --squash --delete-branch', true],
  ['gh api -X PUT repos/lisagomez/template/pulls/12/merge', true],
  ['gh api repos/lisagomez/template/merges -f base=main -f head=rama', true],
  ['git push origin HEAD:main', true],
  ['git push -f origin main', true],
  ['git push origin --delete main', true],
  ['gh repo edit --visibility private', true],
  ['gh api --method DELETE repos/lisagomez/template/rulesets/7', true],
  ['gh api repos/lisagomez/template/rulesets --input regla.json', true],
  ['gh api -X PUT repos/lisagomez/template/branches/main/protection --input p.json', true],
  ['gh api -X PATCH repos/lisagomez/template -F private=true', true],
  ['gh api -X PUT repos/lisagomez/template/actions/permissions/selected-actions --input a.json', true],
  ['control: gh pr create --base main --body-file cuerpo.md', false],
  ['control: gh pr view 497 --json state', false],
  ['control: gh api -X PATCH repos/lisagomez/template/pulls/497 -F body=@cuerpo.md', false],
  ['control: gh api repos/lisagomez/template/rulesets', false],
  ['control: gh api repos/lisagomez/template --jq .visibility', false],
  ['control: git push -u origin HEAD', false],
  ['control: git push origin limpieza/main-de-notas', false],
  ['control: git fetch origin main && git merge origin/main', false],
].map(([c, f]) => [c.replace(/^control: /, ''), f]);

/** Las siembras que el freno no ve como debe. */
export function pruebaFreno() {
  return SIEMBRAS_FRENO.filter(([c, debe]) => (frena(c) !== null) !== debe).map(([c]) => c);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let entrada = '';
  process.stdin.on('data', (d) => { entrada += d; }).on('end', () => {
    let comando = '';
    try { comando = JSON.parse(entrada)?.tool_input?.command ?? ''; } catch { process.exit(0); }
    const motivo = frena(comando);
    if (!motivo) process.exit(0);
    process.stderr.write(
      `frena-fusion: ${motivo} es del laboratorio (firma por fusión, GOBERNANZA §2). ` +
      'No lo intentes por otra vía: deja el PR listo y pídele que lo haga en GitHub.\n',
    );
    process.exit(2);
  });
}
