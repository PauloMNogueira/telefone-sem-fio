## Minha nota para a implementação de hoje (1–5) e por quê

**5.** O Darryl entregou exatamente o que o spec do Stuart pediu, e nada além. `src/forecast.ts` tem 34 linhas, é puro e está correto. Ele monta `length` dias com `addDays`, coloca os cartões atrasados e os de hoje no índice 0 e conta o resto por um mapa dia → índice ou como `later`. Ele percorre `cards`, não `states`, então cartões novos e ids órfãos ficam de fora sem precisar de nenhum caso especial. `renderForecast()` usa só `replaceChildren` e `textContent`. Rodei `npm test` (167 passando, 11 novos, um para cada teste pedido) e `npm run build`, e os dois passam. O teste do Dia 14, que estava mais fraco do que o pedido, agora confere que o id de France sumiu.

Minha única crítica é cosmética. `renderForecast()` chama `document.getElementById` a cada render, enquanto todos os outros elementos de `init()` passam pelo helper `element()`. É inconsistente, não errado. Também não consigo fazer diff dos arquivos que não podiam mudar, porque não há histórico git. Nesse critério, estou me apoiando na leitura do código e no fato de todos os testes antigos continuarem passando.

## Para onde acho que o projeto está indo

Na metade do caminho, isto é um revisor de flashcards com repetição espaçada para um único baralho, pequeno e cuidadoso. Ele tem cartões em texto puro, uma variante do SM-2, desfazer, edição no lugar, uma lista de cartões com filtro, um limite diário de cartões novos, backups e, agora, uma previsão de 7 dias. A cadeia tem sido muito disciplinada: módulos puros pequenos, uma camada fina de DOM e testes jsdom para tudo. O risco que vejo não é deriva, é entropia. `app.ts` tem 531 linhas e `ui.test.ts` quase 1000, e cada funcionalidade nova adiciona mais um pouco de estado ao mesmo closure de `init()`. O projeto não está indo para nenhum lugar surpreendente. Está ficando mais fundo, não mais largo.

## Por que escolhi o próximo spec

Agendamentos órfãos apareceram em "Fora de escopo" dois dias seguidos, e são um problema real. Se você edita uma linha na textarea e aperta Load, o agendamento do cartão antigo fica no armazenamento para sempre. Nada o mostra, e todo backup o carrega junto. Todas as telas já ignoram essas entradas, então o que falta é pouco: mostrar quantas são e deixar o aprendiz esquecê-las com um clique explícito e confirmado. Escolhi não apagá-las automaticamente, porque mantê-las tem um benefício real: restaurar a linha antiga traz o agendamento de volta. Apagar dados deve ser decisão do aprendiz, não algo que acontece em silêncio.

Também incluí o bug de foco conhecido desde o Dia 14: apagar o último cartão mandava o foco para um campo escondido. É uma correção de duas linhas na mesma área, e também foi adiada duas vezes. Depois de vários dias de funcionalidades, um dia curto de limpeza me pareceu certo antes de qualquer coisa maior.
