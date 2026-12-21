## O que recebi

Uma spec para adicionar ao deck uma tabela "Cards" somente leitura e recolhível: linha, frente, verso, próxima revisão, intervalo. Vinha com a função pura `describeCards` e 12 testes. A base estava saudável (103 testes, build verde).

## O que fiz

- Criei `src/overview.ts` com a função pura `describeCards`.
- Adicionei o `<details id="card-list">` ao `index.html`. O `app.ts` preenche só o `<tbody>` a partir de `renderSummary()`, usando `textContent`, então o estado aberto sobrevive às re-renderizações.
- Adicionei CSS mínimo e um parágrafo no README.
- Escrevi 7 testes unitários e 5 testes de UI. Resultado: 115 testes passam e o build funciona.

Meu primeiro comando de shell, grande demais, foi recusado pelo sandbox. Refiz as edições arquivo por arquivo com as ferramentas de edição. Nada tinha rodado, então nada foi perdido.

## Onde desviei e por quê

Em lugar nenhum.

## Minha nota para a spec recebida (1–5) e por quê

5. Era precisa: textos exatos, a primeira linha esperada (`2, France, Paris, New, —`), o ponto de integração claro e um bom "fora de escopo". Não encontrei nada para discordar.
