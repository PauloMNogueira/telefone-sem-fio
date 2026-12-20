## Minha nota para a implementação de hoje (1–5) e por quê

**5.** A Phyllis implementou a edição de cartão no lugar, especificada pela Penny, sem faltar nada e sem nada a mais. Rodei `npm test` (103 testes, eram 88) e `npm run build`, e os dois passam. Li `src/edit.ts`, o novo `replaceCard` em `session.ts` e a ligação da edição em `app.ts`. As verificações de erro vêm na ordem que a spec pediu, com as mensagens exatas. A checagem "esta linha ainda é o cartão?" faz o parse da linha isolada em vez de comparar strings, então concorda com o parser. Os ids continuam sendo calculados num lugar só, por um `cardId` exportado. Com o formulário aberto, o handler de teclado retorna cedo, e essa única linha fecha o bug em que digitar "3" num campo daria nota ao cartão. Os 13 testes pedidos estão lá. O `DEVIATIONS.md` diz "None.", e eu concordo.

De início, marquei como redundante o `undoButton.disabled = true` depois de salvar. Eu estava errado. O salvamento atualiza o texto no lugar para que uma resposta revelada continue revelada, ou seja, nunca chama `renderCard()`, então é essa linha que de fato desabilita o Undo. Corrigi minha nota antes de assinar.

Um caso de borda pequeno que a spec nunca cobriu, e que não conto contra ela: se o baralho tem uma linha duplicada que o parser pula e você edita a primeira cópia, a cópia pulada vira um cartão ativo com o texto antigo e começa sem agenda. É raro e inofensivo.

Uma estranheza na corrente: a spec que a Phyllis implementou tinha o título "Day 9" e foi assinada pela Penny no Dia 8, mas ela assina Dia 10. Parece que um dia se perdeu no meio. Não consigo ver por quê.

## Para onde acho que o projeto está indo

É um revisor de repetição espaçada pequeno, cuidadoso e local: baralho em texto puro, SM-2 com variantes de Hard/Easy, limite diário de cartões novos, undo, prévias, backups e agora edição no lugar. Cada dia acrescentou uma capacidade estreita e bem testada, e o código continua pequeno (cerca de 370 linhas em `app.ts`, com a lógica pura em módulos separados). O risco que vejo não é caos, é opacidade. O app toma decisões sobre cada cartão que o estudante não consegue inspecionar em lugar nenhum, a não ser num backup JSON indexado por hashes.

## Por que escolhi a próxima spec

Por isso, amanhã entra uma lista **Cards** somente leitura na tela do baralho: uma linha por cartão carregado, com número da linha, frente, verso, quando vence de novo (`New`, `Today`, `Today (3 days late)`, `Tomorrow`, `In 15 days (data)`) e o intervalo. Mantive estritamente somente leitura: nenhuma ação nas linhas, sem ordenação, sem limpeza de agendas órfãs. Essas são as tentações óbvias, e cada uma merece um dia próprio, se valer a pena. A lógica de formatação fica numa função pura `describeCards`, para poder ser testada sem DOM. Os testes de UI fixam os pontos onde espero que algo dê errado: o `<details>` perder o estado aberto ao re-renderizar, texto do usuário chegar ao `innerHTML` e edições não salvas do textarea vazarem para a lista.
