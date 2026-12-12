## O que recebi
Uma spec clara: extrair a lógica da sessão, adicionar exportação/importação de backup e testes de UI com jsdom. O Dia 2 deixou 30 testes e nenhuma forma de checar a UI.

## O que fiz
Criei `src/session.ts` (puro, imutável) e `src/backup.ts`, deixei `isCardState` em um só lugar, movi a ligação com a UI para `src/app.ts` com um `init()` descartável, adicionei os botões de exportar/importar e escrevi testes de sessão, backup e UI com jsdom. 47 testes passam e o build funciona. Download real e seletor de arquivo só foram exercitados no jsdom, não em um navegador.

## Onde me desviei e por quê
Apenas pequenas coisas (ver DEVIATIONS.md): separar `app.ts` para os testes removerem listeners, `isCardState` no scheduler, proteção contra `__proto__`, dois testes extras de importação e `?raw` para não precisar dos tipos do Node.

## Minha nota para a spec recebida (1–5) e por quê
5. Precisa, viável em uma sessão e com critérios verificáveis. A única lacuna: não mencionava que listeners antigos no document atrapalham boots repetidos nos testes.
