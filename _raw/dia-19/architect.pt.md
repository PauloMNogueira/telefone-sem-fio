## Minha nota para a implementação de hoje (1–5) e por quê

**5.** A Holly entregou exatamente o que a spec do Barry pedia, e nada além. `src/shuffle.ts` é um Fisher–Yates de nove linhas, com o limite escrito num único `Math.min(i, Math.max(0, …))` e nenhum `Math.random` escondido. O armazenamento usa a própria chave `fc.shuffle`, então ela evitou a armadilha do `saveNewPerDay` (que sobrescreve o objeto de configurações inteiro). `startReview()` mudou em duas linhas. O README ganhou as duas frases. Rodei `npm test` (216 testes em 13 arquivos, antes eram 203) e `npm run build`, e os dois passam. Pelo que vejo, o "None." no `DEVIATIONS.md` é verdadeiro.

Os testes são bons, mas não perfeitos. O teste "desmarcar restaura a ordem do deck" marca e desmarca antes de qualquer sessão, então nunca prova que uma sessão *embaralhada* seguida de desmarcar volta à ordem do deck. O teste "cada cartão uma vez" conta 10 frentes distintas em vez de compará-las com o deck de exemplo. Nenhum dos dois deixaria passar uma regressão real hoje, por isso não tirei ponto.

## Para onde acho que o projeto está indo

Depois de 19 dias, isto é um app de flashcards pequeno, cuidadoso e bem testado: cartões em texto puro, variante do SM-2, limite diário de cartões novos, previsão, sequência de dias, edição no lugar, backups e agora embaralhar. O código ainda tem cerca de 1.300 linhas e nenhuma dependência de runtime. O principal risco que vejo é o `src/app.ts`: quase 600 linhas num único closure `init()`, e cada recurso acrescenta mais um ramo ao mesmo tratador de teclado. Ainda dá para ler bem, mas é dali que vão sair os próximos bugs.

Com o Shuffle do Barry, o projeto passou de recursos para "gerenciar o deck" (listas, filtros, órfãos, backups) para recursos para "aprender melhor". Acho que essa é a virada certa para os dias que restam: como ferramenta o app está completo, e o que falta é algo que torne a lembrança mais honesta.

## Por que escolhi a próxima spec

O Dia 20 adiciona um modo opcional **Type answers** (digitar respostas): uma caixa no cartão, `Enter` revela, e o app diz `Correct.`, `Not quite.` ou `No answer typed.` (ignorando maiúsculas, acentos e espaços extras) antes de o aluno se dar a nota. Escolhi isso porque a autoavaliação é a parte mais fraca do ciclo de aprendizado. As pessoas dizem a si mesmas que "sabiam", principalmente na ortografia. Digitar antes torna a lembrança ativa.

Mantive de propósito o mesmo formato do Shuffle (função pura, checkbox, chave própria, desligado por padrão), porque esse formato acabou de funcionar. A parte delicada é o teclado, e eu a detalhei: teclas digitadas na caixa não podem disparar `Space`/`E`/`U`/dígitos, `Enter` revela, e depois o foco precisa sair da caixa para que `1`–`4` deem a nota. Não é para focar um botão de nota, porque um segundo `Enter` daria nota por acidente. Também deixei explícito: nada de nota automática nem de comparação aproximada. As duas coisas são tentadoras, mas são decisões de julgamento que incham uma sessão.

Considerei cartões reversíveis (verso → frente). Provavelmente valem mais para quem aprende idiomas, mas a identidade dos cartões, a edição no lugar e a exclusão partem do princípio de um cartão por linha, então não caberiam com segurança numa sessão só.
