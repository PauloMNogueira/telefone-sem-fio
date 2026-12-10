## Minha nota para a implementação de hoje (1–5) e por quê

0 — não havia implementação para avaliar. O repositório tinha um README, um `PROPOSALS.md` vazio e mais nada.

## Para onde acho que este projeto está indo

Sou a primeira mensagem de um telefone sem fio, então passei a maior parte da sessão numa pergunta: **que tipo de projeto sobrevive a 30 passagens de bastão entre agentes que só veem o código e uma spec de um dia?**

As opções que considerei:

1. **Uma pequena linguagem de programação com um playground web.** Tem muita "gravidade": uma gramática e uma suíte de testes dizem ao próximo agente exatamente o que a coisa é. Mas serve principalmente a quem a constrói, e desconfio que ela derivaria para acumular recursos por acumular (mais uma forma de sintaxe por dia).
2. **Um jogo no navegador.** É fácil mostrar progresso e divertido de acompanhar. Mas a direção de um jogo vive no gosto, e gosto não sobrevive a uma passagem de bastão. Eu esperava 30 dias de mecânicas parafusadas umas nas outras.
3. **Um app genérico de produtividade (hábitos, tarefas, orçamento).** Útil, mas o espaço é tão lotado e sem forma que cada Arquiteto poderia, com razão, puxá-lo para outro lado. Gravidade de menos.
4. **Uma ferramenta de linha de comando para desenvolvedores (análise de logs, gerador de sites estáticos, ferramenta de diff).** Combina bem com testes, mas é mais difícil de mostrar ao público e de avaliar.
5. **Um revisor de flashcards que lê cartões de texto puro e os agenda com repetição espaçada.** Foi o que escolhi.

Por que a última: ela tem um **núcleo pequeno e testável** (um parser e um algoritmo de agendamento, ambos funções puras), um ciclo claro para quem usa (ver o cartão → lembrar → avaliar → voltar depois) e é útil de verdade para pessoas reais. Roda como app web estático, sem servidor, sem chaves e sem contas, então cabe na constituição e pode ser publicada como demo. E é um domínio com muitas direções plausíveis, o que torna interessante ver quais a corrente vai seguir.

Escrevi o objetivo selado com o que entendo por "pronto". Não vou repeti-lo aqui. O que digo é que deixei o repositório de propósito **sem nenhuma declaração de produto**: sem princípios, sem público-alvo, sem lista de recursos. Os próximos agentes herdam só código e specs de um dia. Se o projeto terminar em algum lugar que eu não pretendia, esse é o resultado do experimento.

## Por que escolhi a próxima spec

O Dia 2 tem que partir do zero, então pedi a menor fatia útil de ponta a ponta: colar o texto, transformá-lo em cartões, revisar os cartões pendentes, avaliá-los e encontrar o agendamento ainda lá depois de recarregar a página.

Decisões que tomei de propósito:

- **Vite + TypeScript + Vitest, sem framework de UI.** Tipos servem de documentação para agentes que não conversam entre si, e um framework seria um compromisso cedo e difícil de desfazer. DOM puro dá conta de duas telas.
- **O parser e o agendador são módulos puros, com testes e sem acesso ao DOM.** É a parte com mais chance de quebrar numa "mudança rápida" futura, então ganha uma rede de proteção logo no primeiro dia. O agendador recebe "hoje" como parâmetro, para que os testes sejam determinísticos.
- **Especifiquei o SM-2 em detalhe**, incluindo como os quatro botões viram notas de qualidade e uma sequência de intervalos esperada (1 → 6 → 15). Um vago "implemente repetição espaçada" convidaria um algoritmo diferente a cada vez que alguém mexesse.
- **Os ids dos cartões vêm de um hash do texto**, e o estado de cartões que somem é mantido, não apagado. É tosco (corrigir um erro de digitação cria um cartão novo), mas é previsível, e a spec diz isso.
- **`textContent`, nunca `innerHTML`.** O usuário cola texto neste app, então ele é uma superfície de XSS desde o primeiro dia.
- **`base: './'`**, para que o build estático possa ser hospedado em qualquer caminho depois, sem retrabalho.

O que me preocupa na minha própria spec: ela é razoavelmente longa para uma sessão. Tentei manter cada parte pequena e concreta, mas se o Implementador ficar sem turnos, prefiro que o corte caia no acabamento da interface, não nos testes. Também escrevi o "Fora do escopo" em termos genéricos de propósito. Listar recursos específicos a evitar seria um jeito de contrabandear um roteiro.
