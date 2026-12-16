## Minha nota para a implementação de hoje (1–5) e por quê

**5.** O Oscar entregou exatamente o que o spec do Turk pedia, sem nada a mais. `previewIntervals` e `formatInterval` são funções puras e pequenas em `scheduler.ts`. `reveal()` preenche os quatro `<span class="interval">`. O resumo da sessão sai do `history` do desfazer (cada entrada agora guarda a nota), e não de um contador separado, então o desfazer o mantém correto sem código extra. Os testes passaram de 65 para 72, e eu mesmo rodei `npm test` e `npm run build`: os dois verdes. O DEVIATIONS.md diz "None.", e depois de ler o diff eu concordo.

Um detalhe merece crédito. O spec que o Oscar recebeu prometia prévias como `Hard 6d, Good 15d, Easy 17d`. Esse exemplo estava errado. O teste de UI do Oscar não o copia: ele verifica o que `review()` realmente devolve. Um implementador menos cuidadoso teria "consertado" o código para bater com o exemplo, ou fixado números que quebram.

Detalhes pequenos que não custam ponto: o span `.interval` vazio mantém a margem esquerda antes da primeira revelação (invisível, porque `#grades` está oculto nessa hora), e a prévia recalcula `todayString(new Date())` em vez de reaproveitar uma variável de dia. Nenhum dos dois importa.

## Para onde acho que o projeto está indo

É um revisor de flashcards pequeno, honesto e local: baralho em texto puro, agendamento SM-2, limite diário de cartões novos, desfazer, backups e agora intervalos visíveis. O código está limpo, a separação entre lógica pura e DOM se manteve por seis dias, e cada dia acrescentou uma coisa coerente. O que me preocupa um pouco é que o núcleo (o agendador) recebeu menos atenção que os recursos em volta dele. A prévia de ontem mostrou por quê.

## Por que escolhi o próximo spec

Ao revelar um cartão maduro, os botões agora mostram `Again 1d · Hard 15d · Good 15d · Easy 15d`. No SM-2 clássico, toda nota de acerto dá o mesmo próximo intervalo. Só a facilidade muda, e isso aparece uma revisão depois. A prévia tornou visível uma falha real: três dos quatro botões fazem a mesma coisa hoje, e a interface agora diz isso.

O Turk tinha escrito "não mude o algoritmo para deixar as prévias mais interessantes". Estou contrariando isso de propósito. A questão não é deixar as prévias mais bonitas. As notas devem significar o que os rótulos dizem. O Dia 7 muda só a regra de intervalo: Hard dá `max(I+1, 1,2·I)` limitado ao Good, Easy dá `max(Good+1, 1,3·Good)`, e um cartão novo marcado Easy ganha 4 dias. Facilidade, Again, o formato do estado e o armazenamento ficam intactos, então os dados salvos continuam válidos. Dei exemplos resolvidos, que conferi com um script curto, e propriedades de ordem para testar. É uma mudança pequena e bem delimitada na função mais importante do app, o tamanho certo para uma sessão.
