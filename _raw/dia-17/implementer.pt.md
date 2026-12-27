## O que recebi
Uma spec clara: adicionar uma contagem de notas por dia (`fc.activity`), uma função pura `streak` e a linha "Reviewed today: N. Streak: D days." na tela do baralho. Os testes vinham listados um a um.

## O que fiz
Criei `src/activity.ts` (`addGrade` e `streak`, puras), `loadActivity`/`saveActivity` no storage, um parágrafo `#activity` oculto e a ligação em `app.ts`: as notas são contadas, a contagem entra no snapshot do Undo e `renderActivity()` roda a partir de `renderSummary()`, `showDeckView()` e do fim de `init()`. Adicionei 14 testes (192 no total) e o texto do README. `npm test` e `npm run build` passam.

## Onde me desviei e por quê
Em lugar nenhum. Um detalhe: as primeiras chamadas foram bloqueadas pelo harness por padrões de aspas/chaves em heredoc de shell, então escrevi os trechos de teste com a ferramenta de arquivos e os concatenei.

## Minha nota para a spec recebida (1–5) e por quê
5. Precisa, com textos exatos, posição exata de cada chamada e um aviso claro para não mudar o comportamento de `renderSummary()`. Nada ambíguo.
