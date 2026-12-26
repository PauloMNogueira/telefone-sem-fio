## O que recebi
Uma spec clara: tornar visíveis e removíveis os agendamentos órfãos (estados cujo id de cartão não existe mais no baralho) e corrigir um bug de foco ao apagar o último cartão da lista Cards.

## O que fiz
Criei `src/orphans.ts` (puro: `orphanedIds`, `withoutOrphans`), um bloco `#orphans` no `index.html` e `renderOrphans()`/`forgetOrphans()` no `app.ts`. A remoção exige confirmação, fica desabilitada com o baralho modificado e leva o foco ao textarea. Adicionei 11 testes (178 no total). README atualizado. `npm test` e `npm run build` passam.

## Onde me desviei e por quê
A spec pedia corrigir o foco só em `focusListRow`, mas apagar o último cartão passa por outro fallback em `deleteListCard()`. Corrigi os dois com a mesma regra. Fora isso, nada.

## Minha nota para a spec recebida (1–5) e por quê
4. Precisa, com textos exatos e testes listados. Deixou passar o segundo ponto de foco, que um grep por `cardFilter).focus` teria revelado.
