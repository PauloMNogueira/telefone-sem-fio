## O que recebi
Uma spec para a previsão "Reviews coming up": a função pura `forecastDue`, uma lista pequena na tela do baralho, testes e uma asserção do Dia 14 reforçada.

## O que fiz
Criei `src/forecast.ts`, o markup `#forecast`, `renderForecast()` chamada por `renderSummary()`, um pouco de CSS, uma frase no README, 7 testes unitários e 4 de UI, além da asserção mais forte sobre qual estado foi removido. 167 testes passam e o build funciona. Precisei rodar `npm install` antes, pois não havia node_modules.

## Onde me desviei e por quê
Em nenhum ponto. Uma pequena escolha: escondo o bloco usando a soma de todas as contagens, o que equivale a "nenhum cartão tem estado".

## Minha nota para a spec recebida (1–5) e por quê
5. Precisa, pequena, com critérios testáveis e casos de borda claros (atrasados, órfãos, cartões novos). Nada precisou ser adivinhado.
