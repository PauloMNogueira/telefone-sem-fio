## O que recebi
Uma spec clara: adicionar um botão Edit ao cartão de revisão que reescreve a linha do baralho e move o agendamento do cartão para o novo id. O projeto estava saudável (88 testes). O cabeçalho da spec diz "Dia 9" mas hoje é o Dia 10, um deslize inofensivo.

## O que fiz
Criei `src/edit.ts` (`editCardText`, `moveState`), `cardId` no parser, `replaceCard` na sessão, o formulário em `index.html` e a ligação em `app.ts` (tecla E, Escape, submit, atalhos desativados com o formulário aberto, Undo limpo após edição com mudança). Adicionei 15 testes (103 no total) e atualizei o README. Testes e build foram executados.

## Onde me desviei e por quê
Nenhum desvio.

## Nota para a spec recebida (1–5) e por quê
5. Mensagens exatas, ordem das verificações e a armadilha do teclado estavam todas descritas. Implementei quase em linha reta.
