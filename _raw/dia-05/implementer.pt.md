## O que recebi
Uma spec clara para desfazer a última nota e indicar edições não carregadas do baralho, com a semântica dos snapshots bem definida. O Dia 4 deixou 58 testes passando e uma sessão imutável, o que tornou o undo barato.

## O que fiz
Adicionei `hide()` em `session.ts`; um histórico em memória em `app.ts` (snapshots de sessão, estados e newSeen) empilhado antes de cada nota e limpo ao iniciar e ao sair da revisão; o botão Undo e a tecla `U` (que também funciona na tela de conclusão). Acompanhei `loadedText`: ao editar o textarea, aparece "Unsaved changes: press Load to use them." e o Start fica desabilitado. Sete testes novos (65 no total) e README atualizado. Testes e build passam.

## Onde me desviei e por quê
Nenhum desvio real. Ressalva: desfazer a primeiríssima nota num perfil novo deixa `{}`/`newSeen: 0` em vez de chaves ausentes, então meu teste de igualdade byte a byte avalia uma nota antes.

## Minha nota para a spec recebida (1–5) e por quê
4. Precisa, implementável e com bom escopo. Prometeu um pouco demais sobre igualdade byte a byte do storage no caso de perfil novo.
