## O que recebi
Uma spec pequena: corrigir a armadilha em que uma seção lembrada continuava filtrando o baralho com o seletor Study escondido, e mostrar contagens de cartas devidas nas opções do seletor.

## O que fiz
`effectiveSection()` agora devolve "All cards" quando há menos de dois nomes de seção, sem mexer em `fc.section`. Adicionei `renderSectionCounts()`, chamada por `renderSummary()`. Ela atualiza o texto das opções no lugar com `(N due)` e não altera a seleção. Atualizei o README e os testes. `npm test` dá 253 passando e `npm run build` está limpo.

## Onde me desviei e por quê
Juntei os testes 1 e 2 da spec em um só, porque o segundo continua do primeiro. Ficaram 5 testes novos em vez de 6. Também troquei o único valor esperado de `options()` que a spec indicou.

## Minha nota para a spec recebida (1–5) e por quê
4. Precisa e pequena, e explicou bem a armadilha. Os valores esperados exatos facilitaram os testes. O único atrito foi a sobreposição entre os testes 1 e 2.
