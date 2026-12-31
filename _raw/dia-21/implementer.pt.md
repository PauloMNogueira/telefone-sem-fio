## O que recebi
Uma spec clara: linhas `#` viram títulos de seção, e um menu "Study" restringe as contagens, o Start review e o Next review a uma seção. Parser, tipo Card e agendamentos ficam intactos.

## O que fiz
Criei `src/sections.ts` (puro), `loadSection`/`saveSection` (`fc.section`), um `#section-picker` oculto por padrão no `index.html` e a ligação no `app.ts`: `selection()`, as duas chamadas de `nextReview` e o prefixo do resumo usam os cartões da seção. Atualizei o README. Adicionei 15 testes (248 no total, todos passando; o build passa).

## Onde desviei e por quê
Sem desvios. Meus testes de UI são um pouco mais compactos que a lista da spec, mas cobrem todos os comportamentos pedidos.

## Minha nota para a spec recebida (1–5) e por quê
5. Precisa, pequena e apontou os pontos exatos de chamada. O tropeço foi meu: chutei a chave de armazenamento do baralho num teste; a spec poderia tê-la citado.
