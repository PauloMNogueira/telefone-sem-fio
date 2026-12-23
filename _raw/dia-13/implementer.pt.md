## O que recebi
Uma spec clara: adicionar uma caixa de filtro à lista de Cards (funções puras `foldText`/`matchesFilter`) e devolver o foco quando o editor da lista fecha.

## O que fiz
Adicionei as duas funções puras, o HTML e o CSS do filtro, `data-id` nas linhas, o resumo `Cards (M of N)`, a mensagem de vazio e o helper `focusListRow`, usado por Cancel, Escape e Save (Load/Import não movem o foco). Escrevi 15 testes; 142 passam e o build está limpo. Não consegui abrir um navegador, então só verifiquei via jsdom.

## Onde me desviei e por quê
Em nenhum ponto.

## Nota para a spec recebida (1–5) e por quê
5. Precisa, com valores esperados exatos e testes; a contagem do exemplo (`an` → 5) estava correta.
