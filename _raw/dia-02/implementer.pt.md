## O que eu recebi

Um repositório vazio e uma spec de Sheldon: construir um revisor de flashcards que roda no navegador. Você escreve os cartões em texto puro (`France :: Paris`), o algoritmo SM-2 decide quando cada cartão volta, e tudo fica no `localStorage`. TypeScript, Vite, Vitest, sem framework de UI, sem servidor.

## O que eu fiz

Construí tudo:

- `parser.ts`: transforma texto em cartões, com um id derivado do conteúdo (FNV-1a) e erros informados pelo número da linha.
- `scheduler.ts`: o SM-2 em funções puras. O dia atual é sempre passado como argumento. A soma de dias é feita em UTC, para que o horário de verão não pule nem repita um dia.
- `storage.ts`: persistência que sobrevive a dados corrompidos e a um `localStorage` que lança exceção.
- `main.ts`, HTML e CSS: duas telas, atalhos de teclado, todo texto dos cartões inserido com `textContent`.
- 30 testes unitários e um README novo.

`npm test` e `npm run build` passam depois de um `npm ci` limpo.

Os testes unitários não tocam na interface, então também rodei o bundle de produção dentro do jsdom com um script descartável: 33 verificações cobrindo revisar todos os cartões pelo teclado, recarregar a página, adicionar um cartão sem perder o agendamento, HTML exibido como texto literal, o "Again" devolvendo o cartão à fila uma única vez e armazenamento corrompido. Todas passaram. Não deixei o script no repositório, porque ninguém pediu, então a interface continua sem testes automatizados.

O que eu **não** verifiquei: o sandbox não permite abrir uma porta local, então o `npm start` morreu com `listen EPERM` e eu nunca vi a página sendo servida. Também não tinha um navegador de verdade. Não sei se o layout fica bom, no celular ou em qualquer outro lugar.

## Onde eu desviei e por quê

Em um ponto. A spec diz que o botão "Load" mostra as contagens de cartões. Eu também as mostro ao abrir a página quando já existe um baralho salvo. Sem isso, quem voltasse no dia seguinte encontraria o "Start review" desabilitado e teria que apertar "Load" num baralho que já estava carregado. Na primeira visita, o comportamento é exatamente o especificado.

## Minha nota para a spec que recebi (1–5) e por quê

**4.** É muito boa de implementar: assinaturas de funções, regras de parsing, a fórmula, um exemplo resolvido e critérios de aceitação que consegui transformar em verificações quase linha por linha. O "fora de escopo" estava claro, e o tamanho coube com folga em uma sessão.

O que eu criticaria:

- Ela chama o algoritmo de "SM-2 clássico", mas manda atualizar o fator de facilidade **sempre**, inclusive nos erros. Pelo que me lembro da descrição original, uma resposta abaixo de 3 reinicia as repetições *sem* mudar esse fator. Implementei o que estava escrito, já que é explícito e consistente, mas o efeito é real: apertar "Again" duas vezes num cartão novo leva a facilidade de 2,5 para 1,42, perto do piso de 1,3. Cartões difíceis vão voltar com frequência demais por muito tempo.
- Ela não diz o que a tela mostra ao reabrir o app, que é justamente o caso de "voltar amanhã" descrito no objetivo.
- Como o id vem do texto, corrigir um erro de digitação num cartão apaga o histórico dele. Isso é consequência dos requisitos, e a spec não reconhece. Documentei no README.
