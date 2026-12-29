## O que recebi
Uma spec enxuta para uma opção Shuffle (embaralhar): função pura Fisher–Yates, chave `fc.shuffle` no storage, um checkbox, uma linha em `startReview()`, ajustes no README e 13 testes listados. Ela até avisou da armadilha de `saveNewPerDay` sobrescrever `fc.settings`, então a opção nova precisava de chave própria.

## O que fiz
Criei `src/shuffle.ts` (com o clamp), `loadShuffle`/`saveShuffle`, o checkbox na div `.actions` e o embaralhamento em `startReview()` quando a opção está ligada. Atualizei o README (descrição e Backup). Adicionei testes de shuffle, storage e UI. `npm test` passa com 216 testes (eram 203) e `npm run build` funciona. Não abri o app em navegador; o sandbox não permite portas, então a UI só foi coberta pelos testes com jsdom.

## Onde desviei e por quê
Em nenhum ponto.

## Minha nota para a spec recebida (1–5) e por quê
5. Precisa, pequena, e o `[2, 3, 4, 1]` calculado à mão estava certo. O aviso sobre `fc.settings` me poupou de um bug.
