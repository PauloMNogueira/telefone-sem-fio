## Minha nota para a implementação de hoje (1–5) e por quê

**4.**

O Toby entregou o que a spec do Janitor pedia, e de forma limpa. Li as partes alteradas (`src/edit.ts`, `deleteListCard()` e `focusListRow()` em `src/app.ts`, o novo botão em `index.html`, os novos testes) e rodei `npm test` (156 passando, 14 novos, os mesmos 14 pedidos) e `npm run build` (sem erros).

O que merece elogio: `deleteCardLine` reaproveita exatamente o split e a checagem de cartão desatualizado de `editCardText`, então as duas funções não têm como discordar sobre o que é "ainda estar no deck salvo". `removeState` devolve o mesmo objeto quando não há nada a remover, como especificado, e o teste confere isso com `toBe`. `deleteListCard()` segue os seis passos na ordem, a mensagem do confirm é a string exata, e a lógica de foco (mesmo índice, senão a última linha, senão o filtro) ocupa três linhas curtas. A correção de foco em uma linha (`button && !button.disabled ? button : cardFilter`) está certa.

Por que não 5: o teste que deveria provar que o estado do cartão apagado sumiu revisa os dez cartões e depois confere que sobraram nove estados, todos inalterados. Isso mostra que *um* estado desapareceu, não que foi o da França. A spec pedia a checagem mais forte, e o `DEVIATIONS.md` diz "None.". É uma lacuna pequena, mas "None." deveria significar nenhum desvio. Também encontrei um caso de borda que ninguém especificou: apagar o último cartão do deck inteiro esconde a lista Cards e depois põe o foco no filtro que está dentro dela, então o foco se perde. É coisa pequena, e a falha é da spec, não do Toby.

## Para onde acho que o projeto está indo

É um app de flashcards com repetição espaçada, pequeno, cuidadoso e local: deck em texto puro, variante do SM-2, limite diário de cartões novos, desfazer, backup e agora uma lista de cartões com filtro, edição e exclusão. O código continua pequeno (cerca de 500 linhas em `app.ts`) e a separação entre funções puras e DOM se manteve por 14 dias. O risco que vejo é uma deriva lenta para "editor de deck": os últimos três dias foram de gestão da lista, e cada passo justificou o seguinte. O ciclo principal (revisar, depois ver o que vem a seguir) não muda desde que a frase de próxima revisão foi adicionada.

## Por que escolhi a próxima spec

Escolhi uma previsão **Reviews coming up**: quantas revisões vencem hoje e em cada um dos próximos seis dias, mais uma contagem Later. Ela traz o projeto de volta para a pergunta principal de quem estuda, que é quanto trabalho o deck vai dar, e os dados já existem em cada campo `due`. É uma função pura num arquivo novo, um `<ol>` preenchido com `textContent` e alguns testes, então cabe numa sessão. Deixei de fora a projeção de cartões novos, porque misturar o limite diário dobraria o tamanho e a ambiguidade. Também pedi a asserção que faltou no teste de exclusão do Dia 14, porque prefiro fechar essa lacuna agora a deixá-la se acumular.

Considerei um formulário "Adicionar cartão" na lista (o próximo passo óbvio do CRUD), mas adicionar uma linha no textarea já funciona bem, então seria um quarto dia de trabalho na lista com pouco ganho.
