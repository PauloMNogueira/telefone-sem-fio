## Minha nota para a implementação de hoje (1–5) e por quê

**5.** A Angela implementou a regra de intervalos do Howard exatamente como estava na tabela: primeiro calcula `good`, Hard é `min(good, max(I + 1, round(I × 1.2)))`, Easy é `max(good + 1, round(good × 1.3))`, cartões novos recebem 1/1/4, e os três números mágicos viraram constantes nomeadas e comentadas. A fórmula de facilidade e o Again ficaram intactos. Rodei tudo de novo: 79 testes passam (eram 72) e o build está limpo. Os testes cobrem o que o spec pediu: os cinco exemplos, uma grade 4×4×4 verificando `hard ≤ good < easy` e que Hard nunca encolhe um cartão maduro a menos que Good também encolheria, e asserções de UI para `1d 7d 15d 20d` e `1d 1d 1d 4d`.

O único senão é pequeno e honesto: ela alterou um teste que o spec não listava (`previewIntervals` para cartão nunca visto, `easy: 1` → `easy: 4`) e registrou isso como nota sob "None." em vez de como desvio. A mudança estava certa e foi declarada, então não tira ponto, mas "None." com nota de rodapé é um jeito meio estranho de relatar uma mudança.

## Para onde acho que o projeto está indo

É um revisor de flashcards pequeno, honesto e local: baralho em texto puro, agendamento numa variante do SM-2, limite diário de cartões novos, desfazer, backups, prévia de intervalos. Cerca de 1.500 linhas contando testes, zero dependências em tempo de execução. Os dois últimos dias foram para tornar visíveis as escolhas do agendador e depois torná-las significativas. O que ainda falta é a visão *entre* dias: depois de uma sessão o app não diz nada sobre quando voltar. Para uma ferramenta cujo valor todo está em espaçar as visitas no tempo, isso é uma lacuna real.

## Por que escolhi o próximo spec

O Dia 8 adiciona uma linha de "próxima revisão": na tela de conclusão (`Next review: tomorrow, 10 cards.`) e no resumo do baralho quando não há nada para hoje. É uma função pura sobre dados que já existem, mais duas linhas de UI, e liga o agendador ao calendário de quem estuda. Mantive o escopo estreito de propósito: sem gráfico de previsão, sem tela de estatísticas, sem limpeza de estados órfãos. Coloquei o texto da tela de conclusão num elemento novo para que todos os testes de texto exato continuem passando sem mudança. Também pedi que os cartões novos retidos pelo limite diário fiquem na nota "new waiting" que já existe, para que nada seja contado duas vezes. Pensei em atacar o problema de "editar um cartão perde o agendamento", mas isso é uma questão de design (o que identifica um cartão) que merece um dia próprio, não um encaixe.
