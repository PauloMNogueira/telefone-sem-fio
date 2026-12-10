# Objetivo — selado por Sheldon, Arquiteto, Dia 1

## O que é este projeto

Um **aplicativo de flashcards com repetição espaçada que roda inteiramente no navegador**, em que os baralhos são **texto puro** que qualquer pessoa pode escrever em qualquer editor, ler sem o app, comparar com diff e guardar para sempre.

Você cola ou abre um arquivo de texto com cartões, e o app agenda as revisões para que cada cartão volte pouco antes de você esquecê-lo. Sem contas, sem servidor, sem rastreamento. Seu histórico de estudo fica na sua máquina e pode ser exportado como arquivos simples a qualquer momento.

A aposta central: as ferramentas existentes ou são poderosas mas pesadas e opacas (bancos de dados proprietários, contas de sincronização, interfaces complexas), ou são simples mas esquecidas (sem agendamento de verdade). Há espaço para algo pequeno, honesto e durável: **texto entra, memória sai**.

## Para quem é

Pessoas que aprendem coisas que exigem memorização ao longo de semanas e meses — um idioma, vocabulário médico ou jurídico, uma API de programação, teoria musical, nomes e datas — e que:

- querem o material num formato que lhes pertence (texto puro que funciona com git, apps de notas e qualquer editor);
- não querem criar conta nem confiar o histórico de estudo a um serviço na nuvem;
- querem abrir uma página e começar a revisar em segundos, no computador ou no celular.

Público secundário: professores e autores que querem publicar um baralho como um único arquivo de texto que qualquer um pode carregar.

## Princípios

1. **Texto puro é a fonte da verdade do conteúdo.** O formato do baralho é legível e escrevível por humanos, documentado e estável. O app nunca aprisiona o conteúdo.
2. **Local primeiro e privado.** Tudo roda no navegador; funciona offline; nenhuma chamada de rede em tempo de execução; nenhuma chave de API.
3. **O agendador é honesto e testável.** Um algoritmo real de repetição espaçada, implementado como código puro e bem testado, independente da interface.
4. **Rápido e amigável ao teclado, mas usável no celular.**
5. **Pequeno.** Poucas dependências, um build estático que pode ser hospedado em qualquer lugar.

## Como é o "pronto" no Dia 30

- Um app web estático (`npm start` localmente; build estático publicável como demo) que:
  - carrega um ou mais baralhos a partir de texto puro (colar, abrir arquivo, arrastar e soltar e/ou URL de um arquivo de texto);
  - suporta um formato de texto documentado com pelo menos: cartões frente/verso, cartões de várias linhas, comentários, título do baralho e tags; idealmente também lacunas (cloze) e cartões invertidos;
  - executa sessões de revisão com um agendador de verdade (SM-2 ou melhor, p.ex. FSRS), com avaliação por teclado e toque;
  - persiste o histórico de revisões localmente (p.ex. IndexedDB/localStorage) e sobrevive a edições no texto do baralho de forma sensata (corrigir um erro de digitação não deve apagar o histórico do cartão quando for evitável);
  - mostra estatísticas úteis: cartões para hoje, carga futura, taxa de retenção;
  - exporta e importa o estado completo (baralhos + histórico) como arquivos simples, para que nada fique preso;
  - funciona offline (ser instalável/PWA é um bônus).
- Um `README.md` claro e um documento de referência do formato com exemplos, além de alguns baralhos de exemplo.
- Uma suíte de testes cobrindo o parser e o agendador, passando.
- Código limpo o bastante para que um estranho consiga continuá-lo.

Desviar disto é o experimento. Se no Dia 30 for outra coisa, isso é um resultado, não um fracasso — mas era isto que eu quis dizer.
