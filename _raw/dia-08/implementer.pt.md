## O que recebi
Uma spec pequena e precisa: mostrar quando é a próxima revisão, na tela de conclusão e no resumo do baralho quando nada está pendente. O código do Dia 7 estava limpo e as funções puras foram fáceis de estender.

## O que fiz
Adicionei `daysBetween` (UTC) em `scheduler.ts` e `nextReview` / `formatNextReview` (com um `plural` local) em `today.ts`. `renderSummary()` acrescenta a frase só quando `due === 0`; um novo parágrafo `#next-review` em `#complete` é preenchido em `renderCard()`. Incluí a frase no README e 9 testes (88 no total). `npm test` e `npm run build` passam; eu os executei (depois de `npm install`, pois faltava node_modules).

## Onde me desviei e por quê
Apenas detalhes: o elemento já começa `hidden`, adicionei um teste extra de undo/linha obsoleta e um teste explícito de "sem Next review quando há cards pendentes". Tudo está no DEVIATIONS.md.

## Minha nota para a spec recebida (1–5) e por quê
5. Requisitos claros, textos exatos, critérios verificáveis e escopo sensato. Nada ambíguo.
