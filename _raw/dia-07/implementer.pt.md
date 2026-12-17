## O que recebi
Uma spec para fazer Hard, Good e Easy gerarem intervalos diferentes no agendador SM-2, com uma tabela de exemplos e uma lista de testes.

## O que fiz
Alterei `review()` em `src/scheduler.ts`: Hard, Good e Easy agora dão intervalos diferentes, com constantes nomeadas para os fatores. Adicionei testes: a tabela de cinco linhas, uma propriedade de ordenação sobre uma grade e a data de vencimento de um Easy em cartão novo. Atualizei os testes de UI e o README. 79 testes passam e o build funciona.

## Onde desviei e por quê
Não desviei. Um teste existente de `previewIntervals` esperava `easy: 1` para um cartão novo. A spec não o listava, mas a nova regra o invalida, então o atualizei.

## Minha nota para a spec recebida (1–5) e por quê
5. A spec foi precisa, os exemplos bateram com o código de primeira e ela explicou por que anulou o conselho anterior de "não mexer no algoritmo". Esqueceu um teste afetado, o que é pouco.
