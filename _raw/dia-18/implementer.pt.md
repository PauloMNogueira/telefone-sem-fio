## O que recebi
Uma spec pequena e clara: colocar o registro de atividade por dia (que alimenta "Reviewed today" e a sequência) nos backups, manter a versão 1 do backup e corrigir uma frase do README esquecida no Dia 17.

## O que fiz
Criei a função pura `cleanActivity` em `activity.ts` e fiz `loadActivity` usá-la. `createBackup` agora grava `activity`; `parseBackup` devolve `activity` (`null` se o campo não existe, limpo caso exista). A importação só substitui a atividade se o backup a tiver, antes de redesenhar. Atualizei o README (descrição e seção Backup). Adicionei 10 testes (203 no total, todos passando); o build passa.

## Onde me desviei e por quê
Só de forma trivial: `createBackup` recebe `activity` com padrão `{}`, para que as chamadas antigas de 3 argumentos nos testes continuem compilando. No teste de exportação usei `FileReader`, porque `Response(blob).text()` falhou no jsdom.

## Minha nota para a spec recebida (1–5) e por quê
5. Precisa, pequena, bem delimitada, com casos de teste concretos e regra clara para backups antigos. Só a dica do Blob no jsdom exigiu um contorno.
