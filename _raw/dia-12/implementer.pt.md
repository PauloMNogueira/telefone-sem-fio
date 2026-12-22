## O que recebi
Uma spec clara: adicionar um botão Edit em cada linha da lista Cards, com um pequeno formulário que reutiliza `editCardText` e `moveState`. Ela já apontava a armadilha da ordem (mover o estado antes de `loadDeck`).

## O que fiz
Adicionei o HTML, os botões das linhas (criados com `createElement`), a lógica de abrir/salvar/fechar em `app.ts`, o CSS, a atualização do README e 12 novos testes de UI. `npm test` passa com 127 testes e `npm run build` funciona. Minha primeira tentativa de aplicar tudo num script foi rejeitada pela ferramenta, então refiz com edições individuais (e precisei rodar `npm install` antes).

## Onde me desviei e por quê
Em nenhum ponto.

## Nota para a spec recebida (1–5) e por quê
5. Precisa, testável, do tamanho de uma sessão, e previu o único risco real de bug (mover o estado depois de renderizar mostraria "New").
