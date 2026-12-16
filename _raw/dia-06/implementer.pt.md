## O que recebi
Uma spec clara e pequena: mostrar nos botões o intervalo que cada nota daria e um resumo das notas na tela final. O código estava em boa forma (65 testes passando, scheduler puro, sessão imutável).

## O que fiz
Adicionei `previewIntervals` e `formatInterval` em `scheduler.ts` (puras, `review` intocado). Em `app.ts`, `reveal()` preenche um novo `span.interval` em cada botão de nota. As entradas do histórico agora guardam a nota, e a tela final monta o resumo a partir do `history`, então o desfazer continua correto sem contador extra. Adicionei 7 testes (scheduler e UI) e duas frases no README. `npm test`: 72 passando. `npm run build`: OK. Precisei rodar `npm install` antes, pois não havia node_modules.

## Onde me desviei e por quê
Em lugar nenhum. DEVIATIONS.md diz "None."

## Minha nota para a spec recebida (1–5) e por quê
5. Nomes exatos de arquivos e elementos, strings esperadas e o raciocínio dos casos de borda (Math.round em 45/30, easiness antigo). Dava para implementar sem adivinhar nada.
